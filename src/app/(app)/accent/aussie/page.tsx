import type { Metadata } from "next";
import raw from "@/content/generated/aussie.json";
import type { AussiePhrase } from "@/content/schema";
import { LinkButton, PageHead } from "@/components/ui";
import { CoachSays } from "@/components/art/CoachSays";
import { AussieBook } from "@/components/accent/AussieBook";

export const metadata: Metadata = { title: "Aussie phrases" };
export default function Page() {
  return (
    <div className="stack-l">
      <div>
        <PageHead title="Aussie phrases" back={{ href: "/accent", label: "Accent lab" }} />
        <CoachSays coach="lyra" size={72}><p>You need to understand all of these. You need to say only a few. Each one shows where it is safe.</p></CoachSays>
        <div style={{ marginTop: 16 }}><LinkButton href="/play/aussie-decoder" colour="gum" icon="bolt">Play Aussie Decoder</LinkButton></div>
      </div>
      <AussieBook phrases={(raw as unknown as AussiePhrase[]).map(({ id, phrase, meaning, example, use }) => ({ id, phrase, meaning, example, use }))} />
    </div>
  );
}
