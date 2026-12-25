import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  resolve: { alias: { "@": at("./src"), "server-only": at("./tests/fixtures/empty.ts") } },
  test: { include: ["tests/{engine,content,store,api}/**/*.test.ts"] },
});
