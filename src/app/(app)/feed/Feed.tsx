"use client";
/** Swipe through one idea at a time, like short videos. */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useCalmMotion, useKeys } from "@/components/games/quick/hooks";
import { PackWait } from "@/components/games/quick/parts";
import { usePacks } from "@/components/games/quick/usePacks";
import { Button, ChipButton, IconButton, Sheet, Skeleton, Toggle } from "@/components/ui";
import { dayOf } from "@/engine/days";
import { weakTags } from "@/engine/stuck";
import { canSpeak, speak, stopSpeaking } from "@/lib/speech/tts";
import { snapshot, useOnline, useReady, useSettings, useStore } from "@/store/store";
import { feedPass, KINDS, savedStages, sayOf, type FeedCard, type FeedKind } from "./feed-data";
import { FeedSlide } from "./FeedSlide";
import s from "./feed.module.css";

const PACKS = ["phrases", "hooks", "trends", "upgrades", "aussie", "words"] as const;
const VOICE = "kooka-feed-voice", SEEN = "kooka-feed-seen";
const readList = (): string[] => { try { const x = JSON.parse(localStorage.getItem(SEEN) ?? "[]"); return Array.isArray(x) ? x : []; } catch { return []; } };
const topOf = (root: HTMLElement, i: number) => { const x = root.children[i]; return x ? x.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop : 0; };
/** Where one press of an arrow goes: further inside a card that is taller than the screen, or to the next card. */
function nextStop(root: HTMLElement, from: number, step: number): number {
  const h = root.clientHeight, last = root.children.length - 1;
  let i = 0;
  while (i < last && topOf(root, i + 1) <= from + h / 2) i++;
  const top = topOf(root, i), end = top + root.children[i]!.getBoundingClientRect().height;
  if (step > 0) return end - (from + h) > 8 ? Math.min(from + h * 0.8, end - h) : i < last ? topOf(root, i + 1) : from;
  return from - top > 8 ? Math.max(top, from - h * 0.8) : topOf(root, Math.max(0, i - 1));
}

