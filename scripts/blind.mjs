// Blind test of answer keys. A reviewer answers without seeing the key; then we compare.
//   node scripts/blind.mjs ask <pack> [fileStart]            > questions.json
//   node scripts/blind.mjs check <pack> answers.json [fileStart]
// answers.json: { "<question id>": ["every option that is acceptable English here"] , ... }
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "../src/content/data");
const [mode, pack, a3, a4] = process.argv.slice(2);
const start = mode === "check" ? a4 : a3;
const items = readdirSync(join(root, pack)).filter((f) => f.endsWith(".json") && (!start || f.startsWith(start))).sort().flatMap((f) => JSON.parse(readFileSync(join(root, pack, f), "utf8")));
const mix = (l, k) => [...l].sort((a, b) => h(a + k) - h(b + k));
const h = (s) => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
const qs = [];
const add = (id, q, options, key) => qs.push({ id, q, options: mix(options, id), key });
for (const it of items) {
  if (pack === "grammar") it.drills.forEach((d, i) => { if (d.kind === "gap") add(`${it.id}:${i}`, d.text, d.options, [d.answer]); if (d.kind === "fix") add(`${it.id}:${i}`, "Which sentence is correct English? (list both if both are acceptable)", [d.wrong, d.right], [d.right]); });
  if (pack === "pairs") it.gaps.forEach((g, i) => add(`${it.id}:${i}`, g.text, [g.answer, g.wrong], [g.answer]));
  if (pack === "passages") { let n = 0; const text = it.text.replace(/\[\[.+?\]\]/g, () => `[${++n}]`); [...it.text.matchAll(/\[\[(.+?)\]\]/g)].forEach((m, i) => add(`${it.id}:${i + 1}`, i ? `(same text) gap [${i + 1}]` : `${text}  gap [1]`, ["a", "an", "the", "–"], [m[1].toLowerCase()])); }
  if (pack === "words") { it.synonyms.forEach((s, i) => { if (i === 0) add(`${it.id}:syn`, `Closest in meaning to "${it.word}" (${it.pos})`, [...it.synonyms.slice(0, 1).map((x) => x.word), ...it.distractors.slice(0, 4)], [s.word]); }); add(`${it.id}:ant`, `Opposite of "${it.word}" (${it.pos})`, [it.antonyms[0], ...it.distractors.slice(0, 4)], [it.antonyms[0]]); }
  if (pack === "upgrades") add(it.id, `One word for "${it.weak}" in: ${it.sentence}`, [it.strong, ...it.alternatives, ...it.distractors], [it.strong, ...it.alternatives]);
  if (pack === "stories") it.questions.forEach((q, i) => add(`${it.id}:${i}`, `${i ? "(same story) " : it.paragraphs.join(" ") + "  "}Q: ${q.q}`, q.options, [q.options[q.answer]]));
  if (pack === "aussie") add(it.id, `Meaning in Australia of "${it.phrase}"`, [it.meaning, ...it.wrongMeanings], [it.meaning]);
  if (pack === "jargon") add(it.id, `Meaning of ${it.term}`, [it.plain, ...it.wrongMeanings], [it.plain]);
  if (pack === "stress") add(it.id, `Main stress in Australian English: ${it.word} (${it.syllables.join("-")}) e.g. ${it.sentence}`, it.syllables.map((s, i) => `${i + 1}:${s}`), [`${it.stress + 1}:${it.syllables[it.stress]}`]);
  if (pack === "scenarios") it.turns.forEach((t, i) => add(`${it.id}:${i}`, `${i ? "" : it.brief + " "}Client: "${t.client}" Best reply?`, t.options.map((o) => o.text), [t.options.find((o) => o.quality === 2).text]));
}
if (mode === "ask") console.log(JSON.stringify(qs.map(({ id, q, options }) => ({ id, q, options })), null, 0).replace(/\},\{/g, "},\n{"));
else {
  const given = JSON.parse(readFileSync(a3, "utf8")); let bad = 0, none = 0;
  for (const q of qs) { const g = given[q.id]; if (!g) { none++; continue; } const same = g.length === q.key.length && g.every((x) => q.key.includes(x)); if (!same) { bad++; console.log(`${q.id}\n   ${q.q.slice(-260)}\n   key: ${q.key.join(" | ")}\n   you: ${g.join(" | ")}`); } }
  console.log(`${qs.length} questions, ${bad} disagreements, ${none} not answered`);
}
