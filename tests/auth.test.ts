import { expect, test } from "vitest";
import { authenticate, registerAccount } from "@/lib/auth/accounts";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { consume } from "@/lib/auth/rate-limit";
import { signupSchema } from "@/lib/auth/schema";
import { SESSION_TTL_MS, createSession, deleteSession, findSessionUser } from "@/lib/auth/session-store";
import { sessions, users } from "@/lib/db/collections";
import { setupTestDb } from "./db";

const db = setupTestDb();
const password = "correct horse battery";

async function register(email: string) {
  const result = await registerAccount(db(), { email, password }, "ip-register");
  if (!result.ok) throw new Error(result.reason);
  return result.userId;
}

test("كلمة السر بتتخزن كبصمة، وبتتأكد صح", async () => {
  const hash = await hashPassword(password);
  expect(hash).not.toContain(password);
  expect(await verifyPassword(password, hash)).toBe(true);
  expect(await verifyPassword("wrong", hash)).toBe(false);
  expect(await verifyPassword(password, "broken")).toBe(false);
});

test("الإيميل بيتوحّد قبل التخزين", () => {
  expect(signupSchema.parse({ email: "  Shop@Example.COM ", password }).email).toBe("shop@example.com");
});

test("إيميل واحد ما بيعمل حسابين، حتى بنفس اللحظة", async () => {
  const credentials = { email: "same@example.com", password };
  const results = await Promise.all([1, 2, 3].map(() => registerAccount(db(), credentials, "ip-a")));
  expect(results.filter((result) => result.ok)).toHaveLength(1);
  expect(await users(db()).countDocuments({ email: credentials.email })).toBe(1);
});

test("الدخول بيرفض كلمة السر الغلط والإيميل المجهول بنفس الجواب", async () => {
  const email = "login@example.com";
  const userId = await register(email);
  expect(await authenticate(db(), { email, password }, "ip-b")).toEqual({ ok: true, userId });
  expect(await authenticate(db(), { email, password: "wrong" }, "ip-b")).toEqual({ ok: false, reason: "invalid" });
  expect(await authenticate(db(), { email: "nobody@example.com", password }, "ip-b")).toEqual({ ok: false, reason: "invalid" });
});

test("بعد 10 محاولات غلط الدخول بيوقف، حتى بكلمة السر الصح", async () => {
  const email = "limited@example.com";
  await register(email);
  // منعبّي العدّاد مباشرة بنفس المفتاح، لأن كل محاولة حقيقية بتاخد وقت بحساب البصمة.
  const limit = { key: `login:email:${email}`, max: 10, windowMs: 15 * 60 * 1000 };
  const attempts = await Promise.all(Array.from({ length: 11 }, () => consume(db(), limit)));
  expect(attempts.filter(Boolean)).toHaveLength(10);
  expect(await authenticate(db(), { email, password }, "ip-c")).toEqual({ ok: false, reason: "rate-limited" });
});

test("العدّاد بيرجع يفتح بالفترة الجاية", async () => {
  const limit = { key: "window", max: 1, windowMs: 1000 };
  expect(await consume(db(), limit, 5000)).toBe(true);
  expect(await consume(db(), limit, 5999)).toBe(false);
  expect(await consume(db(), limit, 6000)).toBe(true);
});

test("الجلسة بتشتغل لحد ما تنتهي أو تنحذف، والرمز ما بيتخزن متل ما هو", async () => {
  const userId = await register("session@example.com");
  const now = new Date();
  const { token } = await createSession(db(), userId, now);

  expect(await sessions(db()).findOne({ _id: token })).toBeNull();
  expect(await findSessionUser(db(), token, now)).toEqual({ id: userId, email: "session@example.com" });
  expect(await findSessionUser(db(), token, new Date(now.getTime() + SESSION_TTL_MS))).toBeNull();
  expect(await findSessionUser(db(), "made-up")).toBeNull();

  await deleteSession(db(), token);
  expect(await findSessionUser(db(), token, now)).toBeNull();
});
