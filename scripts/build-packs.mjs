// Joins src/content/data/<pack>/*.json into src/content/generated/<pack>.json and writes counts for the UI.
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PACKS } from "../src/content/schema.ts";

const here = dirname(fileURLToPath(import.meta.url));
const data = join(here, "../src/content/data"), out = join(here, "../src/content/generated");
mkdirSync(out, { recursive: true });
const counts = {};
for (const pack of Object.keys(PACKS)) {
  const dir = join(data, pack);
  const items = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort().flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8"))) : [];
  counts[pack] = items.length;
  const body = JSON.stringify(items);
  const file = join(out, `${pack}.json`);
  if (!existsSync(file) || readFileSync(file, "utf8") !== body) writeFileSync(file, body);
}
writeFileSync(join(out, "counts.json"), JSON.stringify(counts));
console.log("packs:", Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", "));
