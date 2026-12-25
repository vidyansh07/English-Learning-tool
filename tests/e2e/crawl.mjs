// Opens every page of the built app on a phone and reports console errors, sideways scroll and broken links.
// Usage: PORT=3100 node tests/e2e/crawl.mjs [width] [shard/of]
import { chromium } from "@playwright/test";
import { readdirSync } from "node:fs";
import { sampleState } from "../fixtures/seed.mjs";
const root = new URL(`../../${process.env.NEXT_DIST_DIR || ".next"}/server/app`, import.meta.url).pathname, base = `http://localhost:${process.env.PORT ?? 3100}`;
const [width = "390", shard = "1/1"] = process.argv.slice(2), [k, of] = shard.split("/").map(Number);
const routes = readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith(".html") && !f.startsWith("_")).map((f) => `/${f.replace(/\.html$/, "").replace(/^index$/, "")}`).sort();
const only = process.env.ONLY, mine = routes.filter((r) => !only || r.startsWith(only)).filter((_, i) => i % of === k - 1), known = new Set(routes), bad = [];
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: Number(width), height: 800 }, serviceWorkers: "block" });
await ctx.addInitScript((s) => { if (!localStorage.getItem("kooka-v1")) localStorage.setItem("kooka-v1", s); }, JSON.stringify(sampleState()));
const queue = [...mine];
await Promise.all(Array.from({ length: 3 }, async () => {
  const page = await ctx.newPage(); let errs = [];
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); }); page.on("pageerror", (e) => errs.push(String(e)));
  for (let r; (r = queue.shift()); ) {
    errs = [];
    try {
      const res = await page.goto(base + r, { waitUntil: "load", timeout: 20000 });
      await page.waitForSelector("h1", { timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(150);
      const info = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, h1: [...document.querySelectorAll("h1")].filter((h) => h.getClientRects().length).length, title: document.title, links: [...document.querySelectorAll("a[href^='/']")].map((a) => a.getAttribute("href").split(/[?#]/)[0]), text: /undefined|NaN|\[object|\{[a-z]+\}/.exec(document.querySelector("main")?.innerText ?? "")?.[0] }));
      if (res.status() !== 200 && r !== "/_not-found") bad.push(`${r}: status ${res.status()}`);
      if (info.over > 0) bad.push(`${r}: ${info.over}px sideways`);
      if (info.text) bad.push(`${r}: shows "${info.text}"`);
      if (info.h1 !== 1) bad.push(`${r}: ${info.h1} h1`);
      for (const l of new Set(info.links)) if (!known.has(l) && !known.has(decodeURIComponent(l))) bad.push(`${r}: link to missing ${l}`);
      for (const e of errs) bad.push(`${r}: ${e.slice(0, 200)}`);
    } catch (e) { bad.push(`${r}: ${String(e).slice(0, 160)}`); }
  }
}));
await b.close();
console.log(`${mine.length} of ${routes.length} pages at ${width}px, ${bad.length} problems`); console.log([...new Set(bad)].slice(0, 40).join("\n"));
process.exit(bad.length ? 1 : 0);
