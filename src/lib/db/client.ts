import "server-only";
import { MongoClient, type Db } from "mongodb";
import { ensureIndexes } from "./collections";

// next dev بيعيد تحميل الملفات مع كل تعديل، فمنحفظ الاتصال على globalThis لنضل على اتصال واحد.
const globalForDb = globalThis as typeof globalThis & { dbPromise?: Promise<Db> };

async function connect(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI ناقص. انسخ .env.example باسم .env.local وعبّيه.");
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const db = client.db();
    await ensureIndexes(db);
    return db;
  } catch (cause) {
    await client.close();
    throw new Error("ما قدرنا نوصل لـ MongoDB. إذا عم تشتغل على جهازك، شغّل npm run db بتيرمنال تاني.", { cause });
  }
}

export function getDb(): Promise<Db> {
  globalForDb.dbPromise ??= connect().catch((error) => {
    // ما منحفظ الفشل، لحتى المحاولة الجاية تجرّب من جديد.
    globalForDb.dbPromise = undefined;
    throw error;
  });
  return globalForDb.dbPromise;
}
