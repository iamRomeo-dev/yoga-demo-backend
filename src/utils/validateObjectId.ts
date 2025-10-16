import Boom from "@hapi/boom";
import { isValidObjectId } from "mongoose";

/**
 * Forwards a `Boom.badRequest` error (400) if the parameter is not a valid MongoDB ObjectId.
 * @type {import('express').RequestParamHandler}
 */
export const validateObjectId = (
  req: any,
  res: any,
  next: any,
  value: any,
  name: any
) => {
  return isValidObjectId(value)
    ? next()
    : next(
        Boom.badRequest(
          `Invalid parameter \`${name}\` with value \`${value}\`.`
        )
      );
};
