import { Animal, type AnimalName } from "@/components/art/Animal";
import { tone, type Colour } from "@/components/ui";
import type { Game, GameGroup, GROUPS } from "@/engine/games";
import type { GameRecord } from "./records";
import { Tile } from "./Tile";
import s from "./play.module.css";

const KEEPER: Record<GameGroup, { animal: AnimalName; colour: Colour }> = { quick: { animal: "kangaroo", colour: "wattle" }, words: { animal: "platypus", colour: "jacaranda" }, grammar: { animal: "echidna", colour: "gum" }, speaking: { animal: "kookaburra", colour: "lagoon" }, listening: { animal: "lyrebird", colour: "reef" }, client: { animal: "wombat", colour: "bottlebrush" } };
/** Row patterns for a 12-column shelf, so no two stalls look the same and no row is left with a hole. */
const SHELF: Record<number, number[]> = { 1: [12], 2: [6, 6], 3: [4, 4, 4], 4: [3, 3, 3, 3], 5: [7, 5, 4, 4, 4], 6: [5, 7, 3, 3, 3, 3], 7: [4, 4, 4, 3, 3, 3, 3], 8: [7, 5, 4, 4, 4, 4, 4, 4], 9: [7, 5, 4, 4, 4, 3, 3, 3, 3] };
export function Stall({ group, games, record, flip }: { group: (typeof GROUPS)[number]; games: Game[]; record: (id: string) => GameRecord; flip: boolean }) {
  const { animal, colour } = KEEPER[group.id], desk = SHELF[games.length] ?? games.map(() => 4);
  // On a phone an odd number of games leaves one wide tile: first in one stall, in the middle of the next.
  const wide = games.length % 2 ? (flip && games.length > 2 ? 2 : 0) : -1;
  return (
    <section className={s.stall} style={tone(colour)} aria-labelledby={`g-${group.id}`}>
      <div className={s.awning} aria-hidden />
      <header className={s.keeper} data-flip={flip || undefined}><Animal name={animal} mood="happy" size={92} /><div><h2 id={`g-${group.id}`}>{group.title}</h2><p>{group.line}</p></div></header>
      <ul className={s.shelf}>{games.map((g, i) => <Tile key={g.id} game={g} record={record(g.id)} phone={i === wide ? 2 : 1} desk={desk[i] ?? 4} />)}</ul>
    </section>
  );
}
