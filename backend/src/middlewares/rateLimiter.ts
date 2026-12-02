import type { Request } from "express";
import { redis } from "../config/redis";
import { ApiError } from "../utils/ApiError";
import { logger } from "../core/logger";
import { asyncHandler } from "./asyncHandler";

type Options = {
  window: number;
  limit: number;
  prefix: string;
  perUser?: boolean;
};

const getClientKey = (req: Request) => {
  return req.ip || req.socket.remoteAddress || "unknown";
};

export const createRateLimiter = (options: Options) =>
  asyncHandler(async (req, _res, next) => {
    const userId = options.perUser ? req.user?.id : undefined;
    const key = userId
      ? `${options.prefix}:user:${userId}`
      : `${options.prefix}:${getClientKey(req)}`;

    let count: number;
    try {
      count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, options.window);
      }
    } catch (err) {
      logger.error({ err }, "Rate limiter Redis error");
      throw new ApiError(503, "Service temporarily unavailable", "SERVICE_UNAVAILABLE");
    }

    if (count > options.limit) {
      throw new ApiError(429, "Too many requests, please try again later", "TOO_MANY_REQUESTS");
    }
    next();
  });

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
  limit: 30,
  prefix: "rl:ai",
});

export const aiChatRateLimiter = createRateLimiter({
  window: 60 * 60,
  limit: 20,
  prefix: "rl:ai-chat",
  perUser: true,
});
