import type { Metadata } from "next";
import raw from "@/content/generated/stress.json";
import type { StressWord } from "@/content/schema";
import { LinkButton, PageHead } from "@/components/ui";
import { CoachSays } from "@/components/art/CoachSays";
import { StressBook } from "@/components/accent/StressBook";

export const metadata: Metadata = { title: "Strong beats" };
export default function Page() {
  const words = raw as unknown as StressWord[];
  return (
    <div className="stack-l">
      <div>
        <PageHead title="Strong beats" back={{ href: "/accent", label: "Accent lab" }} />
        <CoachSays coach="lyra" size={72}><p>Every long word has one strong beat: louder, longer, a little higher. Put it in the right place and people understand you, even when a sound is not perfect.</p></CoachSays>
        <div style={{ marginTop: 16 }}><LinkButton href="/play/stress-tap" colour="wattle" icon="bolt">Test yourself in Stress Tap</LinkButton></div>
      </div>
      <StressBook words={[...words].sort((a, b) => a.word.localeCompare(b.word))} />
    </div>
  );
}
