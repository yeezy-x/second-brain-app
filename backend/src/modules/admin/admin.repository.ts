import { prisma } from "../../config/db";

export const listUsers = () =>
  prisma.user.findMany({
    select: { id: true, email: true, role: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });

export const findUserById = (id: string) =>
  prisma.user.findUnique({ where: { id }, select: { id: true } });

export const findContentById = (id: string) =>
  prisma.content.findUnique({ where: { id }, select: { userId: true } });

export const deleteContentById = (id: string) =>
  prisma.content.delete({ where: { id } });

export const findTagById = (id: string) =>
  prisma.tag.findUnique({ where: { id }, select: { userId: true } });

export const deleteTagById = (id: string) =>
  prisma.tag.delete({ where: { id } });

export const findShareByShareId = (shareId: string) =>
  prisma.share.findFirst({ where: { shareId } });

export const markShareInactive = (id: string) =>
  prisma.share.update({ where: { id }, data: { isActive: false } });
