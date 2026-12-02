import type { Request, Response, NextFunction } from "express";

type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => void | Promise<void>;

// Express 5 handles thrown errors and rejected promises from this handler.
export const asyncHandler = (fn: AsyncRequestHandler) => fn;
