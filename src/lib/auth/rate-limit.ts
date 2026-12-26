import "server-only";
import type { Db } from "mongodb";
import { rateLimits } from "@/lib/db/collections";

export type RateLimit = { key: string; max: number; windowMs: number };

const docId = (limit: RateLimit, now: number) => `${limit.key}:${Math.floor(now / limit.windowMs)}`;

/** بيسجّل محاولة، وبيرجّع false إذا تخطّينا الحد. العدّ بصير بعملية وحدة، فالمحاولات المتوازية بتنحسب كلها. */
export async function consume(db: Db, limit: RateLimit, now = Date.now()): Promise<boolean> {
  const windowEnd = (Math.floor(now / limit.windowMs) + 1) * limit.windowMs;
  const doc = await rateLimits(db).findOneAndUpdate(
    { _id: docId(limit, now) },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(windowEnd) } },
    { upsert: true, returnDocument: "after" },
  );
  return doc !== null && doc.count <= limit.max;
}

export async function reset(db: Db, limit: RateLimit, now = Date.now()): Promise<void> {
  await rateLimits(db).deleteOne({ _id: docId(limit, now) });
}
