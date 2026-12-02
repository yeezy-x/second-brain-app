import { createHash } from "node:crypto";
import bcrypt from "bcrypt";
import { ApiError } from "../../utils/ApiError";
import {
  createUser,
  findUserByEmail,
  findUserById,
  updateUserRefreshToken,
  replaceUserRefreshToken,
} from "./auth.repository";
import { generateAccessToken, generateRefreshToken } from "../../utils/jwt";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { Role } from "@prisma/client";

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
};

type AuthResult = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
};

const toAuthUser = (user: {
  id: string;
  email: string;
  role: Role;
}): AuthUser => ({
  id: user.id,
  email: user.email,
  role: user.role,
});

const digestRefreshToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

function getRefreshUserId(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_REFRESH_SECRET);
    if (typeof payload === "object" && typeof payload.id === "string") {
      return payload.id;
    }
  } catch {
    return null;
  }
  return null;
}

export const signUpService = async (email: string,password: string): Promise<AuthResult> => {
  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    throw new ApiError(400, "User already exists");
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await createUser({
    email,
    password: hashedPassword,
  });
  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id, user.role);
  await updateUserRefreshToken(user.id, digestRefreshToken(refreshToken));
  return {
    user: toAuthUser(user),
    accessToken,
    refreshToken,
  };
};

export const loginService = async (email: string,password: string): Promise<AuthResult> => {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new ApiError(400, "Invalid email or password");
  }
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new ApiError(400, "Invalid email or password");
  }
  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id, user.role);
  await updateUserRefreshToken(user.id, digestRefreshToken(refreshToken));
  return {
    user: toAuthUser(user),
    accessToken,
    refreshToken,
  };
};

export const refreshTokenService = async (token: string): Promise<AuthResult> => {
  if (!token) {
    throw new ApiError(401, "No refresh token");
  }
  const userId = getRefreshUserId(token);
  if (!userId) {
    throw new ApiError(401, "Invalid refresh token");
  }

  const user = await findUserById(userId);
  if (!user) {
    throw new ApiError(401, "Invalid refresh token");
  }

  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id, user.role);
  const { count } = await replaceUserRefreshToken(
    user.id,
    digestRefreshToken(token),
    digestRefreshToken(refreshToken),
  );
  if (count === 0) {
    throw new ApiError(401, "Invalid refresh token");
  }

  return { user: toAuthUser(user), accessToken, refreshToken };
};

export const logoutService = async (token: string) => {
  const userId = getRefreshUserId(token);
  if (userId) {
    await replaceUserRefreshToken(userId, digestRefreshToken(token), null);
  }
};

export const meService = async (userId: string): Promise<AuthUser> => {
  const user = await findUserById(userId);
  if (!user) {
    throw new ApiError(401, "Unauthorized");
  }
  return toAuthUser(user);
};
