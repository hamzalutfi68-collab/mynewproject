import { ObjectId } from "mongodb";
import { expect, test } from "vitest";
import { createBusiness, updateBusiness } from "@/lib/business/store";
import { dayIn, lastFullWeek, weekOf } from "@/lib/dates";
import { dailyMetrics } from "@/lib/db/collections";
import { demoSource } from "@/lib/meta/demo";
import { findLatestWeek, syncMetrics } from "@/lib/metrics/store";
import { costPer, summarize } from "@/lib/metrics/summary";
import { formatMoney } from "@/lib/money";
import { setupTestDb } from "./db";

const db = setupTestDb();
const now = new Date("2026-12-27T12:00:00Z");
const week = { from: "2026-12-20", to: "2026-12-26" };

test("اليوم والأسبوع بتوقيت الحساب، والأسبوع من الأحد للسبت", () => {
  // بدمشق صار الأحد، وبـ UTC لسا السبت.
  const lateSaturday = new Date("2026-12-26T21:30:00Z");
  expect(dayIn("Asia/Damascus", lateSaturday)).toBe("2026-12-27");
  expect(dayIn("UTC", lateSaturday)).toBe("2026-12-26");
  expect(lastFullWeek("2026-12-27")).toEqual(week);
  expect(lastFullWeek("2026-12-26")).toEqual({ from: "2026-12-13", to: "2026-12-19" });
  expect(weekOf("2027-01-01")).toEqual({ from: "2026-12-27", to: "2027-01-02" });
});

test("الأرقام التجريبية ثابتة، صحيحة، ومجموع أسبوعها مطابق", async () => {
  const metrics = await demoSource.getDailyMetrics(week);
  expect(await demoSource.getDailyMetrics(week)).toEqual(metrics);
  expect(metrics.every((m) => [m.spendMinor, m.messages, m.visits, m.purchases].every((n) => Number.isInteger(n) && n >= 0))).toBe(true);

  const messages = summarize(metrics.filter((m) => m.channel === "messages"));
  expect(messages.total).toEqual({ spendMinor: 180_00, messages: 770, visits: 0, purchases: 0 });
  expect(messages.campaigns.map((c) => c.spendMinor)).toEqual([90_00, 60_00, 30_00]);
  const website = summarize(metrics.filter((m) => m.channel === "website"));
  expect(website.total).toEqual({ spendMinor: 240_00, messages: 0, visits: 1080, purchases: 22 });
});

test("الحملة اللي تغيّر اسمها بتضل حملة وحدة بآخر اسم", () => {
  const base = { campaignId: "a", channel: "messages" as const, spendMinor: 100, messages: 1, visits: 0, purchases: 0 };
  const { campaigns } = summarize([
    { ...base, date: "2026-12-21", campaignName: "جديد" },
    { ...base, date: "2026-12-20", campaignName: "قديم" },
  ]);
  expect(campaigns).toEqual([expect.objectContaining({ campaignName: "جديد", spendMinor: 200, messages: 2 })]);
});

test("بلا نتائج ما في تكلفة", () => {
  expect(costPer(500, 0)).toBeNull();
  expect(costPer(500, 10)).toBe(50);
});

test("المبلغ بينعرض حسب خانات العملة", () => {
  expect(formatMoney(180_00, "USD")).toBe("$180.00");
  expect(formatMoney(1500, "JOD")).toContain("1.500");
});

test("ما حدا بيوصل لأرقام غيره، ولا بيسحب بلا بزنس", async () => {
  const owner = new ObjectId();
  const stranger = new ObjectId();
  const businessId = await createBusiness(db(), owner, { name: "متجري", channels: ["messages"] });
  expect(await syncMetrics(db(), owner, demoSource, now)).toBe(true);

  expect(await findLatestWeek(db(), stranger, businessId, "messages")).toBeNull();
  expect(await syncMetrics(db(), stranger, demoSource, now)).toBe(false);
  expect(await dailyMetrics(db()).countDocuments({ ownerId: stranger })).toBe(0);

  const latest = await findLatestWeek(db(), owner, businessId, "messages");
  expect(latest).toMatchObject({ week, currency: "USD", source: "demo" });
  expect(summarize(latest!.metrics).total.spendMinor).toBe(180_00);
});

test("إعادة السحب ما بتكرر الأيام، وبتجيب بس طرق البيع المختارة", async () => {
  const owner = new ObjectId();
  const businessId = await createBusiness(db(), owner, { name: "متجر", channels: ["messages"] });
  const stored = () => dailyMetrics(db()).countDocuments({ ownerId: owner });

  await Promise.all([1, 2].map(() => syncMetrics(db(), owner, demoSource, now)));
  await syncMetrics(db(), owner, demoSource, now);
  expect(await stored()).toBe(3 * 28);
  expect(await findLatestWeek(db(), owner, businessId, "website")).toBeNull();

  await updateBusiness(db(), owner, businessId, { name: "متجر", channels: ["messages", "website"] });
  await syncMetrics(db(), owner, demoSource, now);
  expect(await stored()).toBe(6 * 28);
});
