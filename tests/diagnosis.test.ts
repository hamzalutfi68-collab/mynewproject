import { expect, test } from "vitest";
import type { SalesChannel } from "@/lib/business/schema";
import { campaignInputs, diagnose, type CampaignInput } from "@/lib/diagnosis/engine";
import { countSales, describe as describeText } from "@/lib/diagnosis/text";
import { demoSource } from "@/lib/meta/demo";
import { summarize } from "@/lib/metrics/summary";

/** [الصرف بالدولار، النتائج، المبيعات] */
const inputs = (...rows: [number, number, number | null][]): CampaignInput[] =>
  rows.map(([dollars, results, sales], i) => ({ campaignId: `c${i}`, campaignName: `حملة ${i}`, spendMinor: dollars * 100, results, sales }));
const run = (channel: SalesChannel, ...rows: [number, number, number | null][]) => diagnose(channel, inputs(...rows));
const kinds = (diagnosis: ReturnType<typeof run>) => diagnosis.recommendations.map((r) => r.kind);
const allText = (diagnosis: ReturnType<typeof run>) => JSON.stringify(describeText(diagnosis, "USD"));

test("«ما دخّل مبيعات» غير «صفر مبيعات»", () => {
  const unknown = run("messages", [90, 600, null], [60, 120, null]);
  expect(unknown.verdict.kind).toBe("missing_sales");
  expect(unknown.total).toMatchObject({ sales: null, costPerSale: null });
  expect(unknown.confidence).toBe("none");
  expect(kinds(unknown)).toEqual(["record_sales"]);

  const zero = run("messages", [90, 600, 0], [60, 120, 0]);
  expect(zero.verdict.kind).toBe("no_sales");
  expect(zero.total).toMatchObject({ sales: 0, costPerSale: null });
  expect(kinds(zero)).toEqual(["check_path"]);
  expect(allText(zero)).not.toBe(allText(unknown));
});

test("إذا ناقص مبيعات حملة وحدة، ما منحكم ومنقول أي وحدة", () => {
  const partial = run("messages", [90, 600, 40], [60, 120, null]);
  expect(partial.total.sales).toBeNull();
  expect(partial.verdict).toMatchObject({ kind: "missing_sales", missing: [{ campaignId: "c1" }] });
  expect(kinds(partial)).toEqual(["record_sales"]);
});

test("أرخص رسالة مش أرخص بيعة، ومع عدد صغير ما في إيقاف", () => {
  const result = run("messages", [90, 600, 2], [60, 120, 8], [30, 50, 5]);
  expect(result.verdict).toMatchObject({ kind: "cheap_result_costly_sale", cheapest: { campaignId: "c0" }, best: { campaignId: "c2" } });
  expect(result.confidence).toBe("low");
  expect(result.recommendations).toMatchObject([{ kind: "watch", campaign: { campaignId: "c0" } }]);
  expect(allText(result)).toContain("العدد لسا صغير");
});

test("مع عدد كافي منوصي بإيقاف الأضعف وزيادة الأفضل", () => {
  const result = run("messages", [200, 900, 4], [100, 150, 40]);
  expect(result.confidence).toBe("enough");
  expect(result.recommendations).toMatchObject([
    { kind: "stop", campaign: { campaignId: "c0" }, best: { campaignId: "c1" } },
    { kind: "scale", best: { campaignId: "c1" } },
  ]);
  expect(kinds(run("messages", [200, 900, 0], [100, 150, 40]))).toEqual(["stop", "scale"]);
});

test("حدود التوصية بالإيقاف", () => {
  // 29 بيعة: صغير. 30: بيكفي.
  expect(kinds(run("messages", [100, 100, 0], [100, 100, 29]))).toEqual(["watch"]);
  expect(kinds(run("messages", [100, 100, 0], [100, 100, 30]))).toEqual(["stop", "scale"]);
  // الحملة الضعيفة لسا ما صرفت ما بيكفي لـ 20 بيعة متوقعة (التكلفة 2$).
  expect(kinds(run("messages", [39, 100, 0], [100, 100, 50]))).toEqual(["watch"]);
  expect(kinds(run("messages", [40, 100, 0], [100, 100, 50]))).toEqual(["stop", "scale"]);
  // أكتر من نص المتوقع: الفرق مش كبير.
  expect(kinds(run("messages", [100, 100, 26], [100, 100, 50]))).toEqual(["keep"]);
});

