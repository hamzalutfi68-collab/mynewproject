import "server-only";
import type { Db, ObjectId } from "mongodb";
import type { SalesChannel } from "@/lib/business/schema";
import type { DailyMetric, SourceKind } from "@/lib/meta/source";

export type UserDoc = {
  _id: ObjectId;
  email: string;
  passwordHash: string;
  createdAt: Date;
};

export type SessionDoc = {
  /** بصمة SHA-256 لرمز الجلسة. الرمز نفسه بيضل بالكوكي بس. */
  _id: string;
  userId: ObjectId;
  createdAt: Date;
  expiresAt: Date;
};

export type RateLimitDoc = {
  _id: string;
  count: number;
  expiresAt: Date;
};

export type BusinessDoc = {
  _id: ObjectId;
  ownerId: ObjectId;
  name: string;
  channels: SalesChannel[];
  createdAt: Date;
  updatedAt: Date;
};

export type DailyMetricDoc = DailyMetric & {
  _id: ObjectId;
  ownerId: ObjectId;
  businessId: ObjectId;
  currency: string;
  /** الشاشة بتقرر من هون إذا بتكتب «تجريبي». */
  source: SourceKind;
  updatedAt: Date;
};

export const users = (db: Db) => db.collection<UserDoc>("users");
export const sessions = (db: Db) => db.collection<SessionDoc>("sessions");
export const rateLimits = (db: Db) => db.collection<RateLimitDoc>("rateLimits");
export const businesses = (db: Db) => db.collection<BusinessDoc>("businesses");
export const dailyMetrics = (db: Db) => db.collection<DailyMetricDoc>("dailyMetrics");

export async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    users(db).createIndex({ email: 1 }, { unique: true }),
    sessions(db).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    sessions(db).createIndex({ userId: 1 }),
    rateLimits(db).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    businesses(db).createIndex({ ownerId: 1 }),
    dailyMetrics(db).createIndex({ ownerId: 1, businessId: 1, campaignId: 1, date: 1 }, { unique: true }),
    dailyMetrics(db).createIndex({ ownerId: 1, businessId: 1, channel: 1, date: -1 }),
  ]);
}
