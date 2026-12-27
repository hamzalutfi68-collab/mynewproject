import type { SalesChannel } from "@/lib/business/schema";
import { costPer, type CampaignTotals } from "@/lib/metrics/summary";

// دوال صافية: نفس الأرقام بتعطي نفس الحكم دايماً. الكلام اللي بيشوفه الزبون بـ text.ts.

/** تحت هالعدد من المبيعات منقول «العدد لسا صغير»، وما منوصي بإيقاف ولا زيادة. */
export const MIN_TOTAL_SALES = 30;
/** أقل مبيعات لحملة لنقيس غيرها عليها. بيعة وحدة بالحظ ما بتعمل حملة رابحة. */
export const MIN_BEST_SALES = 10;
/** ما منوصي بإيقاف حملة قبل ما تصرف مبلغ كان لازم يجيب هالعدد، بتكلفة الحملة الأفضل. */
export const MIN_EXPECTED_SALES = 20;

export type CampaignInput = {
  campaignId: string;
  campaignName: string;
  spendMinor: number;
  /** رسايل أو زيارات، حسب طريقة البيع. */
  results: number;
  /** null = ما منعرف المبيعات. هاد غير صفر. */
  sales: number | null;
};

export type CampaignCosts = CampaignInput & { costPerResult: number | null; costPerSale: number | null };

export type Verdict =
  | { kind: "no_spend" }
  | { kind: "no_results" }
  | { kind: "missing_sales"; missing: CampaignCosts[] }
  | { kind: "no_sales" }
  | { kind: "cheap_result_costly_sale"; cheapest: CampaignCosts; best: CampaignCosts }
  | { kind: "same_winner"; best: CampaignCosts }
  | { kind: "overall" };

export type Recommendation =
  | { kind: "check_tracking" }
  | { kind: "check_delivery" }
  | { kind: "record_sales" }
  | { kind: "check_path" }
  | { kind: "stop"; campaign: CampaignCosts; best: CampaignCosts }
  | { kind: "scale"; best: CampaignCosts }
  | { kind: "watch"; campaign: CampaignCosts; best: CampaignCosts }
  | { kind: "keep" };

export type Diagnosis = {
  channel: SalesChannel;
  total: { spendMinor: number; results: number; sales: number | null; costPerSale: number | null };
  /** اللي صرفت بس، والأعلى صرفاً أول. */
  campaigns: CampaignCosts[];
  verdict: Verdict;
  /** none: ما في مبيعات معروفة. low: العدد صغير. enough: بيكفي للتوصية. */
  confidence: "none" | "low" | "enough";
  /** مرتبة: الأهم أول. */
  recommendations: Recommendation[];
};

/** مبيعات الموقع من البكسل. ومبيعات الرسايل ما منعرفها لحد ما يدخّلها الزبون (الخطوة 4). */
export const campaignInputs = (channel: SalesChannel, campaigns: CampaignTotals[]): CampaignInput[] =>
  campaigns.map(({ campaignId, campaignName, spendMinor, messages, visits, purchases }) => ({
    campaignId,
    campaignName,
    spendMinor,
    results: channel === "messages" ? messages : visits,
    sales: channel === "messages" ? null : purchases,
  }));

/** الأقل تكلفة. اللي ما إلها تكلفة (null) ما بتدخل بالمقارنة. */
function cheapestBy(campaigns: CampaignCosts[], cost: "costPerResult" | "costPerSale"): CampaignCosts | null {
  const known = campaigns.filter((campaign) => campaign[cost] !== null);
  return known.length > 0 ? known.reduce((a, b) => (b[cost]! < a[cost]! ? b : a)) : null;
}

/** كم بيعة كان لازم يجيب صرف هالحملة، لو تكلفة البيعة متل الأفضل. */
const expectedSales = (campaign: CampaignCosts, best: CampaignCosts) => campaign.spendMinor / best.costPerSale!;

