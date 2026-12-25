import { SayButton } from "@/components/ui";
import { Icon } from "@/components/ui/icons";
import { diffWords } from "./script";
import s from "./grammar.module.css";

/** Wrong and right, one above the other, with only the changed words marked. */
export function FixPair({ wrong, right }: { wrong: string; right: string }) {
  const d = diffWords(wrong, right);
  return (
    <div className={s.fix}>
      <p className={s.wrong}><Icon name="x" /><span><span className="sr">Wrong: </span>{d.wrong.map((p, i) => <span key={i}>{i > 0 && " "}{p.hit ? <del>{p.text}</del> : p.text}</span>)}</span></p>
      <div className={s.right}><Icon name="check" /><p><span className="sr">Right: </span>{d.right.map((p, i) => <span key={i}>{i > 0 && " "}{p.hit ? <ins>{p.text}</ins> : p.text}</span>)}</p><SayButton text={right} size={20} /></div>
    </div>
  );
}
