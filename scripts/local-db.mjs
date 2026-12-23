// قاعدة MongoDB محلية للتطوير بس. أول تشغيل بينزّل MongoDB، والبيانات بتضل بمجلد .data على جهازك.
import { mkdir } from "node:fs/promises";
import { MongoMemoryServer } from "mongodb-memory-server-core";

const dbPath = ".data/mongo";
await mkdir(dbPath, { recursive: true });

console.log("عم شغّل MongoDB. أول مرة ممكن تاخد كم دقيقة...");
const server = await MongoMemoryServer.create({
  binary: { version: "8.0.4" },
  instance: { ip: "127.0.0.1", port: 27017, portGeneration: false, dbPath, storageEngine: "wiredTiger" },
});
console.log(`MongoDB شغّال: ${server.getUri()}\nخلّي هالتيرمنال مفتوح. للإيقاف: Ctrl+C`);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, async () => {
    await server.stop({ doCleanup: false });
    process.exit(0);
  });
}
