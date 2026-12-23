import Link from "next/link";

export default function NotFound() {
  return (
    <main className="center-page stack">
      <h1>هالصفحة مش موجودة</h1>
      <Link className="button" href="/">
        ارجع للبداية
      </Link>
    </main>
  );
}
