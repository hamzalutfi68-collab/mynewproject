import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DemoMetricsForm } from "@/components/demo-metrics-form";
import { MetricsFilterForm } from "@/components/metrics-filter";
import { requireUser } from "@/lib/auth/session";
import { channelInfo, type SalesChannel } from "@/lib/business/schema";
import { findOwnedBusiness } from "@/lib/business/store";
import { formatDay } from "@/lib/dates";
import { getDb } from "@/lib/db/client";
import { matchCampaigns, parseFilter } from "@/lib/metrics/filter";
import { findMetrics, findStoredDays } from "@/lib/metrics/store";
import { costPer, summarize, type Totals } from "@/lib/metrics/summary";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "أرقام الحملات" };

type Stat = { label: string; value: string };

function statsFor(channel: SalesChannel, totals: Totals, currency: string): Stat[] {
  const count = (value: number) => value.toLocaleString("en");
  const cost = (results: number, none: string) => {
    const value = costPer(totals.spendMinor, results);
    return value === null ? none : formatMoney(value, currency);
  };
  const spend = { label: "الصرف", value: formatMoney(totals.spendMinor, currency) };

  if (channel === "messages") {
    return [
      spend,
      { label: "الرسايل", value: count(totals.messages) },
      { label: "تكلفة الرسالة", value: cost(totals.messages, "ولا رسالة") },
      // ميتا ما بتعرف مبيعات المحادثات. هاد غير «صفر مبيعات».
      { label: "المبيعات", value: "ما دخّلتها لسا" },
    ];
  }
  return [
    spend,
    { label: "الزيارات", value: count(totals.visits) },
    { label: "تكلفة الزيارة", value: cost(totals.visits, "ولا زيارة") },
    { label: "الشراء حسب البكسل", value: count(totals.purchases) },
    { label: "تكلفة الشراء", value: cost(totals.purchases, "ولا شراء") },
  ];
}

function Stats({ items }: { items: Stat[] }) {
  return (
    <dl className="stats">
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function ChannelPage({ params, searchParams }: PageProps<"/channels/[channel]">) {
  const user = await requireUser();
  const { channel: requested } = await params;
  const db = await getDb();
  const business = await findOwnedBusiness(db, user.id);
  if (!business) redirect("/where-you-sell");
  const channel = business.channels.find((picked) => picked === requested);
  if (!channel) notFound();

  const stored = await findStoredDays(db, user.id, business._id, channel);
  const back = <Link href="/dashboard">ارجع للرئيسية</Link>;

  if (!stored) {
    return (
      <div className="stack">
        {back}
        <h1>{channelInfo[channel].title}</h1>
        <p>ما في حساب إعلاني مربوط، فما في أرقام لسا. فيك تشوف شكل الشاشة بأرقام تجريبية، مش من أي حساب حقيقي.</p>
        <DemoMetricsForm label="جرّب بأرقام تجريبية" />
      </div>
    );
  }

  const { days, source, currency } = stored;
  const path = `/channels/${channel}`;
  const filter = parseFilter(await searchParams, days);
  const { range, query } = filter;
  const metrics = await findMetrics(db, user.id, business._id, { channel, source, range });
  const { total, campaigns } = summarize(matchCampaigns(metrics, query));
  return (
    <div className="stack">
      {back}
      <h1>{channelInfo[channel].title}</h1>
      {source === "demo" && (
        <p className="demo-note">
          <strong>أرقام تجريبية.</strong> الحملات والأرقام هون مخترعة، ومش من حسابك الإعلاني.
        </p>
      )}
      <MetricsFilterForm path={path} filter={filter} stored={days} />
      <p>
        {range.from === range.to ? `يوم ${formatDay(range.from)}` : `من ${formatDay(range.from)} لـ ${formatDay(range.to)}`}
        {query && <>، والبحث عن «<bdi>{query}</bdi>»</>}
      </p>
      {campaigns.length === 0 ? (
        <p>
          {metrics.length === 0 ? "ما عنا أرقام بهالفترة. " : "ما لقينا حملة بهالرقم أو الاسم بهالفترة. "}
          <Link href={path}>ارجع لآخر أسبوع</Link>
        </p>
      ) : (
        <>
          <section className="card dark">
            <Stats items={statsFor(channel, total, currency)} />
          </section>
          <h2>كل حملة لحالها</h2>
          {campaigns.map((campaign) => (
            <section key={campaign.campaignId} className="card stack">
              <div>
                <h3>{campaign.campaignName}</h3>
                <p className="hint">
                  رقم الحملة: <bdi className="campaign-id">{campaign.campaignId}</bdi>
                </p>
              </div>
              <Stats items={statsFor(channel, campaign, currency)} />
            </section>
          ))}
        </>
      )}
      {source === "demo" && <DemoMetricsForm label="جدّد الأرقام التجريبية" secondary />}
    </div>
  );
}
