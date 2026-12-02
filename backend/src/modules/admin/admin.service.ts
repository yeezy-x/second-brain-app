import { ApiError } from "../../utils/ApiError";
import { redis } from "../../config/redis";
import { logger } from "../../core/logger";
import { getContentByUserId } from "../content/content.service";
import * as adminRepository from "./admin.repository";

export const listUsersService = adminRepository.listUsers;

export const getUserContentService = async (userId: string) => {
  const user = await adminRepository.findUserById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  return getContentByUserId(userId);
};

export const adminDeleteContentService = async (id: string) => {
  const content = await adminRepository.findContentById(id);
  if (!content) {
    throw new ApiError(404, "Content not found");
  }
  await adminRepository.deleteContentById(id);
  try {
    await redis.incr(`version:${content.userId}`);
    await redis.expire(`version:${content.userId}`, 3600);
  } catch {
    logger.warn("Redis version bump failed");
  }
  return { success: true };
};

export const adminDeleteTagService = async (id: string) => {
  const tag = await adminRepository.findTagById(id);
  if (!tag) {
    throw new ApiError(404, "Tag not found");
  }
  await adminRepository.deleteTagById(id);
  try {
    await redis.del(`tags:${tag.userId}`);
  } catch {
    logger.warn({
      message: "Redis DEL failed",
      key: `tags:${tag.userId}`,
    });
  }
  return { success: true };
};

export const adminDisableShareService = async (shareId: string) => {
  const share = await adminRepository.findShareByShareId(shareId);
  if (!share) {
    throw new ApiError(404, "Share not found");
  }
  if (!share.isActive) {
    return { ...share, _id: share.id };
  }
  const updated = await adminRepository.markShareInactive(share.id);
  try {
    await redis.del(`share:${shareId}`);
  } catch {
    logger.warn({
      message: "Redis DEL failed",
      key: `share:${shareId}`,
    });
  }
  return { ...updated, _id: updated.id };
};
