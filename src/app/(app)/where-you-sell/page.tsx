import type { Metadata } from "next";
import { BusinessForm } from "@/components/business-form";
import { requireUser } from "@/lib/auth/session";
import { findOwnedBusiness } from "@/lib/business/store";
import { getDb } from "@/lib/db/client";

export const metadata: Metadata = { title: "وين بتبيع؟" };

export default async function WhereYouSellPage() {
  const user = await requireUser();
  const business = await findOwnedBusiness(await getDb(), user.id);

  return (
    <div className="stack">
      <h1>وين بتبيع؟</h1>
      <p>جوابك بيحدد من وين منجيب المبيعات وشو منفحص.</p>
      <BusinessForm initial={{ name: business?.name, channels: business?.channels }} />
    </div>
  );
}
