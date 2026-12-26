import { ObjectId } from "mongodb";
import { expect, test } from "vitest";
import { businessSchema } from "@/lib/business/schema";
import { createBusiness, findOwnedBusiness, updateBusiness } from "@/lib/business/store";
import { setupTestDb } from "./db";

const db = setupTestDb();

test("ما حدا بيقرأ أو بيعدّل بزنس غيره", async () => {
  const owner = new ObjectId();
  const stranger = new ObjectId();
  const id = await createBusiness(db(), owner, { name: "متجري", channels: ["messages"] });

  expect(await findOwnedBusiness(db(), stranger)).toBeNull();
  expect(await updateBusiness(db(), stranger, id, { name: "مسروق", channels: ["website"] })).toBe(false);
  expect(await findOwnedBusiness(db(), owner)).toMatchObject({ name: "متجري", channels: ["messages"] });

  expect(await updateBusiness(db(), owner, id, { name: "متجري", channels: ["messages", "website"] })).toBe(true);
  expect(await findOwnedBusiness(db(), owner)).toMatchObject({ channels: ["messages", "website"] });
});

test("لازم اسم وطريقة بيع وحدة عالأقل، ومن الخيارات المعروفة", () => {
  expect(businessSchema.safeParse({ name: "  ", channels: ["messages"] }).success).toBe(false);
  expect(businessSchema.safeParse({ name: "متجر", channels: [] }).success).toBe(false);
  expect(businessSchema.safeParse({ name: "متجر", channels: ["tiktok"] }).success).toBe(false);
  expect(businessSchema.parse({ name: " متجر ", channels: ["website", "messages", "website"] })).toEqual({
    name: "متجر",
    channels: ["messages", "website"],
  });
});
