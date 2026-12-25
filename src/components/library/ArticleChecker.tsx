"use client";
/** Type any word, see a or an, and hear why. */
import { useState } from "react";
import { Icon, SayButton } from "@/components/ui";
import { explainArticle } from "./article-reason";
import s from "./checker.module.css";

const TRY = ["user", "SEO report", "honest price", "11 am call", "one-page site", "NDIS plan"];
export function ArticleChecker({ start = "hour", as: H = "h2" }: { start?: string; as?: "h2" | "h3" }) {
  const [word, setWord] = useState(start);
  const answer = explainArticle(word);
  return (
    <section className={s.box} aria-labelledby="a-or-an">
      <H id="a-or-an">a or an?</H>
      <label className={s.label} htmlFor="a-or-an-word">Type a word, a number or an abbreviation</label>
      <input id="a-or-an-word" className={s.input} value={word} maxLength={40} onChange={(e) => setWord(e.target.value)} onFocus={(e) => e.target.select()} autoComplete="off" autoCapitalize="off" spellCheck={false} />
      <div className={s.answer} aria-live="polite">
        {answer ? <>
          <p className={s.big}><strong key={answer.article} className={s.article}>{answer.article}</strong> {answer.phrase}<SayButton text={`${answer.article} ${answer.phrase}`} /></p>
          <p>{answer.reason}{answer.surprise && " The spelling tricks you here, so trust your ear."}</p>
        </> : <p className="muted">Your answer shows here as you type.</p>}
      </div>
      <p className={s.try}><Icon name="bulb" size={18} className={s.bulb} />{TRY.filter((t) => t !== word).slice(0, 5).map((t) => <button key={t} type="button" onClick={() => setWord(t)}>{t}</button>)}</p>
    </section>
  );
}
