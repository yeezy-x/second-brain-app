import type { ZodTypeAny } from "zod";
import { asyncHandler } from "./asyncHandler";

const validate = <T extends ZodTypeAny>(schema: T, source: "body" | "query" | "params") =>
  asyncHandler((req, _res, next) => {
    const data = req[source];
    const result = schema.safeParse(data);
    if (!result.success) {
      throw result.error;
    }
    if (source === "body") req.validatedBody = result.data;
    if (source === "query") req.validatedQuery = result.data;
    if (source === "params") req.validatedParams = result.data;
    next();
  });

export const validateBody = <T extends ZodTypeAny>(schema: T) =>
  validate(schema, "body");

export const validateQuery = <T extends ZodTypeAny>(schema: T) =>
  validate(schema, "query");

export const validateParams = <T extends ZodTypeAny>(schema: T) =>
  validate(schema, "params");
