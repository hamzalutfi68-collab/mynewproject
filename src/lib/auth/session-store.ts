import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { Db, ObjectId } from "mongodb";
import { sessions, users } from "@/lib/db/collections";

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(db: Db, userId: ObjectId, now = new Date()) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  await sessions(db).insertOne({ _id: hashToken(token), userId, createdAt: now, expiresAt });
  return { token, expiresAt };
}

export async function findSessionUser(db: Db, token: string, now = new Date()) {
  // MongoDB بيحذف الجلسات المنتهية بعد شوي مش فوراً، فمنتأكد من التاريخ كمان.
  const session = await sessions(db).findOne({ _id: hashToken(token), expiresAt: { $gt: now } });
  if (!session) return null;

  const user = await users(db).findOne({ _id: session.userId }, { projection: { email: 1 } });
  return user && { id: user._id, email: user.email };
}

export async function deleteSession(db: Db, token: string): Promise<void> {
  await sessions(db).deleteOne({ _id: hashToken(token) });
}