export function Feed() {
  const ready = useReady(), online = useOnline(), { noAudio } = useSettings(), { lib, error, retry } = usePacks(PACKS), calm = useCalmMotion();
  const [only, setOnly] = useState<FeedKind | "all">("all"), [pass, setPass] = useState(0), [count, setCount] = useState(8), [at, setAt] = useState(0), [sheet, setSheet] = useState(false), [voice, setVoice] = useState(false);
  const box = useRef<HTMLDivElement>(null), aim = useRef<number | null>(null), seen = useRef<string[]>([]);
  /** Cards far away are empty boxes, so they keep the height they had. Otherwise the open card would jump. */
  const heights = useRef(new Map<string, number>()), here = useRef(0), [, redraw] = useState(0);
  here.current = at;
  useEffect(() => { try { setVoice(localStorage.getItem(VOICE) === "on"); } catch { /* private mode */ } }, []);
  const auto = voice && !noAudio;

  // The order is fixed when the feed opens, so saving a card does not move the others.
  const taste = useMemo(() => { if (!lib || !ready) return null; const st = snapshot(useStore.getState()); seen.current = readList(); return { stages: savedStages(st.saved, lib.phrases), weak: weakTags(st, Date.now(), 8), seen: new Set(seen.current), day: dayOf(Date.now()) }; }, [lib, ready]);
  const cards = useMemo<FeedCard[]>(() => (lib && taste ? Array.from({ length: pass + 1 }, (_, p) => feedPass(lib, only, p ? { ...taste, seen: new Set() } : taste, taste.day, p)).flat() : []), [lib, taste, only, pass]);
  const shown = cards.slice(0, count), card = shown[at];

  // Load more before the end is in sight; after the last card the content starts again in a new order.
  useEffect(() => { if (cards.length && at >= count - 4) { if (count < cards.length) setCount((c) => c + 8); else setPass((p) => p + 1); } }, [at, count, cards.length]);
  const total = shown.length;
  useEffect(() => {
    const root = box.current;
    if (!root || !total) return;
    // The open card is the one under the middle line, so this works for a card of any height.
    const middle = new Set<number>();
    const see = new IntersectionObserver((list) => { for (const e of list) { const i = Number((e.target as HTMLElement).dataset.i); if (e.isIntersecting) middle.add(i); else middle.delete(i); } if (middle.size) setAt(Math.min(...middle)); }, { root, rootMargin: "-50% 0px" });
    root.querySelectorAll("[data-i]").forEach((x) => see.observe(x));
    return () => see.disconnect();
  }, [total, only]);
  useLayoutEffect(() => {
    const root = box.current;
    root?.querySelectorAll<HTMLElement>("[data-i]").forEach((x, i) => { if (x.offsetHeight > root.clientHeight && cards[i]) heights.current.set(cards[i].key, x.offsetHeight); });
  }, [at, count, cards]);
  // The phone was turned, or the browser bars moved: measure again and stay on the same card.
  useEffect(() => {
    const root = box.current;
    if (!root || !total) return;
    let size = `${root.clientWidth}x${root.clientHeight}`;
    const watch = new ResizeObserver(() => {
      const now = `${root.clientWidth}x${root.clientHeight}`;
      if (now === size) return;
      size = now; aim.current = null; heights.current.clear(); redraw((n) => n + 1);
      const keep = here.current;
      requestAnimationFrame(() => root.scrollTo({ top: topOf(root, keep), behavior: "instant" }));
    });
    watch.observe(root);
    return () => watch.disconnect();
  }, [total]);
  useEffect(() => {
    if (!card) return;
    if (card.kind !== "recall") { seen.current = [...seen.current.filter((x) => x !== card.item.id), card.item.id].slice(-400); try { localStorage.setItem(SEEN, JSON.stringify(seen.current)); } catch { /* the order is only a bonus */ } }
    // The answer to a memory card is not read out before you try.
    const t = auto && card.kind !== "recall" ? setTimeout(() => void speak(sayOf(card)), 450) : undefined;
    return () => { clearTimeout(t); stopSpeaking(); };
  }, [card, auto]);

  const go = useCallback((step: number) => {
    const root = box.current;
    if (!root) return;
    // Quick presses count from where the last one is going, not from where the page is now.
    aim.current = nextStop(root, aim.current ?? root.scrollTop, step);
    root.scrollTo({ top: aim.current, behavior: calm ? "auto" : "smooth" });
  }, [calm]);
  const arrived = () => { aim.current = null; };
  useKeys(!sheet, (e) => { const step = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (step) { e.preventDefault(); go(step); } });
  const choose = (k: FeedKind | "all") => { setOnly(k); setPass(0); setCount(8); setAt(0); aim.current = null; box.current?.scrollTo({ top: 0 }); };
  const flipVoice = (on: boolean) => { setVoice(on); try { localStorage.setItem(VOICE, on ? "on" : "off"); } catch { /* works for this visit */ } if (!on) stopSpeaking(); };

  const controls = (
    <>
      <div className="row-wrap" role="group" aria-label="What to show">{KINDS.map((k) => <ChipButton key={k.value} on={only === k.value} onClick={() => { choose(k.value); setSheet(false); }}>{k.label}</ChipButton>)}</div>
      {!noAudio && canSpeak() && <Toggle label="Read every card aloud" hint="The voice starts when a card arrives." on={voice} onChange={flipVoice} />}
    </>
  );
  return (
    <div className={s.wrap} data-offline={!online || undefined}>
      <aside className={s.panel}><h1>Feed</h1><p className="muted">One idea a card. Say each line once before you move on.</p>{ready && lib && controls}<p className="muted small">Use the up and down arrow keys.</p></aside>
      <h1 className={`sr ${s.phoneTitle}`}>Feed</h1>
      <div className={s.stage}>
        {!lib || !taste ? <div className={s.wait}>{error ? <PackWait error retry={retry} /> : <Skeleton h={560} />}</div> : (
          <>
            <div ref={box} className={s.scroller} role="feed" aria-label="Feed" tabIndex={0} onScrollEnd={arrived} onTouchStart={arrived} onWheel={arrived}>
              {shown.map((c, i) => <article key={c.key} data-i={i} className={s.slide} style={{ minHeight: heights.current.get(c.key) }} aria-posinset={i + 1} aria-setsize={-1} inert={i !== at}>{Math.abs(i - at) <= 2 && <FeedSlide card={c} active={i === at} />}</article>)}
            </div>
            <div className={s.tools}><Button size="small" colour="quiet" icon="layers" onClick={() => setSheet(true)}>{KINDS.find((k) => k.value === only)!.label}</Button>{!noAudio && canSpeak() && <IconButton name="headphones" label={voice ? "Stop reading cards aloud" : "Read every card aloud"} aria-pressed={voice} className={s.voice} onClick={() => flipVoice(!voice)} />}</div>
          </>)}
      </div>
      <div className={s.arrows}><IconButton name="down" label="Previous card" className={s.up} size={28} disabled={at === 0} onClick={() => go(-1)} /><IconButton name="down" label="Next card" size={28} onClick={() => go(1)} /></div>
      <Sheet open={sheet} onClose={() => setSheet(false)} label="Choose your feed"><div className="stack"><h2>Choose your feed</h2>{controls}<Button wide onClick={() => setSheet(false)}>Back to the feed</Button></div></Sheet>
    </div>
  );
}
