import Link from "next/link";
import { site } from "@/config/site";
import { logout } from "@/lib/auth/actions";

// الحماية مش هون: كل صفحة بتنادي requireUser بنفسها.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="app-header">
        <Link className="brand" href="/dashboard">
          {site.name}
        </Link>
        <form action={logout}>
          <button className="button secondary">اطلع</button>
        </form>
      </header>
      <main className="app-main">{children}</main>
    </>
  );
}
