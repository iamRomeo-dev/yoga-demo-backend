import Boom from "@hapi/boom";
import express from "express";
import { sanitize } from "../utils/sanitize";
import { validateObjectId } from "../utils/validateObjectId";
import { ReservationModel } from "./reservation";
import { ClassModel } from "../class/class";
import { ClientModel } from "../client/client";
import mongoose from "mongoose";

const ReservationRouter = express.Router();

ReservationRouter.route("/").get(async (req, res) => {
  const [list, totalCount] = await search(req.query as any);
  res.set("X-Total-Count", String(totalCount));
  res.json(list);
});

// a client reserve a class/reservation
ReservationRouter.route("/class/:classId").post(async (req, res) => {
  const email = req.auth?.payload[`${process.env.AUTH_AUDIENCE}/email`];
  const { classId } = req.params;

  if (!email) {
    return res.status(400).json({ message: "Email is required." });
  }

  try {
    const client = await ClientModel.findOne({ email });
    if (!client) {
      return res.status(400).json({ message: "Client does not exist." });
    }

    const activeCard = client.cardsBought.find(
      (card) => card.remainingSessions > 0
    );

    if (!activeCard) {
      return res.status(400).json({
        message: "Plus de crédit sur ta carte. Il faut en reprendre une !",
      });
    }

    // Decrement remaining sessions
    activeCard.remainingSessions -= 1;

    // Save the client first
    await client.save();

    // Create reservation
    const reservation = await ReservationModel.create({
      classId,
      email,
      date: new Date(),
    });

    // Update class
    await ClassModel.findByIdAndUpdate(classId, {
      $addToSet: {
        clients: client._id,
        reservations: reservation._id,
      },
    });

    // Add reservation to client
    client.reservations.push(reservation._id);
    await client.save();

    res.json({
      message: "Reservation created",
      reservation,
      client,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
});

// a client cancel a class/reservation
ReservationRouter.route("/:reservationId").delete(async (req, res) => {
  try {
    const { reservationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(reservationId)) {
      return res.status(400).json({ message: "Invalid reservation ID" });
    }

    const reservation = await ReservationModel.findById(reservationId);
    if (!reservation) {
      return res.status(404).json({ message: "Reservation not found" });
    }

    const classDoc = await ClassModel.findById(reservation.classId);
    if (!classDoc) {
      return res.status(404).json({ message: "Class not found" });
    }

    // Check if cancellation is allowed (at least 24h before class date)
    const now = new Date();
    const cutoff = new Date(classDoc.date);
    cutoff.setDate(cutoff.getDate() - 1);
    if (now >= cutoff) {
      return res.status(400).json({
        message:
          "Impossible d'annuler la réservation moins de 24h avant le cours",
      });
    }

    const { classId, email } = reservation;

    const client = await ClientModel.findOne({ email });
    if (!client) {
      return res.status(404).json({ message: "Client not found" });
    }

    // Increment remainingSessions back
    const activeCard = client.cardsBought.find(
      (card) => card.remainingSessions < card.totalSessions
    );
    if (activeCard) {
      activeCard.remainingSessions += 1;
    }

    // Remove reservation from client
    client.reservations = client.reservations.filter(
      (r) => r.toString() !== reservation._id.toString()
    );
    await client.save();

    // Update class
    await ClassModel.updateOne(
      { _id: classId },
      {
        $pull: {
          reservations: reservation._id,
          clients: client._id,
        },
      }
    );

    // Delete reservation
    await reservation.deleteOne();

    return res.json({
      message: "Reservation cancelled successfully, session refunded",
      client,
    });
  } catch (err) {
    console.error("Error cancelling reservation:", err);
    res
      .status(500)
      .json({ message: "Error cancelling reservation", error: err });
  }
});

ReservationRouter.route("/:id/is-paid").patch(async (req, res) => {
  try {
    const { id } = req.params;
    const { json: isPaid } = req.body;

    const reservation = await ReservationModel.findByIdAndUpdate(
      id,
      { isPaid },
      { new: true }
    );

    if (!reservation) {
      return res.status(404).json({ message: "Reservation not found" });
    }

    const increment = isPaid ? 1 : -1;

    const client = await ClientModel.findOneAndUpdate(
      { email: reservation.email },
      { $inc: { sessionsUsed: increment } },
      { new: true }
    );
    console.log("client", client);
    console.log("increment", increment);
    if (!client) {
      return res.status(404).json({ message: "Client not found" });
    }

    res.json({
      message: "Reservation and client updated",
      reservation,
      client,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
});

ReservationRouter.param("id", validateObjectId).param(
  "id",
  async (req, res, next, value, name) => {
    const { select } = req.query;
    // @ts-expect-error
    const item = await ReservationModel.findById(value).select(select);
    if (!item) {
      return res.status(404).json({
        message: `Reservation with \`${name}\` matching \`${value}\` not found.`,
      });
    }
    res.locals.item = item;
    next();
  }
);

ReservationRouter.route("/:id")
  .get((req, res) => {
    const { item } = res.locals;
    res.json(item);
  })
  .patch(async (req, res) => {
    const { item } = res.locals;
    const body = sanitize(req.body);
    item.set(body);
    await item.save();
    res.json(item);
  })
  .put(async (req, res) => {
    const { item } = res.locals;
    const body = sanitize(req.body);
    item.overwrite(body);
    await item.save();
    res.json(item);
  })
  .delete(async (_req, res) => {
    const { item } = res.locals;
    await item.deleteOne();
    res.send(item);
  });

const search = async ({
  limit = 0,
  skip = 0,
  sort = "_id",
  select,
  ...filter
}) => {
  const listQuery = ReservationModel.find(filter)
    .limit(Number(limit))
    .skip(Number(skip))
    .sort(sort)
    .select(select)
    .populate("classType");
  const totalCountQuery = ReservationModel.find(
    listQuery.getFilter()
  ).countDocuments();
  return Promise.all([listQuery, totalCountQuery]);
};

export default ReservationRouter;
