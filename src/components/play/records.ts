/** What the learner has done in each game: days played, and a best score or accuracy worth beating. */
import type { Day } from "@/engine/days";
import { sample, seeded } from "@/engine/random";
import { GAMES, type Game } from "@/engine/games";
import { PASS } from "@/engine/types";
import { dayTotal, type Settings, type State } from "@/store/state";

export interface GameRecord { days: number; last?: Day; /** Best score out of 100, for games and talks scored as a whole. */ best?: number; /** Share of right answers, for question games. */ right?: number }
const EMPTY: GameRecord = { days: 0 };

export function records(s: State): (id: string) => GameRecord {
  const out = new Map<string, GameRecord>(), tally = new Map<string, [right: number, seen: number]>();
  const get = (id: string) => out.get(id) ?? out.set(id, { days: 0 }).get(id)!;
  for (const day of Object.keys(s.days).sort()) for (const g of dayTotal(s, day).games) { const r = get(g); r.days++; r.last = day; }
  for (const a of s.attempts) {
    if (a.kind === "talk" || a.kind === "game") { const r = get(a.game); r.best = Math.max(r.best ?? 0, Math.round(a.score * 100)); }
    else { const t = tally.get(a.game) ?? [0, 0]; tally.set(a.game, [t[0] + (a.score >= PASS ? 1 : 0), t[1] + 1]); }
  }
  for (const [id, [right, seen]] of tally) if (seen >= 5) get(id).right = right / seen;
  return (id) => out.get(id) ?? EMPTY;
}

export type FilterId = "all" | "nomic" | "quiet" | "short";
export const FILTERS: { id: FilterId; label: string; fits: (g: Game) => boolean }[] = [
  { id: "all", label: "All", fits: () => true },
  { id: "nomic", label: "No mic", fits: (g) => !g.mic },
  { id: "quiet", label: "Quiet", fits: (g) => !g.mic && !g.audio },
  { id: "short", label: "Under 3 min", fits: (g) => g.minutes < 3 },
];
export const filterFor = (s: Settings): FilterId => (s.noMic ? (s.noAudio ? "quiet" : "nomic") : "all");

/** One game a day, the same all day: something not played this week if possible. */
export function pickOfTheDay(s: State, day: Day, record: (id: string) => GameRecord): Game {
  const { noMic, noAudio } = s.settings.value;
  const can = GAMES.filter((g) => g.id !== "boss" && g.id !== "role-play" && !(noMic && g.mic) && !(noAudio && g.audio));
  const fresh = can.filter((g) => { const last = record(g.id).last; return !last || last === day || last < weekAgo(day); });
  return sample(fresh.length ? fresh : can, 1, seeded(`pick:${day}`))[0]!;
}
const weekAgo = (day: Day) => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() - 6); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
