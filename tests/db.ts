import { randomUUID } from "node:crypto";
import { MongoClient, type Db } from "mongodb";
import { afterAll, beforeAll, inject } from "vitest";
import { ensureIndexes } from "@/lib/db/collections";

/** قاعدة فاضية ومستقلة لكل ملف اختبار. */
export function setupTestDb(): () => Db {
  const client = new MongoClient(inject("mongoUri"));
  const db = client.db(`test-${randomUUID()}`);
  beforeAll(() => ensureIndexes(db));
  afterAll(() => client.close());
  return () => db;
}
