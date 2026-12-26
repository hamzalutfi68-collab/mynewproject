import { z } from "zod";

export const SALES_CHANNELS = ["messages", "website"] as const;
export type SalesChannel = (typeof SALES_CHANNELS)[number];

export const channelInfo: Record<SalesChannel, { title: string; summary: string; detail: string }> = {
  messages: {
    title: "صفحة انستغرام أو فيسبوك",
    summary: "الزبون بيبعت رسالة وبتبيع بالمحادثة. ما بدك موقع ولا بكسل.",
    detail: "إنت بتدخّل عدد المبيعات، ومنقارنها بالرسايل.",
  },
  website: {
    title: "موقع إلكتروني مع بكسل",
    summary: "الزبون بيطلب من الموقع، والبكسل بيخبّر ميتا.",
    detail: "المبيعات بتوصل لحالها، ومنفحص إذا البكسل عم يعدّها صح.",
  },
};

export const businessSchema = z.object({
  name: z.string().trim().min(1, "اكتب اسم البزنس.").max(80, "الاسم طويل كتير."),
  channels: z
    .array(z.enum(SALES_CHANNELS))
    .min(1, "اختار وين بتبيع. فيك تختار التنتين.")
    .transform((picked) => SALES_CHANNELS.filter((channel) => picked.includes(channel))),
});

export type BusinessInput = z.infer<typeof businessSchema>;
