import "server-only";
import { MongoServerError, ObjectId, type Db } from "mongodb";
import { users } from "@/lib/db/collections";
import { hashPassword, verifyPassword } from "./password";
import { consume, reset, type RateLimit } from "./rate-limit";
import type { Credentials } from "./schema";

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const loginByEmail = (email: string): RateLimit => ({ key: `login:email:${email}`, max: 10, windowMs: FIFTEEN_MINUTES });
const loginByIp = (ip: string): RateLimit => ({ key: `login:ip:${ip}`, max: 50, windowMs: FIFTEEN_MINUTES });
const signupByIp = (ip: string): RateLimit => ({ key: `signup:ip:${ip}`, max: 20, windowMs: FIFTEEN_MINUTES });

type Result<E extends string> = { ok: true; userId: ObjectId } | { ok: false; reason: E | "rate-limited" };

export async function registerAccount(db: Db, { email, password }: Credentials, ip: string): Promise<Result<"email-taken">> {
  if (!(await consume(db, signupByIp(ip)))) return { ok: false, reason: "rate-limited" };

  const userId = new ObjectId();
  try {
    await users(db).insertOne({ _id: userId, email, passwordHash: await hashPassword(password), createdAt: new Date() });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return { ok: false, reason: "email-taken" };
    throw error;
  }
  return { ok: true, userId };
}

// منقارن مع بصمة وهمية إذا الإيميل مش موجود، لحتى وقت الرد ما يكشف مين عنده حساب.
let dummyHash: Promise<string> | undefined;

export async function authenticate(db: Db, { email, password }: Credentials, ip: string): Promise<Result<"invalid">> {
  const allowed = (await consume(db, loginByIp(ip))) && (await consume(db, loginByEmail(email)));
  if (!allowed) return { ok: false, reason: "rate-limited" };

  const user = await users(db).findOne({ email });
  const matches = await verifyPassword(password, user?.passwordHash ?? (await (dummyHash ??= hashPassword("dummy"))));
  if (!user || !matches) return { ok: false, reason: "invalid" };

  await reset(db, loginByEmail(email));
  return { ok: true, userId: user._id };
}
