import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";
// Runs against the production build: npm run build && npm run test:e2e
const port = Number(process.env.PORT ?? 3200);
const local = "/opt/pw-browsers/chromium"; // pre-installed browser in cloud sessions
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "*.spec.ts",
  fullyParallel: true,
  workers: 4,
  timeout: 45_000,
  reporter: "list",
  use: { baseURL: `http://localhost:${port}`, trace: "off", actionTimeout: 8000, launchOptions: existsSync(local) ? { executablePath: local } : {} },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }, { name: "laptop", use: { viewport: { width: 1280, height: 800 } }, grep: /@laptop/ }],
  webServer: { command: `npm run start -- -p ${port}`, port, reuseExistingServer: true },
});
