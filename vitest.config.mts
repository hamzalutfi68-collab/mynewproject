import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // server-only بيرمي خطأ برّا Next.js، فمنبدّله بملف فاضي بالاختبارات.
      "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
    },
  },
  test: { globalSetup: "./tests/global-setup.ts", testTimeout: 20_000 },
});
