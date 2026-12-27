import type { DailyMetric } from "@/lib/meta/source";

export type Totals = Pick<DailyMetric, "spendMinor" | "messages" | "visits" | "purchases">;
export type CampaignTotals = Totals & { campaignId: string; campaignName: string };

const add = (a: Totals, b: Totals): Totals => ({
  spendMinor: a.spendMinor + b.spendMinor,
  messages: a.messages + b.messages,
  visits: a.visits + b.visits,
  purchases: a.purchases + b.purchases,
});

const ZERO: Totals = { spendMinor: 0, messages: 0, visits: 0, purchases: 0 };

/** مجموع كل حملة، والأعلى صرفاً أول. إذا تغيّر اسم الحملة، مناخد آخر اسم. */
export function summarize(metrics: DailyMetric[]): { total: Totals; campaigns: CampaignTotals[] } {
  const byCampaign = new Map<string, CampaignTotals>();
  for (const metric of metrics.toSorted((a, b) => a.date.localeCompare(b.date))) {
    const { campaignId, campaignName } = metric;
    byCampaign.set(campaignId, { campaignId, campaignName, ...add(byCampaign.get(campaignId) ?? ZERO, metric) });
  }
  const campaigns = [...byCampaign.values()].sort((a, b) => b.spendMinor - a.spendMinor);
  return { total: campaigns.reduce(add, ZERO), campaigns };
}

/** تكلفة النتيجة الوحدة، أو null إذا ما في نتائج: ما منقسم على صفر، وما منقول «ببلاش». */
export const costPer = (spendMinor: number, count: number): number | null => (count > 0 ? spendMinor / count : null);
