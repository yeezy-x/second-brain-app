import type { Request } from "express";
import { verifyAccessToken } from "../utils/jwt";
import { ApiError } from "../utils/ApiError";
import { ACCESS_COOKIE } from "../utils/cookies";
import { asyncHandler } from "./asyncHandler";

function extractAccessToken(req: Request): string | null {
  const fromCookie = req.cookies?.[ACCESS_COOKIE];
  if (typeof fromCookie === "string" && fromCookie.length > 0) {
    return fromCookie;
  }
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }
  return null;
}

export const authMiddleware = asyncHandler((req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    throw new ApiError(401, "Unauthorized");
  }

  let decoded: ReturnType<typeof verifyAccessToken>;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    throw new ApiError(401, "Invalid or expired token");
  }

  if (!decoded?.id || !decoded?.role) {
    throw new ApiError(401, "Invalid token payload");
  }

  req.user = { id: decoded.id, role: decoded.role };
  next();
});
