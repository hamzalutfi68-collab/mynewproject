import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { signup } from "@/lib/auth/actions";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/schema";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "حساب جديد" };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <>
      <h1>اعمل حسابك</h1>
      <AuthForm
        action={signup}
        submitLabel="اعمل حساب"
        passwordAutoComplete="new-password"
        passwordHint={`${MIN_PASSWORD_LENGTH} أحرف أو أكتر.`}
      />
      <p>
        عندك حساب؟ <Link href="/login">سجّل دخول</Link>
      </p>
    </>
  );
}
