import { Request, Response } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import {
  signUpService,
  loginService,
  refreshTokenService,
  logoutService,
  meService,
} from "./auth.service";
import { signupSchema, loginSchema } from "./auth.schema";
import { ApiResponse } from "../../utils/ApiResponse";
import { ApiError } from "../../utils/ApiError";
import { validate } from "../../utils/validate";
import {
  REFRESH_COOKIE,
  clearAuthCookies,
  setAuthCookies,
} from "../../utils/cookies";

function requireUser(req: Request): string {
  if (!req.user?.id) {
    throw new ApiError(401, "Unauthorized");
  }
  return req.user.id;
}

export const signup = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = validate(signupSchema, req.body);
  const { user, accessToken, refreshToken } = await signUpService(
    email,
    password
  );
  setAuthCookies(res, { accessToken, refreshToken });
  res.status(201).json(new ApiResponse(user, "User created", req.id));
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = validate(loginSchema, req.body);
  const { user, accessToken, refreshToken } = await loginService(
    email,
    password
  );
  setAuthCookies(res, { accessToken, refreshToken });
  res.status(200).json(new ApiResponse(user, "Login successful", req.id));
});

function readRefreshToken(req: Request): string {
  const cookie = req.cookies?.[REFRESH_COOKIE];
  if (typeof cookie === "string" && cookie) {
    return cookie;
  }
  const token = req.body?.refreshToken;
  return typeof token === "string" ? token : "";
}

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const result = await refreshTokenService(readRefreshToken(req));
  setAuthCookies(res, {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
  });
  res.status(200).json(new ApiResponse(result.user, "Token refreshed", req.id));
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  await logoutService(readRefreshToken(req));
  clearAuthCookies(res);
  res.status(200).json(new ApiResponse(null, "Logged out", req.id));
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUser(req);
  const user = await meService(userId);
  res.status(200).json(new ApiResponse(user, "OK", req.id));
});
