// Look at a screen: node scripts/shot.mjs <path> <out.png> [--desktop] [--dark] [--fresh|--new] [--full] [--do "js to run in page"] [--wait ms]
// Seeds a two-week learner by default; --fresh = onboarded with no history; --new = first visit. Needs a server on PORT (default 3000).
import { chromium } from "@playwright/test";
import { sampleState, freshState } from "../tests/fixtures/seed.mjs";
const [path, out, ...f] = process.argv.slice(2), has = (x) => f.includes(x), val = (x, d) => (has(x) ? f[f.indexOf(x) + 1] : d);
const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
const page = await b.newPage({ viewport: has("--desktop") ? { width: 1280, height: 860 } : { width: 390, height: 844 }, deviceScaleFactor: Number(process.env.DPR ?? 1), colorScheme: has("--dark") ? "dark" : "light" });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));
if (!has("--new")) {
  const s = has("--fresh") ? freshState() : sampleState();
  if (has("--dark")) s.settings.value.theme = "dark";
  await page.addInitScript(([v, t]) => { if (!localStorage.getItem("kooka-v1")) { localStorage.setItem("kooka-v1", v); localStorage.setItem("kooka-theme", t); } }, [JSON.stringify(s), has("--dark") ? "dark" : "light"]);
}
await page.goto(`http://localhost:${process.env.PORT ?? 3000}${path}`, { waitUntil: "load", timeout: 60000 });
await page.waitForTimeout(Number(val("--wait", 1200)));
if (has("--do")) { await page.evaluate(val("--do")); await page.waitForTimeout(700); }
await page.screenshot({ path: out, fullPage: has("--full") });
const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
console.log(JSON.stringify({ path, sidewaysScroll: over, errors: errors.slice(0, 5) }));
await b.close();
