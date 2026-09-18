import { Request, Response, NextFunction } from "express";
import { redis } from "../config/redis";
import { ApiError } from "../utils/ApiError";
import { logger } from "../core/logger";

type Options = {
  window: number; 
  limit: number;
  prefix: string;
};

const getClientKey = (req: Request) => {
  return req.ip || req.socket.remoteAddress || "unknown";
};

export const createUserRateLimiter = (options: Options) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id;
    const key = userId
      ? `${options.prefix}:user:${userId}`
      : `${options.prefix}:${getClientKey(req)}`;
    try {
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, options.window);
      }
      if (count > options.limit) {
        return next(
          new ApiError(429, "Too many requests, please try again later","TOO_MANY_REQUESTS")
        );
      }
    } catch (err) {
      logger.error({ err }, "Rate limiter Redis error");
      return next(
        new ApiError(503, "Service temporarily unavailable", "SERVICE_UNAVAILABLE")
      );
    }
  }
};

export const createRateLimiter = (options: Options) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const key = `${options.prefix}:${getClientKey(req)}`;
    try {
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, options.window);
      }
      if (count > options.limit) {
        return next(
          new ApiError(429, "Too many requests, please try again later","TOO_MANY_REQUESTS")
        );
      }
      return next();
    } catch (err) {
      logger.error({ err }, "Rate limiter Redis error");
      return next(
        new ApiError(503, "Service temporarily unavailable", "SERVICE_UNAVAILABLE")
      );
    }
  };
};

export const authRateLimiter = createRateLimiter({
  window: 60 * 60, 
  limit: 100,
  prefix: "rl:auth",
});

export const rateLimiter = createRateLimiter({
  window: 15 * 60, 
  limit: 100,
  prefix: "rl:global",
});

export const aiRateLimiter = createRateLimiter({
  window: 15 * 60,
  limit: 30, // tune for Gemini free tier
  prefix: "rl:ai",
});

export const aiChatRateLimiter = createUserRateLimiter({
  window: 60 * 60,
  limit: 20,
  prefix: "rl:ai-chat",
});