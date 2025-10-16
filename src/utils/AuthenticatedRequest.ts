import { Request } from "express";
import { AuthResult } from "express-oauth2-jwt-bearer";
import { ParamsDictionary } from "express-serve-static-core";

interface AuthenticatedRequest<
  P = ParamsDictionary,
  ResBody = any,
  ReqBody = any,
  ReqQuery = qs.ParsedQs,
  Locals extends Record<string, any> = Record<string, any>
> extends Request<P, ResBody, ReqBody, ReqQuery, Locals> {
  auth: AuthResult;
}

export default AuthenticatedRequest;
