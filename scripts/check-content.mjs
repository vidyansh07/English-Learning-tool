// Usage: node scripts/check-content.mjs [pack ...]   Validates src/content/data/<pack>/*.json
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PACKS } from "../src/content/schema.ts";
import { checkItems, checkPack } from "../src/content/rules.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../src/content/data");
const wanted = process.argv.slice(2);
let bad = 0;
const all = {};
for (const pack of Object.keys(PACKS)) {
  const dir = join(root, pack);
  const items = [];
  if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    let data;
    try { data = JSON.parse(readFileSync(join(dir, f), "utf8")); }
    catch (e) { if (!wanted.length || wanted.includes(pack)) { console.log(`✗ ${pack}/${f}: ${e.message}`); bad++; } continue; }
    if (!wanted.length || wanted.includes(pack)) for (const p of checkItems(pack, data)) { console.log(`✗ ${f} ${p}`); bad++; }
    if (Array.isArray(data)) items.push(...data);
  }
  all[pack] = items;
  if (!wanted.length || wanted.includes(pack)) {
    for (const p of checkPack(pack, items)) { console.log(`✗ ${p}`); bad++; }
    console.log(`${pack}: ${items.length} items`);
  }
}
if (!wanted.length || wanted.includes("scenarios")) for (const s of all.scenarios) if (!all.personas.some((p) => p.id === s.persona)) { console.log(`✗ scenarios ${s.id}: unknown persona ${s.persona}`); bad++; }
console.log(bad ? `${bad} problem(s)` : "All good");
process.exit(bad ? 1 : 0);
