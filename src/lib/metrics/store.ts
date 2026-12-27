import "server-only";
import { ObjectId, type Db } from "mongodb";
import type { SalesChannel } from "@/lib/business/schema";
import { findOwnedBusiness } from "@/lib/business/store";
import { addDays, dayIn, lastFullWeek, weekOf, type DayRange } from "@/lib/dates";
import { dailyMetrics } from "@/lib/db/collections";
import type { MetaSource, SourceKind } from "@/lib/meta/source";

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

/** أول وآخر يوم عنا أرقامهم لطريقة بيع وحدة، أو null إذا ما سحبنا شي لسا. */
export async function findStoredDays(db: Db, ownerId: ObjectId, businessId: ObjectId, channel: SalesChannel) {
  const owned = { ownerId, businessId, channel };
  const latest = await dailyMetrics(db).findOne(owned, { sort: { date: -1 } });
  if (!latest) return null;

  const { source, currency } = latest;
  const earliest = await dailyMetrics(db).findOne({ ...owned, source }, { sort: { date: 1 } });
  return { days: { from: earliest?.date ?? latest.date, to: latest.date }, source, currency };
}

export function findMetrics(
  db: Db,
  ownerId: ObjectId,
  businessId: ObjectId,
  { channel, source, range }: { channel: SalesChannel; source: SourceKind; range: DayRange },
) {
  return dailyMetrics(db)
    .find({ ownerId, businessId, channel, source, date: { $gte: range.from, $lte: range.to } })
    .toArray();
}

/** أرقام آخر أسبوع مخزّن لطريقة بيع وحدة، أو null إذا ما سحبنا شي لسا. */
export async function findLatestWeek(db: Db, ownerId: ObjectId, businessId: ObjectId, channel: SalesChannel) {
  const stored = await findStoredDays(db, ownerId, businessId, channel);
  if (!stored) return null;

  const { source, currency } = stored;
  const week = weekOf(stored.days.to);
  return { week, metrics: await findMetrics(db, ownerId, businessId, { channel, source, range: week }), currency, source };
}
