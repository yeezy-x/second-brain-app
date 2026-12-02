import { join } from "node:path";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";

import { env } from "./config/env";
import { logger } from "./core/logger";
import { asyncHandler } from "./middlewares/asyncHandler";
import { errorMiddleware } from "./middlewares/error.middleware";
import { aiRateLimiter, authRateLimiter, rateLimiter } from "./middlewares/rateLimiter";
import { requestId } from "./middlewares/requestId.middleware";
import adminRoutes from "./modules/admin/admin.routes";
import aiRoutes from "./modules/ai/ai.routes";
import authRoutes from "./modules/auth/auth.routes";
import contentRoutes from "./modules/content/content.routes";
import shareRoutes from "./modules/share/share.routes";
import tagRoutes from "./modules/tag/tag.routes";
import { ApiError } from "./utils/ApiError";
import { ApiResponse } from "./utils/ApiResponse";

const app = express();
const frontendDist = process.env.FRONTEND_DIST;

// Shared request middleware
app.set("trust proxy", 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
  cors({
    origin: env.FRONTEND_ORIGIN,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
  requestId,
  cookieParser(),
  express.json({ limit: "20kb" }),
);

// Serve built assets before rate limiting and request logging.
if (frontendDist) {
  app.use(express.static(frontendDist, { index: false }));
}

if (process.env.NODE_ENV !== "test") {
  app.use(rateLimiter);
}
app.use(
  morgan("combined", {
    stream: { write: (message) => logger.info(message.trim()) },
  }),
);

// Health check and API routes
app.get("/health", asyncHandler((req, res) => {
  res.json(new ApiResponse({ status: "OK", uptime: process.uptime() }, "OK", req.id));
}));

app.use("/api/v1/auth", authRateLimiter, authRoutes);
app.use("/api/v1/content", contentRoutes);
app.use("/api/v1/tags", tagRoutes);
app.use("/api/v1/share", shareRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/ai", aiRateLimiter, aiRoutes);

// Let the frontend router handle page URLs.
if (frontendDist) {
  const indexFile = join(frontendDist, "index.html");
  app.get(/^\/(?!api(?:\/|$)|assets(?:\/|$)).*/, asyncHandler((_req, res) => {
    res.sendFile(indexFile);
  }));
}

// Final handlers
app.use(asyncHandler(() => {
  throw new ApiError(404, "Route not found");
}));

app.use(errorMiddleware);

export default app;
