import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ObjectId } from "mongodb";
import { getDb } from "@/lib/db/client";
import { createSession, deleteSession, findSessionUser } from "./session-store";

const COOKIE = "session";

export async function startSession(userId: ObjectId): Promise<void> {
  const { token, expiresAt } = await createSession(await getDb(), userId);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await deleteSession(await getDb(), token);
  store.delete(COOKIE);
}

export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? findSessionUser(await getDb(), token) : null;
});

/** لازم تنادى بكل صفحة وكل Server Action بدها مستخدم. الـ layout لحاله ما بيكفي للحماية. */
export async function requireUser() {
  return (await getCurrentUser()) ?? redirect("/login");
}
