/** Every custom game is a default-exported component with these props. */
export interface GameProps {
  /** URL search params, e.g. ?stage=intro&id=b-intro-ten-seconds */
  params: Record<string, string | undefined>;
  /** Where the X button goes. */
  exitHref: string;
  /**
   * Set when the game runs inside a lesson. Call it once with a 0–1 score when finished, and show
   * "Continue" instead of "Play again" (GameResult does this for you).
   */
  onDone?: (score: number) => void;
}
