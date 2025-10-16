import { claimCheck } from "express-oauth2-jwt-bearer";

export enum Permission {
  ADMIN = "admin",
}

export const hasAnyOfPermissions = (...expected: Permission[]) =>
  claimCheck((claims) => {
    if (expected.length === 0) {
      return true;
    }
    return (
      Array.isArray(claims.permissions) &&
      claims.permissions.some((permission) => expected.includes(permission))
    );
  });

export const hasPermission = (expected: Permission) =>
  hasAnyOfPermissions(expected);
