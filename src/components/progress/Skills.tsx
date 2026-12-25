import Link from "next/link";
import { Animal } from "@/components/art/Animal";
import { coachAnimal } from "@/components/art/CoachSays";
import { mainWeak } from "@/engine/stuck";
import { Card, Icon } from "@/components/ui";
import { SKILLS, type Skill } from "@/content/schema";
import { coachFor } from "@/engine/coaches";
import { ratingOf, SKILL_INFO } from "@/engine/rating";
import type { State } from "@/store/state";
import { startOf } from "./facts";
import { Head } from "./Head";
import { count } from "./numbers";
import s from "./progress.module.css";

interface Row { k: Skill; now: number; start: number; /** Practised since the placement test. */ tried: boolean }
export interface SkillRows { list: Row[]; /** Only a skill with at least two answers can be the strongest. */ best?: Skill; next: Skill }
export function skillRows(data: State, now: number): SkillRows {
  const answers = (k: Skill) => Math.max(data.ratings[k]?.n ?? 0, data.attempts.filter((a) => a.skill === k).length);
  const list = SKILLS.map((k): Row => ({ k, now: Math.round(ratingOf(data.ratings, k)), start: Math.round(startOf(data, k)), tried: (data.ratings[k]?.n ?? 0) > 0 })).sort((a, b) => b.now - a.now || answers(b.k) - answers(a.k));
  const next = mainWeak(data, now)?.skill ?? list.at(-1)!.k, best = list.find((x) => answers(x.k) >= 2 && x.k !== next && x.now > list.at(-1)!.now)?.k;
  return { list, best, next };
}

const lower = (x: string) => (x === "A, an, the" ? "a, an, the" : x.toLowerCase());
/** Each skill on one scale: a line where the learner started, a dot where they are now. Tap one to train it. */
export function Skills({ list, best, next }: SkillRows) {
  const all = list.flatMap((x) => [x.now, x.start]), middle = (Math.min(...all) + Math.max(...all)) / 2;
  // At least 160 points wide, so a few points do not look like a big jump.
  const half = Math.max(160, Math.max(...all) - Math.min(...all)) * 0.54, at = (r: number) => ((r - middle + half) / (half * 2)) * 100;
  return (
    <Card>
      <Head title={best ? `Strongest: ${lower(SKILL_INFO[best].name)}. Train next: ${lower(SKILL_INFO[next].name)}.` : "Your eight skills"}>The line is your start, the dot is you now. Tap a skill to train it.</Head>
      <ul className={s.skills}>
        {list.map(({ k, now, start, tried }) => {
          const d = now - start, below = d < 0 || undefined;
          return (
            <li key={k}>
              <Link href={`/play/skill?skill=${k}&from=/progress`}>
                <Animal name={coachAnimal(coachFor(k).id)} size={40} />
                <span className={s.skillName}>{SKILL_INFO[k].name}<small>{!tried ? "Not practised yet" : d ? `${Math.abs(d)} ${d > 0 ? "above" : "below"} your start` : "At your start"}</small></span>
                <span className={s.lane} aria-hidden><span className={s.stick} data-below={below} style={{ left: `${Math.min(at(start), at(now))}%`, width: `${Math.abs(at(now) - at(start))}%` }} /><span className={s.zero} style={{ left: `${at(start)}%` }} /><span className={s.knob} data-below={below} data-new={!tried || undefined} style={{ left: `${at(now)}%` }} /></span>
                <strong className="num" data-new={!tried || undefined}>{count(now)}</strong>
                <Icon name="chevron" size={18} />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
