import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { login } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <>
      <h1>أهلا فيك</h1>
      <AuthForm action={login} submitLabel="ادخل" passwordAutoComplete="current-password" />
      <p>
        ما عندك حساب؟ <Link href="/signup">اعمل واحد</Link>
      </p>
    </>
  );
}