export function diagnose(channel: SalesChannel, inputs: CampaignInput[]): Diagnosis {
  const campaigns = inputs
    .filter((input) => input.spendMinor > 0)
    .map((input) => ({
      ...input,
      costPerResult: costPer(input.spendMinor, input.results),
      costPerSale: input.sales === null ? null : costPer(input.spendMinor, input.sales),
    }))
    .sort((a, b) => b.spendMinor - a.spendMinor);

  const missing = campaigns.filter((campaign) => campaign.sales === null);
  const spendMinor = campaigns.reduce((sum, campaign) => sum + campaign.spendMinor, 0);
  const results = campaigns.reduce((sum, campaign) => sum + campaign.results, 0);
  const knownSales = campaigns.reduce((sum, campaign) => sum + (campaign.sales ?? 0), 0);
  // إذا ناقص مبيعات حملة وحدة، المجموع مش معروف.
  const sales = campaigns.length === 0 || missing.length > 0 ? null : knownSales;

  const base = {
    channel,
    campaigns,
    total: { spendMinor, results, sales, costPerSale: sales === null ? null : costPer(spendMinor, sales) },
    confidence: sales === null ? ("none" as const) : sales < MIN_TOTAL_SALES ? ("low" as const) : ("enough" as const),
  };

  if (campaigns.length === 0) return { ...base, verdict: { kind: "no_spend" }, recommendations: [] };
  const tracking: Recommendation[] = channel === "website" ? [{ kind: "check_tracking" }] : [];
  if (results === 0 && knownSales === 0) {
    return { ...base, verdict: { kind: "no_results" }, recommendations: [{ kind: "check_delivery" }, ...tracking] };
  }
  if (sales === null) {
    return { ...base, verdict: { kind: "missing_sales", missing }, recommendations: [{ kind: "record_sales" }, ...tracking] };
  }
  if (sales === 0) {
    return { ...base, verdict: { kind: "no_sales" }, recommendations: [...tracking, { kind: "check_path" }] };
  }

  // مع عدد كافي منقيس على حملة مبيعاتها كفاية. ومع عدد صغير منعرض الأرخص متل ما هي، كإشارة بس.
  const reliable =
    base.confidence === "enough" ? cheapestBy(campaigns.filter((campaign) => campaign.sales! >= MIN_BEST_SALES), "costPerSale") : null;
  const best = reliable ?? cheapestBy(campaigns, "costPerSale")!;
  const compared = compare(campaigns, best, reliable !== null);
  const recommendations = [...tracking, ...compared];
  return {
    ...base,
    verdict: judge(campaigns, best),
    recommendations: recommendations.length > 0 ? recommendations : [{ kind: "keep" }],
  };
}

function judge(campaigns: CampaignCosts[], best: CampaignCosts): Verdict {
  const cheapest = cheapestBy(campaigns, "costPerResult");
  if (campaigns.length === 1 || !cheapest) return { kind: "overall" };
  if (cheapest.costPerSale === null || cheapest.costPerSale > best.costPerSale!) {
    return { kind: "cheap_result_costly_sale", cheapest, best };
  }
  const bestOfAll = cheapestBy(campaigns, "costPerSale")!;
  return cheapest === best && best === bestOfAll ? { kind: "same_winner", best } : { kind: "overall" };
}

/** الحملات اللي مبيعاتها نص المتوقع أو أقل، والأكتر خسارة أول. */
function compare(campaigns: CampaignCosts[], best: CampaignCosts, enough: boolean): Recommendation[] {
  const lost = (campaign: CampaignCosts) => expectedSales(campaign, best) - campaign.sales!;
  const weak = campaigns
    .filter((campaign) => campaign !== best && campaign.sales! <= expectedSales(campaign, best) / 2)
    .sort((a, b) => lost(b) - lost(a));

  const toStop = enough ? weak.filter((campaign) => expectedSales(campaign, best) >= MIN_EXPECTED_SALES) : [];
  if (toStop.length > 0) {
    return [...toStop.map((campaign) => ({ kind: "stop" as const, campaign, best })), { kind: "scale", best }];
  }
  return weak.length > 0 ? [{ kind: "watch", campaign: weak[0], best }] : [];
}
