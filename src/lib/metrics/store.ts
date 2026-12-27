import "server-only";
import { ObjectId, type Db } from "mongodb";
import type { SalesChannel } from "@/lib/business/schema";
import { findOwnedBusiness } from "@/lib/business/store";
import { addDays, dayIn, lastFullWeek, weekOf } from "@/lib/dates";
import { dailyMetrics } from "@/lib/db/collections";
import type { MetaSource } from "@/lib/meta/source";

const WEEKS_TO_SYNC = 4;

/**
 * بيسحب آخر 4 أسابيع كاملة لبزنس هالمستخدم. إعادة السحب بتحدّث نفس الأيام وما بتكررها.
 * بيرجّع false إذا المستخدم ما عنده بزنس.
 */
export async function syncMetrics(db: Db, ownerId: ObjectId, source: MetaSource, now = new Date()): Promise<boolean> {
  const business = await findOwnedBusiness(db, ownerId);
  if (!business) return false;

  const { currency, timeZone } = await source.getAccount();
  const { from, to } = lastFullWeek(dayIn(timeZone, now));
  const metrics = await source.getDailyMetrics({ from: addDays(from, -7 * (WEEKS_TO_SYNC - 1)), to });

  const updates = metrics
    .filter((metric) => business.channels.includes(metric.channel))
    .map(({ campaignId, date, ...values }) => ({
      updateOne: {
        filter: { ownerId, businessId: business._id, campaignId, date },
        update: { $set: { ...values, currency, source: source.kind, updatedAt: now } },
        upsert: true,
      },
    }));
  if (updates.length > 0) await dailyMetrics(db).bulkWrite(updates, { ordered: false });
  return true;
}

/** أرقام آخر أسبوع مخزّن لطريقة بيع وحدة، أو null إذا ما سحبنا شي لسا. */
export async function findLatestWeek(db: Db, ownerId: ObjectId, businessId: ObjectId, channel: SalesChannel) {
  const owned = { ownerId, businessId, channel };
  const latest = await dailyMetrics(db).findOne(owned, { sort: { date: -1 } });
  if (!latest) return null;

  const week = weekOf(latest.date);
  const metrics = await dailyMetrics(db)
    .find({ ...owned, source: latest.source, date: { $gte: week.from, $lte: week.to } })
    .toArray();
  return { week, metrics, currency: latest.currency, source: latest.source };
}
