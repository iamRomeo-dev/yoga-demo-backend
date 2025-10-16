import Boom from "@hapi/boom";
import express from "express";
import { sanitize } from "../utils/sanitize";
import { validateObjectId } from "../utils/validateObjectId";
import { ClassModel } from "./class";

const ClassRouter = express.Router();

ClassRouter.route("/")
  .get(async (req, res) => {
    const [list, totalCount] = await search(req.query as any);
    res.set("X-Total-Count", String(totalCount));
    res.json(list);
  })
  .post(async (req, res) => {
    const item = new ClassModel(sanitize(req.body));
    await item.save();
    res.status(201).json(item);
  });

ClassRouter.route("/bulk").post(async (req, res) => {
  const classes = req.body;

  const operations = await Promise.all(
    classes.map((c) => ClassModel.create(c))
  );

  res.json(operations);
});

ClassRouter.route("/bulk").patch(async (req, res) => {
  const classes = req.body;
  const operations = await Promise.all(
    classes.map((c) => ClassModel.findByIdAndUpdate(c._id, c, { new: true }))
  );

  res.json(operations);
});

ClassRouter.route("/deleteMany").patch(async (req, res) => {
  try {
    const classes = req.body;

    const operations = await Promise.all(
      classes.map((c) => ClassModel.findByIdAndDelete(c._id))
    );

    res.json(operations.filter(Boolean));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

ClassRouter.param("id", validateObjectId).param(
  "id",
  async (req, res, next, value, name) => {
    const { select } = req.query;
    const item = await ClassModel.findById(value)
      // @ts-expect-error
      .select(select)
      .populate({
        path: "classType",
      });
    if (item === null) {
      throw Boom.notFound(
        `${ClassModel.modelName} with \`${name}\` matching \`${value}\` not found.`
      );
    }
    res.locals.item = item;
    next();
  }
);

ClassRouter.route("/:id")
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
  const listQuery = ClassModel.find(filter)
    .limit(Number(limit))
    .skip(Number(skip))
    .sort(sort)
    .select(select)
    .populate("classType")
    .populate("clients")
    .populate("reservations");
  const totalCountQuery = ClassModel.find(
    listQuery.getFilter()
  ).countDocuments();
  return Promise.all([listQuery, totalCountQuery]);
};

export default ClassRouter;
