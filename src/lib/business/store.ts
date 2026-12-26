import "server-only";
import { ObjectId, type Db } from "mongodb";
import { businesses } from "@/lib/db/collections";
import type { BusinessInput } from "./schema";

// كل دالة هون بتاخد ownerId وبتفلتر فيه. ما في قراءة ولا تعديل لبزنس برقمه لحاله.

export function findOwnedBusiness(db: Db, ownerId: ObjectId) {
  return businesses(db).findOne({ ownerId }, { sort: { _id: 1 } });
}

export async function createBusiness(db: Db, ownerId: ObjectId, input: BusinessInput): Promise<ObjectId> {
  const now = new Date();
  const _id = new ObjectId();
  await businesses(db).insertOne({ _id, ownerId, ...input, createdAt: now, updatedAt: now });
  return _id;
}

/** بيرجّع false إذا البزنس مش موجود أو مش لهالمستخدم. */
export async function updateBusiness(db: Db, ownerId: ObjectId, businessId: ObjectId, input: BusinessInput): Promise<boolean> {
  const result = await businesses(db).updateOne({ _id: businessId, ownerId }, { $set: { ...input, updatedAt: new Date() } });
  return result.matchedCount === 1;
}
