import { auth } from "express-oauth2-jwt-bearer";

const audience = process.env.AUTH_AUDIENCE;
const issuerBaseURL = process.env.AUTH_ISSUER;

if (!audience) {
  throw new Error("Missing auth audience");
}

if (!issuerBaseURL) {
  throw new Error("Missing auth issuer");
}

export const jwtCheck = auth({ audience, issuerBaseURL });
