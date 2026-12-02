import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { env } from "../config/env";
import { logger } from "../core/logger";
import { ApiError } from "../utils/ApiError";

export const errorMiddleware = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) {
    return next(err);
  }

  const error = err instanceof Error ? err : new Error(String(err));
  const baseLog = {
    message: error.message,
    path: req.originalUrl,
    method: req.method,
    requestId: req.id,
  };

  const errors = err instanceof ZodError ? err.flatten().fieldErrors : undefined;
  let apiError: ApiError;
  if (errors) {
    apiError = new ApiError(400, "Validation Failed");
    logger.warn({ ...baseLog, errors });
  } else if (err instanceof ApiError) {
    apiError = err;
    logger.warn(baseLog);
  } else {
    apiError = new ApiError(500, "Internal Server Error", "INTERNAL_SERVER_ERROR");
    logger.error({ ...baseLog, stack: error.stack });
  }

  return res.status(apiError.statusCode).json({
    success: apiError.success,
    requestId: req.id,
    message: apiError.message,
    ...(apiError.code && { code: apiError.code }),
    ...(errors && { errors }),
    ...(env.NODE_ENV === "development" && !errors && { stack: error.stack }),
  });
};
