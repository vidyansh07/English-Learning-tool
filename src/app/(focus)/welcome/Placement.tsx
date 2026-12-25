"use client";
import { useState } from "react";
import { SessionPlayer } from "@/components/exercise/SessionPlayer";
import { Button, Chip, Notice } from "@/components/ui";
import type { Exercise } from "@/engine/types";
import type { SessionSummary } from "@/components/exercise/contract";
import { useMakers } from "@/lib/useMakers";
import { useStore } from "@/store/store";
import { placementTest, readTest } from "./placement";
import { Ready } from "./Result";
import { Turn } from "./Steps";

export function TestIntro({ sound, onStart, onSkip }: { sound: boolean; onStart: (list: Exercise[]) => void; onSkip: () => void }) {
  const { makers, error, retry } = useMakers(), [empty, setEmpty] = useState(false);
  const start = () => { if (!makers) return; const list = placementTest(makers, sound); if (list.length) onStart(list); else setEmpty(true); };
  return (
    <Turn mood="wow" say={<><h1>Last thing: 12 quick questions.</h1><p>They show me where to start with you. Some are hard on purpose, so a miss is useful too.</p></>}
      foot={<><Button size="big" wide disabled={!makers && !error} onClick={error ? retry : start}>{error ? "Try again" : makers ? "Start the test" : "Getting the questions…"}</Button><Button colour="plain" onClick={onSkip}>Skip the test</Button></>}>
      <div className="row-wrap" style={{ justifyContent: "center" }}><Chip icon="clock">About two minutes</Chip><Chip icon="check">No speaking</Chip><Chip icon="lock">Only you see it</Chip></div>
      {(error || empty) && <Notice colour="bottlebrush">The questions did not load. Check your internet and try again, or skip the test and start practising.</Notice>}
    </Turn>
  );
}

export function Quiz({ exercises }: { exercises: Exercise[] }) {
  const place = useStore((x) => x.place), setProfile = useStore((x) => x.setProfile);
  const finish = (sum: SessionSummary) => { const placed = sum.total ? readTest(exercises, sum) : null; if (placed) { place(placed.level, placed.marks); setProfile({ startLevel: placed.level, focus: placed.focus }); } return <Ready placed={placed} />; };
  return <SessionPlayer game="placement" title="Placement test" exercises={exercises} retry={false} noCard exitHref="/welcome?step=test" onFinish={finish} />;
}
