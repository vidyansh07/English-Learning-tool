/**
 * Content packs. JSON is bundled per pack by scripts/build-packs.mjs and loaded only when
 * a screen needs it, so the home page stays light.
 */
import type { PackItem, PackName } from "./schema";

const loaders: Record<PackName, () => Promise<{ default: unknown }>> = {
  words: () => import("./generated/words.json"),
  upgrades: () => import("./generated/upgrades.json"),
  pairs: () => import("./generated/pairs.json"),
  grammar: () => import("./generated/grammar.json"),
  passages: () => import("./generated/passages.json"),
  blueprints: () => import("./generated/blueprints.json"),
  jargon: () => import("./generated/jargon.json"),
  stories: () => import("./generated/stories.json"),
  personas: () => import("./generated/personas.json"),
  scenarios: () => import("./generated/scenarios.json"),
  sounds: () => import("./generated/sounds.json"),
  stress: () => import("./generated/stress.json"),
  aussie: () => import("./generated/aussie.json"),
  phrases: () => import("./generated/phrases.json"),
  trends: () => import("./generated/trends.json"),
  hooks: () => import("./generated/hooks.json"),
  rewrites: () => import("./generated/rewrites.json"),
  exam: () => import("./generated/exam.json"),
};
const cache = new Map<PackName, Promise<unknown>>();

export function loadPack<P extends PackName>(name: P): Promise<PackItem<P>[]> {
  let p = cache.get(name);
  if (!p) {
    p = loaders[name]().then((m) => m.default);
    p.catch(() => cache.delete(name)); // offline miss: allow a retry
    cache.set(name, p);
  }
  return p as Promise<PackItem<P>[]>;
}

export type Library = { [P in PackName]?: PackItem<P>[] };
export async function loadPacks<P extends PackName>(names: readonly P[]): Promise<{ [K in P]: PackItem<K>[] }> {
  const all = await Promise.all(names.map((n) => loadPack(n)));
  return Object.fromEntries(names.map((n, i) => [n, all[i]])) as { [K in P]: PackItem<K>[] };
}
