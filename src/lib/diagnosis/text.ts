import type { SalesChannel } from "@/lib/business/schema";
import { formatMoney } from "@/lib/money";
import type { CampaignCosts, Diagnosis, Recommendation } from "./engine";

// قوالب ثابتة بالعامية. الـ AI ممكن يحسّن الصياغة بعدين، والمنصة بتضل شغّالة بدونه.

type Forms = { one: string; two: string; few: string };
const SALE: Forms = { one: "بيعة", two: "بيعتين", few: "بيعات" };

export const resultForms: Record<SalesChannel, Forms> = {
  messages: { one: "رسالة", two: "رسالتين", few: "رسايل" },
  website: { one: "زيارة", two: "زيارتين", few: "زيارات" },
};

/** «ولا بيعة»، «بيعة وحدة»، «بيعتين»، «3 بيعات»، «22 بيعة». */
export function countOf(count: number, { one, two, few }: Forms): string {
  if (count === 0) return `ولا ${one}`;
  if (count === 1) return `${one} وحدة`;
  if (count === 2) return two;
  const rest = count % 100;
  return `${count.toLocaleString("en")} ${rest >= 3 && rest <= 10 ? few : one}`;
}

export const countSales = (count: number) => countOf(count, SALE);

const named = (campaign: CampaignCosts) => `«${campaign.campaignName}»`;
const listNames = (campaigns: CampaignCosts[]) => campaigns.map(named).join(" و");

export type DiagnosisText = {
  headline: string;
  explain: string;
  confidence: string | null;
  recommendations: { title: string; why: string }[];
};

export function describe(diagnosis: Diagnosis, currency: string): DiagnosisText {
  const { channel, total, verdict, confidence } = diagnosis;
  const money = (minor: number) => formatMoney(minor, currency);
  const forms = resultForms[channel];
  const website = channel === "website";
  const spent = `صرفت ${money(total.spendMinor)} وإجاك ${countOf(total.results, forms)}`;

  const [headline, explain] = ((): [string, string] => {
    switch (verdict.kind) {
      case "no_spend":
        return ["ما في صرف بهالأسبوع", "ولا حملة صرفت، فما في شي نشخّصه."];
      case "no_results":
        return [`في صرف، بس ما في ولا ${forms.one}`, `صرفت ${money(total.spendMinor)} وما إجاك ولا ${forms.one}.`];
      case "missing_sales":
        return ["لسا ما منعرف أي حملة عم تبيع", `${spent}. ناقصنا المبيعات من ${listNames(verdict.missing)}، وال${forms.one} الرخيصة لحالها ما بتعني إنه في بيع.`];
      case "no_sales":
        return website
          ? ["في زيارات، بس البكسل ما سجّل ولا بيعة", `${spent}. يا إما ما حدا اشترى، يا إما البكسل ما عم يسجّل. افحصه قبل ما تحكم عالإعلان.`]
          : ["في رسايل، بس ما في ولا بيعة", `${spent}. قبل ما تزيد الميزانية، راجع الرد والسعر والعرض.`];
      case "cheap_result_costly_sale": {
        const { cheapest, best } = verdict;
        const itsSale = cheapest.costPerSale === null ? "بس ما طلع منها ولا بيعة" : `بس البيعة منها بتكلّف ${money(cheapest.costPerSale)}`;
        return [
          `أرخص ${forms.one} مش أرخص بيعة`,
          `حملة ${named(cheapest)} بتجيب ال${forms.one} بـ ${money(cheapest.costPerResult!)}، ${itsSale}. وحملة ${named(best)} بتجيب البيعة بـ ${money(best.costPerSale!)}.`,
        ];
      }
      case "same_winner":
        return [`أرخص ${forms.one} هي كمان أرخص بيعة`, `حملة ${named(verdict.best)} الأرخص بالتنتين: ${money(verdict.best.costPerSale!)} للبيعة.`];
      case "overall":
        return [`البيعة عم تكلّفك ${money(total.costPerSale!)}`, `${spent}، وطلع منهن ${countSales(total.sales!)}. قارن هالتكلفة بربحك من البيعة.`];
    }
  })();

  return {
    headline,
    explain,
    confidence:
      confidence === "none" ? null
      : confidence === "low" ? `العدد لسا صغير (${countSales(total.sales!)})، فاعتبرها إشارة مش حكم نهائي.`
      : "عدد المبيعات بيكفي للمقارنة، بس ضل راقب أسبوع بأسبوع.",
    recommendations: diagnosis.recommendations.map((item) => recommend(item, diagnosis, money)),
  };
}

function recommend(item: Recommendation, { channel, confidence }: Diagnosis, money: (minor: number) => string): { title: string; why: string } {
  const result = resultForms[channel].one;
  switch (item.kind) {
    case "check_tracking":
      return {
        title: "تأكد من البكسل أول",
        why: "قارن المبيعات اللي سجّلها البكسل بطلبات موقعك بنفس الأيام. إذا في فرق، تكلفة البيعة هون مش دقيقة.",
      };
    case "check_delivery":
      return {
        title: "افتح الإعلان وجرّبه بنفسك",
        why: channel === "messages" ? "اكبس عالزر وتأكد إنه بيفتح محادثة مع صفحتك." : "اكبس عالرابط من الجوال وتأكد إنه الصفحة بتفتح.",
      };
    case "record_sales":
      return {
        title: "سجّل كم بيعة طلعت من كل حملة",
        why: "ميتا بتعدّ الرسايل، بس ما بتعرف مين اشترى بالمحادثة. بلا هالعدد ما منقدر نقول أي حملة توقف وأي وحدة تكمّل.",
      };
    case "check_path":
      return channel === "messages"
        ? { title: "راجع أول رد بتبعته", why: "شوف إذا السعر والتوصيل واضحين من أول رد، ووين الزبون بيبطّل يجاوب." }
        : { title: "جرّب تطلب من موقعك من الجوال", why: "امشي لآخر خطوة بالدفع، وشوف سعر التوصيل وطرق الدفع." };
    case "stop":
      return {
        title: `وقّف حملة ${named(item.campaign)}`,
        why: `صرفت ${money(item.campaign.spendMinor)} وطلع منها ${countSales(item.campaign.sales!)}. البيعة من حملة ${named(item.best)} بتكلّف ${money(item.best.costPerSale!)}.`,
      };
    case "scale":
      return {
        title: `زيد ميزانية ${named(item.best)} شوي شوي`,
        why: `البيعة منها بتكلّف ${money(item.best.costPerSale!)}. راقبها بعد الزيادة، لأن التكلفة ممكن تطلع.`,
      };
    case "watch":
      return {
        title: `راقب حملة ${named(item.campaign)}، ولا توقفها لسا`,
        why: `صرفت ${money(item.campaign.spendMinor)} وطلع منها ${countSales(item.campaign.sales!)}، والبيعة من حملة ${named(item.best)} بتكلّف ${money(item.best.costPerSale!)}. ${confidence === "low" ? "العدد لسا صغير لنحكم عليها." : "لسا ما في أرقام كافية لنحكم عليها."}`,
      };
    case "keep":
      return { title: "كمّل متل ما إنت", why: `ما في حملة أضعف من غيرها بفرق كبير. لا تحكم من تكلفة ال${result} لحالها.` };
  }
}
