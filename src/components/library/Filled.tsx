"use client";
/** Text from a blueprint with the learner's own facts in place of {slots}. */
import { SayButton } from "@/components/ui";
import type { Blueprint } from "@/content/schema";
import { fillSlots } from "@/content/slots";
import { useFacts } from "@/lib/useFacts";
import s from "./blueprints.module.css";

export function Filled(props: { text: string } | { swap: Blueprint["swaps"][number] }) {
  const profile = useFacts();
  if ("text" in props) return <>{fillSlots(props.text, profile)}</>;
  const { weak, strong, why } = props.swap, better = fillSlots(strong, profile);
  return (
    <div className={s.swap}>
      <p className={s.weak}><span className="sr">Weaker: </span>{fillSlots(weak, profile)}</p>
      <div className={s.strong}><p><span className="sr">Stronger: </span>{better}</p><SayButton text={better} size={20} /></div>
      <p>{fillSlots(why, profile)}</p>
    </div>
  );
}
