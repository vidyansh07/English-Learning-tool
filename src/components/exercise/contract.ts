/**
 * Contract between a session and one exercise on screen.
 *
 * <ExerciseView exercise={ex} onResult={...} /> renders any of the 13 kinds. It must:
 *  - call onResult exactly once, when the learner has committed to an answer. A score of -1 means the
 *    question could not be asked fairly (no voice, no microphone): the host drops it and saves nothing;
 *  - show right / wrong on its own parts after that (the session shows the reason and the Next button);
 *  - work with touch, mouse and keyboard (number keys 1–4 for choices, Enter to check);
 *  - ignore taps and keys for its first 450 ms, so a double tap on "Next" cannot answer a question nobody has read (Settle in parts.tsx).
 */
import type { Exercise, Result } from "@/engine/types";

export interface ExerciseViewProps {
  exercise: Exercise;
  onResult: (r: Result) => void;
  /** True after onResult: inputs are frozen and answers are marked. */
  locked?: boolean;
}

/**
 * <SessionPlayer /> runs a list of exercises: progress bar, feedback, combo, retry of misses, and the summary.
 * It saves every first try with useStore().answer(...), so callers only care about the end. Second tries
 * come right after seeing the answer, so they are practice only and do not move ratings.
 */
export interface SessionSummary { total: number; right: number; score: number; xp: number; bestCombo: number; ms: number; missed: Exercise[] }
export interface SessionPlayerProps {
  /** Saved with each attempt, and counted for "games played". Use the game id, "daily", "review", "fix", "lesson", "boss"… */
  game: string;
  title: string;
  exercises: Exercise[];
  /** Seconds per question; when time runs out the answer counts as wrong. Ignored if the learner turned timers off. */
  clock?: number;
  /** Ends the run when lives reach zero. */
  lives?: number;
  /** Ask missed questions again at the end (default true; false for survival, boss and placement). */
  retry?: boolean;
  /** Do not change spaced repetition (placement test). */
  noCard?: boolean;
  /** Where the X button goes. */
  exitHref: string;
  /** Called once, when the last question is done. Return JSX to replace the standard summary. */
  onFinish?: (s: SessionSummary) => React.ReactNode | void;
  /** Play again with new questions. Shows the button when given. */
  onAgain?: () => void;
}
