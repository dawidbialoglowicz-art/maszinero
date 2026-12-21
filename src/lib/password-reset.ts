import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "./db";

export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
export const RESET_MAX_PER_HOUR = 3;

export const hashResetToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Tworzy jednorazowy token (zwracany tylko raz, w bazie zostaje skrót). null, gdy przekroczono limit na godzinę. */
export async function issueResetToken(userId: string, now = new Date()) {
  const recent = await db.passwordResetToken.count({
    where: { userId, createdAt: { gte: new Date(now.getTime() - 60 * 60 * 1000) } },
  });
  if (recent >= RESET_MAX_PER_HOUR) return null;
  const token = randomBytes(32).toString("base64url");
  await db.passwordResetToken.create({
    data: { userId, tokenHash: hashResetToken(token), expiresAt: new Date(now.getTime() + RESET_TOKEN_TTL_MS), createdAt: now },
  });
  return token;
}

/** Ważny (nieużyty, nieprzeterminowany) token albo null. */
export async function findValidResetToken(token: string, now = new Date()) {
  if (!token || token.length > 100) return null;
  const row = await db.passwordResetToken.findUnique({ where: { tokenHash: hashResetToken(token) } });
  if (!row || row.usedAt || row.expiresAt <= now) return null;
  return row;
}

/**
 * Zużywa token i ustawia nowe hasło w jednej transakcji. Podbija sessionVersion (wylogowuje
 * wszystkie urządzenia) i unieważnia pozostałe linki tego konta. Zwraca nową wersję sesji
 * albo null, gdy token był już nieważny (np. użyty równolegle w drugiej karcie).
 */
export async function consumeResetToken(token: string, passwordHash: string, now = new Date()) {
  return db.$transaction(async (tx: Prisma.TransactionClient) => {
    const used = await tx.passwordResetToken.updateMany({
      where: { tokenHash: hashResetToken(token), usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (used.count !== 1) return null;
    const row = await tx.passwordResetToken.findUniqueOrThrow({ where: { tokenHash: hashResetToken(token) } });
    const user = await tx.user.update({
      where: { id: row.userId },
      data: { passwordHash, sessionVersion: { increment: 1 } },
      select: { id: true, email: true, sessionVersion: true },
    });
    await tx.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: now } });
    return user;
  });
}
