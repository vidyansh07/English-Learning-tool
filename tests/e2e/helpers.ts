import { expect, type Page } from "@playwright/test";
import { freshState, sampleState } from "../fixtures/seed.mjs";
export { freshState, sampleState };

type Any = Record<string, any>;
export async function seed(page: Page, state: Any = sampleState(), settings: Any = {}) {
  Object.assign(state.settings.value, settings);
  await page.addInitScript((s) => { if (!localStorage.getItem("kooka-v1")) localStorage.setItem("kooka-v1", s); }, JSON.stringify(state));
}
export const saved = (page: Page) => page.evaluate(() => { window.dispatchEvent(new Event("pagehide")); return JSON.parse(localStorage.getItem("kooka-v1")!); }) as Promise<Any>;
/** Collect console errors; call the returned function at the end. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_INTERNET_DISCONNECTED|Failed to fetch RSC payload/.test(m.text())) errors.push(m.text()); });
  return () => expect(errors).toEqual([]);
}
/** A browser recogniser that "hears" the given lines, one per start. */
export async function fakeSpeech(page: Page, lines: string[]) {
  await page.addInitScript((said: string[]) => {
    let n = 0;
    class Rec { onresult: any; onend: any; onerror: any; continuous = false; interimResults = true; lang = ""; t: any[] = []; live = false;
      start() { if (this.live) throw new Error("already started"); this.live = true; const words = (said[n++ % said.length] ?? "").split(" "); words.forEach((_, i) => this.t.push(setTimeout(() => this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: words.slice(0, i + 1).join(" "), confidence: 0.9 }], { isFinal: i === words.length - 1 })] }), 60 * (i + 1)))); }
      stop() { this.t.forEach(clearTimeout); if (!this.live) return; this.live = false; setTimeout(() => this.onend?.(), 20); }
      abort() { this.stop(); } }
    (window as any).webkitSpeechRecognition = Rec; (window as any).SpeechRecognition = Rec;
    Object.defineProperty(navigator, "mediaDevices", { value: undefined, configurable: true });
  }, lines);
}

/** Answer whatever is on screen, right or wrong, then go on. Returns the kind of exercise. */
export async function answerOne(page: Page): Promise<string> {
  const view = page.locator("[data-kind]").first();
  await view.waitFor();
  const kind = (await view.getAttribute("data-kind"))!;
  const next = page.locator("[data-next]"), check = view.getByRole("button", { name: "Check" });
  switch (kind) {
    case "type": case "dictation": await view.getByRole("textbox").fill("reliable"); await check.click(); break;
    case "multi": await view.locator("button[aria-pressed]").first().click(); await check.click(); break;
    case "stress": await view.locator("button:not([disabled])").first().click(); break;
    case "fix": await view.getByRole("group", { name: "Sentence with one mistake" }).getByRole("button").first().click(); break;
    case "order": case "ladder": {
      const bank = view.locator("button:not([disabled]):not([aria-hidden]):not([aria-label])").filter({ hasNotText: /^Check$/ });
      for (let i = 0; i < 14 && !(await check.isEnabled()); i++) await bank.first().click();
      await check.click(); break;
    }
    case "match": {
      // Try every left word with every right word until all are paired.
      const keys = view.locator("button"), total = await keys.count();
      for (let l = 0; l < total; l += 2) for (let r = 1; r < total && (await keys.nth(l).isEnabled()); r += 2) { if (!(await keys.nth(r).isEnabled())) continue; await keys.nth(l).click(); if (await keys.nth(r).isEnabled()) await keys.nth(r).click(); }
      break;
    }
    case "passage": {
      for (let i = 0; i < 14 && !(await check.isEnabled()); i++) await view.getByRole("button", { name: "the", exact: true }).click();
      await check.click(); break;
    }
    default: await view.getByRole("group", { name: "Answers" }).getByRole("button").first().click();
  }
  await next.waitFor();
  await page.waitForTimeout(320); // Next ignores a double tap
  await next.click();
  return kind;
}
/** Play until the summary. Takes the "Second chance" once, then goes to the result. */
export async function playRound(page: Page, max = 60) {
  const question = page.locator("[data-kind]").first(), again = page.getByRole("button", { name: /^Try (it|them) again$/ }), result = page.getByRole("button", { name: "See my result" });
  const done = page.getByRole("link", { name: "Done", exact: true }).or(page.getByRole("button", { name: /^(Done|Play again|Continue)$/ })).first();
  let second = false;
  for (let i = 0; i < max; i++) {
    await question.or(result).or(done).first().waitFor();
    if (await result.isVisible()) { await (second ? result : again).click(); second = true; continue; }
    if (await done.isVisible()) return i;
    await answerOne(page);
  }
  throw new Error("the round never ended");
}
