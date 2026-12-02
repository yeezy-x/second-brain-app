import { Role } from "@prisma/client";
import { ApiError } from "../utils/ApiError";
import { asyncHandler } from "./asyncHandler";

export const requireRole =
  (...roles: Role[]) =>
  asyncHandler((req, _res, next) => {
    if (!req.user?.id) {
      throw new ApiError(401, "Unauthorized");
    }
    if (!roles.includes(req.user.role as Role)) {
      throw new ApiError(403, "Forbidden");
    }
    next();
  });
