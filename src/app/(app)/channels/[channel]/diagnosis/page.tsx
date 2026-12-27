import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CostBars } from "@/components/cost-bars";
import { DemoMetricsForm } from "@/components/demo-metrics-form";
import { requireUser } from "@/lib/auth/session";
import { channelInfo } from "@/lib/business/schema";
import { findOwnedBusiness } from "@/lib/business/store";
import { formatDay } from "@/lib/dates";
import { getDb } from "@/lib/db/client";
import { campaignInputs, diagnose } from "@/lib/diagnosis/engine";
import { describe, resultForms } from "@/lib/diagnosis/text";
import { findLatestWeek } from "@/lib/metrics/store";
import { summarize } from "@/lib/metrics/summary";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "التشخيص" };

export default async function DiagnosisPage({ params }: PageProps<"/channels/[channel]/diagnosis">) {
  const user = await requireUser();
  const { channel: requested } = await params;
  const db = await getDb();
  const business = await findOwnedBusiness(db, user.id);
  if (!business) redirect("/where-you-sell");
  const channel = business.channels.find((picked) => picked === requested);
  if (!channel) notFound();

  const latest = await findLatestWeek(db, user.id, business._id, channel);
  const back = <Link href="/dashboard">ارجع للرئيسية</Link>;

  if (!latest) {
    return (
      <div className="stack">
        {back}
        <h1>التشخيص</h1>
        <p>ما في حساب إعلاني مربوط، فما في شي نشخّصه لسا. فيك تجرّب بأرقام تجريبية، مش من أي حساب حقيقي.</p>
        <DemoMetricsForm label="جرّب بأرقام تجريبية" />
      </div>
    );
  }

  const { currency, week } = latest;
  const diagnosis = diagnose(channel, campaignInputs(channel, summarize(latest.metrics).campaigns));
  const text = describe(diagnosis, currency);
  const { total, campaigns } = diagnosis;
  const forms = resultForms[channel];
  const salesUnknown = total.sales === null;
  const unknown = channel === "messages" ? "ما دخّلتها لسا" : "مش معروفة";

  const stats = [
    { label: "الصرف", value: formatMoney(total.spendMinor, currency) },
    { label: `ال${forms.few}`, value: total.results.toLocaleString("en") },
    { label: channel === "website" ? "المبيعات حسب البكسل" : "المبيعات", value: total.sales?.toLocaleString("en") ?? unknown },
    {
      label: "تكلفة البيعة",
      value: total.costPerSale !== null ? formatMoney(total.costPerSale, currency) : salesUnknown ? "مش معروفة" : "ولا بيعة",
    },
  ];

  return (
    <div className="stack">
      {back}
      {latest.source === "demo" && (
        <p className="demo-note">
          <strong>أرقام تجريبية.</strong> الحملات والأرقام هون مخترعة، والتشخيص مبني عليها، مش على حسابك الإعلاني.
        </p>
      )}
      <p className="hint">
        {channelInfo[channel].title}، من {formatDay(week.from)} لـ {formatDay(week.to)}
      </p>
      <h1>{text.headline}</h1>
      <p>{text.explain}</p>
      {text.confidence && (
        <p>
          <strong>{text.confidence}</strong>
        </p>
      )}

      {campaigns.length > 0 && (
        <>
          <section className="card dark">
            <dl className="stats">
              {stats.map(({ label, value }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="chart-pair">
            <CostBars
              title={`تكلفة ال${forms.one}`}
              currency={currency}
              rows={campaigns.map((c) => ({ id: c.campaignId, name: c.campaignName, cost: c.costPerResult, none: `ولا ${forms.one}` }))}
            />
            <CostBars
              title="تكلفة البيعة"
              currency={currency}
              rows={campaigns.map((c) => ({
                id: c.campaignId,
                name: c.campaignName,
                cost: c.costPerSale,
                none: c.sales === null ? "مش معروفة" : "ولا بيعة",
              }))}
            />
          </div>

          <h2>شو لازم تعمل</h2>
          <p>هي اقتراحات بالترتيب. المنصة ما بتغيّر شي بإعلاناتك.</p>
          <ol className="advice">
            {text.recommendations.map(({ title, why }, index) => (
              <li key={index} className="card">
                <h3>{title}</h3>
                <p>{why}</p>
              </li>
            ))}
          </ol>
        </>
      )}
      <div>
        <Link className="button secondary" href={`/channels/${channel}`}>
          شوف أرقام الحملات
        </Link>
      </div>
    </div>
  );
}
