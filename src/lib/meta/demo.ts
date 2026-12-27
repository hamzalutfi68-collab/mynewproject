import { addDays, weekday, type Day } from "@/lib/dates";
import type { DailyMetric, MetaSource } from "./source";

// أرقام مخترعة وثابتة لنبني عليها الشاشات. كل أسبوع إله نفس المجموع، ومش مأخوذة من أي حساب.
type WeeklyTotals = Omit<DailyMetric, "date">;

const campaigns: WeeklyTotals[] = [
  { campaignId: "demo-messages-1", campaignName: "عرض الشتوية", channel: "messages", spendMinor: 90_00, messages: 600, visits: 0, purchases: 0 },
  { campaignId: "demo-messages-2", campaignName: "المنتج الجديد", channel: "messages", spendMinor: 60_00, messages: 120, visits: 0, purchases: 0 },
  { campaignId: "demo-messages-3", campaignName: "ناس تفاعلوا قبل", channel: "messages", spendMinor: 30_00, messages: 50, visits: 0, purchases: 0 },
  { campaignId: "demo-website-1", campaignName: "عرض الشتوية", channel: "website", spendMinor: 120_00, messages: 0, visits: 800, purchases: 4 },
  { campaignId: "demo-website-2", campaignName: "المنتج الجديد", channel: "website", spendMinor: 80_00, messages: 0, visits: 200, purchases: 10 },
  { campaignId: "demo-website-3", campaignName: "ناس زاروا الموقع", channel: "website", spendMinor: 40_00, messages: 0, visits: 80, purchases: 8 },
];

// حصة كل يوم بالمية، من الأحد للسبت.
const DAY_SHARES = [16, 13, 14, 13, 17, 15, 12];

/** بتوزّع مجموع الأسبوع عالأيام بأرقام صحيحة، ومجموعها بيضل مطابق. */
function shareOf(total: number, dayIndex: number): number {
  const upTo = (days: number) => Math.round((total * DAY_SHARES.slice(0, days).reduce((a, b) => a + b, 0)) / 100);
  return upTo(dayIndex + 1) - upTo(dayIndex);
}

function metricOn(date: Day, campaign: WeeklyTotals): DailyMetric {
  const day = weekday(date);
  return {
    ...campaign,
    date,
    spendMinor: shareOf(campaign.spendMinor, day),
    messages: shareOf(campaign.messages, day),
    visits: shareOf(campaign.visits, day),
    purchases: shareOf(campaign.purchases, day),
  };
}

export const demoSource: MetaSource = {
  kind: "demo",
  async getAccount() {
    return { currency: "USD", timeZone: "Asia/Damascus" };
  },
  async getDailyMetrics({ from, to }) {
    const metrics: DailyMetric[] = [];
    for (let date = from; date <= to; date = addDays(date, 1)) {
      metrics.push(...campaigns.map((campaign) => metricOn(date, campaign)));
    }
    return metrics;
  },
};
