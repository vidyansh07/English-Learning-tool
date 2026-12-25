import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fakeSpeech, freshState, playRound, sampleState, saved, seed, watchErrors } from "./helpers";

const QUIET = { noMic: true, noAudio: true };

test("a new visitor is welcomed and can skip straight to today", async ({ page }) => {
  const clean = watchErrors(page);
  await page.goto("/");
  await page.waitForURL(/welcome/);
  await page.getByRole("button", { name: "Let's start" }).click();
  await page.getByRole("textbox").fill("Asha");
  const on = page.getByRole("button", { name: /^Continue/ }), skip = page.getByRole("button", { name: "Skip the test" });
  for (let i = 0; i < 6; i++) { await on.or(skip).first().waitFor(); if (await skip.isVisible()) break; await on.click(); await page.waitForTimeout(150); }
  await skip.click();
  await page.getByRole("link", { name: "See my day" }).click();
  await page.waitForURL((u) => u.pathname === "/");
  await expect(page.getByRole("heading", { name: /Asha/ })).toBeVisible();
  expect((await saved(page)).profile.value).toMatchObject({ onboarded: true, name: "Asha" });
  clean();
});

test("a daily round can be played to the end and is saved once @laptop", async ({ page }) => {
  const clean = watchErrors(page);
  await seed(page, freshState(), { ...QUIET, dailyMinutes: 5 });
  await page.goto("/play/daily");
  await playRound(page);
  const s = await saved(page), day = Object.values(Object.values(s.days)[0] as object)[0] as { items: number; right: number };
  expect(day.items).toBe(10);
  expect(s.attempts).toHaveLength(10);
  expect(Object.keys(s.cards).length).toBeGreaterThan(5);
  await page.goto("/");
  await expect(page.getByRole("link", { name: /1 day streak/i })).toBeVisible();
  clean();
});

test("the weak point leads to a fix round on that point", async ({ page }) => {
  await seed(page, sampleState(), QUIET);
  await page.goto("/progress");
  await page.getByRole("link", { name: /^Fix/ }).first().click();
  await page.waitForURL(/\/play\/fix\?tag=/);
  await page.getByRole("button", { name: /^Got it/ }).click();
  await playRound(page);
  expect((await saved(page)).attempts.at(-1).game).toBe("fix");
});

test("speaking: words are ticked live and the scorecard is saved once", async ({ page }) => {
  const clean = watchErrors(page);
  await fakeSpeech(page, ["so um first we built an assistant for a clinic because calls were missed at night and as a result they got twelve more bookings a week and the next step is a small pilot"]);
  await seed(page, freshState());
  await page.goto("/play/tick-talk");
  await page.getByRole("button", { name: "Show me the topic" }).click();
  await page.getByRole("button", { name: /^Start the/ }).click();
  await expect(page.getByText(/a small pilot/)).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: /stop and check/i }).click();
  await expect(page.getByRole("heading", { name: "What you said" })).toBeVisible();
  const s = await saved(page);
  expect(s.talks).toHaveLength(1);
  expect(s.talks[0].fillersPerMin).toBeGreaterThan(0);
  clean();
});

test("my own facts appear in the scripts", async ({ page }) => {
  await seed(page);
  await page.goto("/blueprints/b-intro-ten-seconds");
  await expect(page.locator("main")).toContainText("Asha");
  await expect(page.locator("main")).toContainText("small clinics");
});

test("library search finds English and Hindi @laptop", async ({ page }) => {
  await seed(page);
  await page.goto("/library");
  const box = page.getByRole("combobox").or(page.getByRole("searchbox")).first();
  await box.fill("reliable");
  await expect(page.locator("main").getByRole("link", { name: /reliable/i }).or(page.getByRole("option", { name: /reliable/i })).first()).toBeVisible();
  await box.fill("भरोसेमंद");
  await expect(page.locator("main").getByRole("link", { name: /reliable/i }).or(page.getByRole("option", { name: /reliable/i })).first()).toBeVisible();
});

test("without AI, live role-play explains itself and offers the free version", async ({ page }) => {
  await seed(page);
  await page.goto("/play/role-play");
  await expect(page.getByRole("link", { name: /client chat|scripted|free/i }).first()).toBeVisible();
});

test("a backup can be saved and restored on an empty device", async ({ page, browser }) => {
  await seed(page);
  await page.goto("/settings#data");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /save|download|export/i }).filter({ hasText: /backup|copy/i }).first().click()]);
  const path = await file.path(), body = JSON.parse(await readFile(path, "utf8"));
  expect(body.attempts?.length ?? body.state?.attempts?.length).toBeGreaterThan(100);
  const other = await (await browser.newContext()).newPage();
  await seed(other, freshState());
  await other.goto("/settings#data");
  await other.locator('input[type="file"]').setInputFiles(path);
  await expect.poll(async () => { const yes = other.getByRole("button", { name: /^(add|join|restore|import|yes)/i }); if (await yes.first().isVisible().catch(() => false)) await yes.first().click(); return (await saved(other)).attempts.length; }).toBeGreaterThan(100);
  await other.context().close();
});

test("after one visit to Today, screens never opened before work offline", async ({ page, context }) => {
  const clean = watchErrors(page);
  await seed(page, freshState(), { ...QUIET, dailyMinutes: 5 });
  await page.goto("/");
  // The app starts saving itself a few seconds after loading.
  await page.evaluate(() => new Promise<void>((done) => navigator.serviceWorker.addEventListener("message", (e) => { if (e.data?.type === "warmed") done(); })));
  await context.setOffline(true);
  await page.goto("/play/daily");
  await playRound(page);
  for (const [path, title] of [["/library", "Library"], ["/play/word-rain", "Word Rain"], ["/lesson/hello-1", "First lines"], ["/accent", "Accent lab"]] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: title }).first()).toBeVisible();
  }
  await page.goto("/");
  await expect(page.getByText(/you are offline/i)).toBeVisible();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Path" }).click();
  await expect(page.getByRole("heading", { name: "Your path" })).toBeVisible();
  await page.goto("/words/w-reliable");
  await expect(page.getByText("This page is not saved on your device yet")).toBeVisible();
  clean();
});

test("AI routes are closed without a passcode in production", async ({ request }) => {
  const status = await (await request.get("/api/ai/status")).json();
  expect(status.access).toBe(false);
  expect((await request.post("/api/ai/coach", { data: { text: "hello there", task: "t" } })).status()).toBeGreaterThanOrEqual(401);
});