test("بيعة وحدة بالحظ ما بتعمل حملة رابحة", () => {
  const result = run("messages", [1, 20, 1], [200, 100, 50], [200, 100, 10]);
  expect(result.recommendations).toMatchObject([{ kind: "stop", campaign: { campaignId: "c2" } }, { kind: "scale", best: { campaignId: "c1" } }]);
  // ولا بتخلّينا نقول عن غيرها «الأرخص».
  expect(run("messages", [1, 1, 1], [200, 400, 50]).verdict.kind).toBe("overall");
});

test("حملة وحدة، أو نفس الرابح بالتنتين", () => {
  expect(run("messages", [90, 600, 40]).verdict.kind).toBe("overall");
  expect(kinds(run("messages", [90, 600, 40]))).toEqual(["keep"]);
  expect(run("messages", [50, 500, 40], [50, 100, 30]).verdict).toMatchObject({ kind: "same_winner", best: { campaignId: "c0" } });
});

test("بالموقع البكسل بينفحص أول شي", () => {
  expect(run("website", [120, 800, 0]).verdict.kind).toBe("no_sales");
  expect(kinds(run("website", [120, 800, 0]))).toEqual(["check_tracking", "check_path"]);
  expect(kinds(run("website", [200, 900, 4], [100, 150, 40]))).toEqual(["check_tracking", "stop", "scale"]);
});

test("بلا صرف أو بلا نتائج", () => {
  expect(run("messages")).toMatchObject({ verdict: { kind: "no_spend" }, recommendations: [], total: { sales: null } });
  // حملة ما صرفت ما بتدخل بالمقارنة.
  expect(run("messages", [0, 5, null], [90, 600, 40])).toMatchObject({ campaigns: [{ campaignId: "c1" }], total: { sales: 40 } });
  expect(run("messages", [90, 0, null]).verdict.kind).toBe("no_results");
  expect(kinds(run("website", [90, 0, 0]))).toEqual(["check_delivery", "check_tracking"]);
  // شراء بلا زيارات مسجّلة: في بيع، فما منقول «ما في نتائج».
  expect(run("website", [90, 0, 3]).verdict.kind).toBe("overall");
});

test("كل نص جاهز بلا قيم ناقصة، وترتيب الحملات ما بيغيّر الحكم", () => {
  const amounts = [0, 1, 40, 200];
  const sales = [null, 0, 1, 12, 60];
  for (const channel of ["messages", "website"] as const) {
    for (const a of amounts) for (const b of amounts) for (const x of sales) for (const y of sales) for (const n of [0, 300]) {
      const rows = inputs([a, n, x], [b, 100, y]);
      const { confidence, ...text } = describeText(diagnose(channel, rows), "USD");
      expect(JSON.stringify([text, confidence ?? ""])).not.toMatch(/undefined|NaN|Infinity|null/);
      if (a !== b) expect(diagnose(channel, rows.toReversed())).toEqual(diagnose(channel, rows));
    }
  }
});

test("الأرقام التجريبية: رسايل بلا مبيعات، وموقع بعدد صغير", async () => {
  const metrics = await demoSource.getDailyMetrics({ from: "2026-12-20", to: "2026-12-26" });
  const of = (channel: SalesChannel) => diagnose(channel, campaignInputs(channel, summarize(metrics.filter((m) => m.channel === channel)).campaigns));

  expect(of("messages")).toMatchObject({ verdict: { kind: "missing_sales" }, total: { results: 770, sales: null } });
  const website = of("website");
  expect(website).toMatchObject({ verdict: { kind: "cheap_result_costly_sale" }, confidence: "low", total: { results: 1080, sales: 22 } });
  expect(kinds(website)).toEqual(["check_tracking", "watch"]);
  expect(describeText(website, "USD").explain).toBe(
    "حملة «عرض الشتوية» بتجيب الزيارة بـ $0.15، بس البيعة منها بتكلّف $30.00. وحملة «ناس زاروا الموقع» بتجيب البيعة بـ $5.00.",
  );
});

test("العدد بالعامية", () => {
  expect([0, 1, 2, 3, 10, 11, 22, 103].map(countSales)).toEqual([
    "ولا بيعة", "بيعة وحدة", "بيعتين", "3 بيعات", "10 بيعات", "11 بيعة", "22 بيعة", "103 بيعات",
  ]);
});
