"use client";
/**
 * Inside a lesson, the result counts from the moment it exists: closing the app on the result screen loses nothing.
 * The lesson screen provides the save; a game hands in its score as soon as it is known, and "Continue" only moves on.
 * Saving again in the same visit is safe: it can lift the stars, but it is still one play.
 */
import { createContext, useContext, useEffect } from "react";
import { applyLesson } from "@/store/state";
import { snapshot, useStore } from "@/store/store";

type Save = (score: number) => void;
const Lesson = createContext<Save | null>(null);
export const LessonSave = Lesson.Provider;
/** For event handlers. Null outside a lesson. */
export const useLessonSave = () => useContext(Lesson);
/** For screens: pass null until there is a result. Does nothing outside a lesson. */
export function useLessonResult(score: number | null): void {
  const save = useContext(Lesson);
  useEffect(() => { if (save && score !== null) save(score); }, [save, score]);
}

/** A better second try in the same visit: more stars, but no second play and no extra XP. */
export function liftLesson(id: string, score: number): void {
  useStore.setState((st) => {
    const old = st.lessons[id];
    return !old || score <= old.best ? {} : { lessons: { ...st.lessons, [id]: { ...applyLesson(snapshot(st), id, score, Date.now()).lessons[id]!, plays: old.plays } } };
  });
}
