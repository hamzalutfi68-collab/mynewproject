"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { demoSource } from "@/lib/meta/demo";
import { syncMetrics } from "./store";

export async function loadDemoMetrics(): Promise<void> {
  const user = await requireUser();
  if (!(await syncMetrics(await getDb(), user.id, demoSource))) redirect("/where-you-sell");
  revalidatePath("/channels/[channel]", "page");
  revalidatePath("/channels/[channel]/diagnosis", "page");
}
