import Boom from "@hapi/boom";
import express from "express";
import { sanitize } from "../utils/sanitize";
import { validateObjectId } from "../utils/validateObjectId";
import { ClientModel, ICardBought } from "../client/client";
import AuthenticatedRequest from "../utils/AuthenticatedRequest";

const ClientRouter = express.Router();

ClientRouter.route("/").get(async (req: AuthenticatedRequest, res) => {
  const [list, totalCount] = await search(req.query as any);
  res.set("X-Total-Count", String(totalCount));
  res.json(list);
});

ClientRouter.route("/:id/add-sessions-bought").patch(async (req, res) => {
  try {
    const { id } = req.params;
    const { sessionsBought } = req.body;

    if (typeof sessionsBought !== "number") {
      return res
        .status(400)
        .json({ message: "sessionsBought must be a number" });
    }

    const client = await ClientModel.findByIdAndUpdate(
      { _id: id },
      { $inc: { sessionsBought: sessionsBought } },
      { new: true }
    );

    if (!client) {
      return res.status(404).json({ message: "Client not found" });
    }

    res.json({
      message: "Client sessions updated",
      client,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
});

ClientRouter.param("id", validateObjectId).param(
  "id",
  async (req, res, next, value, name) => {
    const { select } = req.query;
    const item = await ClientModel.findById(value)
      // @ts-expect-error
      .select(select)
      .populate({
        path: "reservations",
        populate: {
          path: "classId",
          model: "Class",
          populate: {
            path: "classType",
            model: "ClassType",
          },
        },
      });
    if (item === null) {
      throw Boom.notFound(
        `${ClientModel.modelName} with \`${name}\` matching \`${value}\` not found.`
      );
    }
    res.locals.item = item;
    next();
  }
);

ClientRouter.get("/client", async (req, res, next) => {
  const email = req.auth?.payload[`${process.env.AUTH_AUDIENCE}/email`];
  try {
    let client = await ClientModel.findOne({ email }).populate({
      path: "reservations",
      populate: {
        path: "classId",
        model: "Class",
        populate: {
          path: "classType",
          model: "ClassType",
        },
      },
    });

    if (!client) {
      client = await ClientModel.create({ email });
      await client.populate({
        path: "reservations",
        populate: {
          path: "classId",
          model: "Class",
          populate: {
            path: "classType",
            model: "ClassType",
          },
        },
      });
    }

    res.json(client);
  } catch (err) {
    next(err);
  }
});

// Add a card to a client
ClientRouter.post("/:clientId/cards", async (req, res) => {
  try {
    const { name, totalSessions, expirationDate } = req.body;

    const client = await ClientModel.findById(req.params.clientId);
    if (!client) return res.status(404).json({ message: "Client not found" });

    const cardPrices: Record<string, number> = {
      "10 cours": 100,
      "5 cours": 65,
      "1 cours": 15,
    };

    const pricePaid = cardPrices[name];
    if (pricePaid === undefined) {
      return res.status(400).json({ message: `Invalid card name: ${name}` });
    }

    client.cardsBought.push({
      name,
      totalSessions,
      remainingSessions: totalSessions,
      pricePaid,
      expirationDate,
    } as ICardBought);

    client.hasToPay = (client.hasToPay || 0) + pricePaid;

    await client.save();
    res.json(client);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error adding card", error: err });
  }
});

// get a client by email
ClientRouter.get("/by-email/:email", async (req, res) => {
  try {
    const email = decodeURIComponent(req.params.email);

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const client = await ClientModel.findOne({ email }).populate(
      "reservations"
    );

    if (!client) {
      return res.status(404).json({ message: "Client not found" });
    }

    res.json(client);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching client", error: err });
  }
});

ClientRouter.route("/:id")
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
  const listQuery = ClientModel.find(filter)
    .limit(Number(limit))
    .skip(Number(skip))
    .sort(sort)
    .select(select)
    .populate("reservations");
  const totalCountQuery = ClientModel.find(
    listQuery.getFilter()
  ).countDocuments();
  return Promise.all([listQuery, totalCountQuery]);
};

ClientRouter.delete("/:clientId/cards/:cardId", async (req, res) => {
  try {
    const { clientId, cardId } = req.params;

    if (!clientId || !cardId) {
      return res
        .status(400)
        .json({ message: "Client ID and Card ID are required" });
    }

    const client = await ClientModel.findById(clientId);
    if (!client) {
      return res.status(404).json({ message: "Client not found" });
    }

    const card = client.cardsBought.find((c) => c._id.toString() === cardId);

    if (!card) {
      return res.status(404).json({ message: "Card not found" });
    }

    if (card.totalSessions !== card.remainingSessions) {
      return res.status(403).json({
        message:
          "Impossible de supprimer cette carte: des cours on déjà été utilisés",
      });
    }

    client.cardsBought = client.cardsBought.filter(
      (c) => c._id.toString() !== cardId
    );

    await client.save();

    res.json({
      message: "Card deleted successfully",
      client,
    });
  } catch (err) {
    console.error("Error deleting card:", err);
    res.status(500).json({ message: "Error deleting card", error: err });
  }
});

export default ClientRouter;
