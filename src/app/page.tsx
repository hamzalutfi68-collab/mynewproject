import Link from "next/link";
import { redirect } from "next/navigation";
import { site } from "@/config/site";
import { getCurrentUser } from "@/lib/auth/session";

export default async function HomePage() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <main className="center-page stack">
      <span className="brand">{site.name}</span>
      <h1>ليش عم أصرف وما في بيع؟</h1>
      <p>منقارن صرف إعلاناتك على ميتا بمبيعاتك الفعلية، ومنقلّك بالعامية وين المشكلة.</p>
      <Link className="button" href="/signup">
        اعمل حساب
      </Link>
      <Link className="button secondary" href="/login">
        عندي حساب
      </Link>
    </main>
  );
}
