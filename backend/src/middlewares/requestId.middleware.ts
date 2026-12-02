import { randomUUID } from "node:crypto";
import { asyncHandler } from "./asyncHandler";

const validId = /^[A-Za-z0-9._:-]{1,128}$/;

export const requestId = asyncHandler((req, res, next) => {
  const incoming = req.get("x-request-id");
  req.id = incoming && validId.test(incoming) ? incoming : randomUUID();
  res.setHeader("x-request-id", req.id);
  next();
});
