import Link from "next/link";
import { site } from "@/config/site";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="center-page stack">
      <Link className="brand" href="/">
        {site.name}
      </Link>
      {children}
    </main>
  );
}
