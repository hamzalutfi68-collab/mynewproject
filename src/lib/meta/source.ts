import type { SalesChannel } from "@/lib/business/schema";
import type { Day, DayRange } from "@/lib/dates";

export type DailyMetric = {
  campaignId: string;
  campaignName: string;
  /** وين بتبيع هالحملة: بالرسايل أو بالموقع. */
  channel: SalesChannel;
  date: Day;
  /** رقم صحيح بأصغر وحدة من عملة الحساب. */
  spendMinor: number;
  messages: number;
  visits: number;
  /** الشراء اللي سجّله البكسل، مش المبيعات الفعلية. */
  purchases: number;
};

export type SourceKind = "demo" | "read";

/** قراءة بس: ما منضيف هون أي دالة بتعدّل بالحساب الإعلاني. */
export interface MetaSource {
  readonly kind: SourceKind;
  getAccount(): Promise<{ currency: string; timeZone: string }>;
  getDailyMetrics(range: DayRange): Promise<DailyMetric[]>;
}
