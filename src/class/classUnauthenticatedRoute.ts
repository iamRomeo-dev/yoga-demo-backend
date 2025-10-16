import Boom from "@hapi/boom";
import express from "express";
import { validateObjectId } from "../utils/validateObjectId";
import { ClassModel } from "./class";

const ClassUnauthenticatedRouter = express.Router();

ClassUnauthenticatedRouter.route("/").get(async (req, res) => {
  const [list, totalCount] = await search(req.query as any);
  res.set("X-Total-Count", String(totalCount));
  res.json(list);
});

ClassUnauthenticatedRouter.param("id", validateObjectId).param(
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

ClassUnauthenticatedRouter.route("/:id").get((req, res) => {
  const { item } = res.locals;
  res.json(item);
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
    .populate("classType");

  const totalCountQuery = ClassModel.find(
    listQuery.getFilter()
  ).countDocuments();
  return Promise.all([listQuery, totalCountQuery]);
};

export default ClassUnauthenticatedRouter;
