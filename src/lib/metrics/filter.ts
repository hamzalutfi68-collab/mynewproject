import { addDays, weekOf, type Day, type DayRange } from "@/lib/dates";
import type { DailyMetric } from "@/lib/meta/source";

export type MetricsFilter = { range: DayRange; query: string };
type SearchParams = Record<string, string | string[] | undefined>;

const PRESETS = [
  { label: "آخر أسبوع", weeks: 1 },
  { label: "آخر أسبوعين", weeks: 2 },
  { label: "آخر 4 أسابيع", weeks: 4 },
];

/** فترات جاهزة، محسوبة من آخر يوم عنا أرقامه مش من اليوم. */
export function presetRanges(stored: DayRange): { label: string; range: DayRange }[] {
  const { from, to } = weekOf(stored.to);
  return PRESETS.map(({ label, weeks }) => ({ label, range: { from: addDays(from, -7 * (weeks - 1)), to } }));
}

const text = (value: string | string[] | undefined): string => (typeof value === "string" ? value.trim() : "");

function parseDay(value: string): Day | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  // 2026-02-31 شكله صحيح بس مش يوم حقيقي.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : null;
}

/** بيقرأ الفلتر من الرابط. التاريخ الغلط منتجاهله، وبلا تواريخ منعرض آخر أسبوع. */
export function parseFilter(params: SearchParams, stored: DayRange): MetricsFilter {
  const query = text(params.q);
  const from = parseDay(text(params.from));
  const to = parseDay(text(params.to));
  if (!from && !to) return { range: weekOf(stored.to), query };

  const range = { from: from ?? stored.from, to: to ?? stored.to };
  return { range: range.from <= range.to ? range : { from: range.to, to: range.from }, query };
}

/** بحث برقم الحملة أو اسمها، أو بجزء منهم. */
export function matchCampaigns<T extends Pick<DailyMetric, "campaignId" | "campaignName">>(campaigns: T[], query: string): T[] {
  const needle = query.toLowerCase();
  return campaigns.filter(({ campaignId, campaignName }) => [campaignId, campaignName].some((value) => value.toLowerCase().includes(needle)));
}
