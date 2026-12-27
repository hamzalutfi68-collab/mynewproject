import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { channelInfo } from "@/lib/business/schema";
import { findOwnedBusiness } from "@/lib/business/store";
import { getDb } from "@/lib/db/client";

export const metadata: Metadata = { title: "الرئيسية" };

export default async function DashboardPage() {
  const user = await requireUser();
  const business = await findOwnedBusiness(await getDb(), user.id);
  if (!business) redirect("/where-you-sell");

  return (
    <div className="stack">
      <h1>{business.name}</h1>
      {business.channels.map((channel) => (
        <section key={channel} className="card stack">
          <h2>{channelInfo[channel].title}</h2>
          <p>{channelInfo[channel].detail}</p>
          <Link className="button" href={`/channels/${channel}/diagnosis`}>
            شوف التشخيص
          </Link>
          <Link className="button secondary" href={`/channels/${channel}`}>
            شوف أرقام الحملات
          </Link>
        </section>
      ))}
      <p>ما في أي حساب إعلاني مربوط لسا.</p>
      <div>
        <Link className="button secondary" href="/where-you-sell">
          غيّر وين بتبيع
        </Link>
      </div>
    </div>
  );
}
