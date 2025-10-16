import Boom from "@hapi/boom";
import { NextFunction, Request, Response } from "express";

export const errorHandler = (
  err: Error | undefined,
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!err) {
    return next();
  }
  if (process.env.NODE_ENV !== "test" && !Boom.isBoom(err)) {
    console.error(err.stack);
  }
  const { output, data } = Boom.boomify(err);
  return (
    res
      .set(output.headers)
      .status(output.statusCode)
      // @ts-expect-error
      .json({ ...output.payload, ...data })
  );
};

export const formatErrorMessage = (err) => {
  if (err.$response?.body?.statusMessage) {
    return err.$response.body.statusMessage;
  }
  if (err.message) {
    return err.message;
  } else if (err.toString) {
    return err.toString();
  } else {
    return err;
  }
};
