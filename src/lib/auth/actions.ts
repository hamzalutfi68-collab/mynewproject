"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db/client";
import { authenticate, registerAccount } from "./accounts";
import { loginSchema, signupSchema } from "./schema";
import { endSession, startSession } from "./session";

export type AuthState = { error?: string; email?: string };

const TOO_MANY = "محاولات كتير. استنى ربع ساعة وجرّب مرة تانية.";

async function clientIp(): Promise<string> {
  // موثوق بس ورا استضافة بتكتب هالهيدر بنفسها، متل Vercel.
  return (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

export async function signup(_previous: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "");
  const parsed = signupSchema.safeParse({ email, password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };

  const result = await registerAccount(await getDb(), parsed.data, await clientIp());
  if (!result.ok) {
    return { error: result.reason === "email-taken" ? "في حساب بهالإيميل. جرّب تسجّل دخول." : TOO_MANY, email };
  }

  await startSession(result.userId);
  redirect("/where-you-sell");
}

export async function login(_previous: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "");
  const parsed = loginSchema.safeParse({ email, password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };

  const result = await authenticate(await getDb(), parsed.data, await clientIp());
  if (!result.ok) {
    return { error: result.reason === "invalid" ? "الإيميل أو كلمة السر غلط." : TOO_MANY, email };
  }

  await startSession(result.userId);
  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/login");
}
