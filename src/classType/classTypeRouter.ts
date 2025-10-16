import Boom from "@hapi/boom";
import express from "express";
import { sanitize } from "../utils/sanitize";
import { validateObjectId } from "../utils/validateObjectId";
import { ClassTypeModel } from "./classType";

const ClassTypeRouter = express.Router();

ClassTypeRouter.route("/")
  .get(async (req, res) => {
    const [list, totalCount] = await search(req.query as any);
    res.set("X-Total-Count", String(totalCount));
    res.json(list);
  })
  .post(async (req, res) => {
    const item = new ClassTypeModel(sanitize(req.body));
    await item.save();
    res.status(201).json(item);
  });

ClassTypeRouter.param("id", validateObjectId).param(
  "id",
  async (req, res, next, value, name) => {
    const { select } = req.query;
    const item = await ClassTypeModel.findById(value)
      // @ts-expect-error
      .select(select);
    if (item === null) {
      throw Boom.notFound(
        `${ClassTypeModel.modelName} with \`${name}\` matching \`${value}\` not found.`
      );
    }
    res.locals.item = item;
    next();
  }
);

ClassTypeRouter.route("/:id")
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
  const listQuery = ClassTypeModel.find(filter)
    .limit(Number(limit))
    .skip(Number(skip))
    .sort(sort)
    .select(select);
  const totalCountQuery = ClassTypeModel.find(
    listQuery.getFilter()
  ).countDocuments();
  return Promise.all([listQuery, totalCountQuery]);
};

export default ClassTypeRouter;
