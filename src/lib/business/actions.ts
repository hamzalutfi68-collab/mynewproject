"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { businessSchema } from "./schema";
import { createBusiness, findOwnedBusiness, updateBusiness } from "./store";

export type BusinessState = { error?: string; name?: string; channels?: string[] };

export async function saveBusiness(_previous: BusinessState, form: FormData): Promise<BusinessState> {
  const user = await requireUser();

  const name = String(form.get("name") ?? "");
  const channels = form.getAll("channels").map(String);
  const parsed = businessSchema.safeParse({ name, channels });
  if (!parsed.success) return { error: parsed.error.issues[0].message, name, channels };

  // المرحلة الأولى: بزنس واحد لكل حساب.
  const db = await getDb();
  const existing = await findOwnedBusiness(db, user.id);
  if (existing) await updateBusiness(db, user.id, existing._id, parsed.data);
  else await createBusiness(db, user.id, parsed.data);

  redirect("/dashboard");
}
