/** Where the eight stops of a unit stand, and the road between them. x is a percentage of the width, y is in pixels. */
export interface Spot { x: number; y: number }

/* Phone: one stop per row, winding from side to side. Every second unit is mirrored. */
const WIND = [31, 58, 77, 70, 43, 23, 24, 42];
const ROW = 116, TOP = 62;
/* Desktop: four stops to the right, a bend, four stops back. */
const ACROSS = [15, 39, 63, 86], WAVE = [18, 0, 14, 0], RETURN = 208, TOP_WIDE = 72;

export const PHONE_HEIGHT = TOP + ROW * 7 + 108, WIDE_HEIGHT = TOP_WIDE + RETURN + 190;
export function spots(unit: number): { phone: Spot; wide: Spot }[] {
  return WIND.map((x, i) => ({
    phone: { x: unit % 2 ? 100 - x : x, y: TOP + ROW * i },
    wide: i < 4 ? { x: ACROSS[i]!, y: TOP_WIDE + WAVE[i]! } : { x: ACROSS[7 - i]!, y: TOP_WIDE + RETURN + WAVE[7 - i]! },
  }));
}

const down = (a: Spot, b: Spot) => { const k = (b.y - a.y) * 0.56; return `M${a.x} ${a.y}C${a.x} ${a.y + k} ${b.x} ${b.y - k} ${b.x} ${b.y}`; };
const sideways = (a: Spot, b: Spot) => { const k = (b.x - a.x) * 0.45; return `M${a.x} ${a.y}C${a.x + k} ${a.y} ${b.x - k} ${b.y} ${b.x} ${b.y}`; };
/** Seven pieces between the stops, then one that leaves the unit at the bottom, unless the road ends here. */
export function road(unit: number, ends = false): { phone: string[]; wide: string[] } {
  const at = spots(unit), phone = at.map((s) => s.phone), wide = at.map((s) => s.wide);
  const next = spots(unit + 1)[0]!.phone, last = phone[7]!, end = wide[7]!;
  const out = {
    phone: [...phone.slice(1).map((b, i) => down(phone[i]!, b)), down(last, { x: next.x, y: PHONE_HEIGHT + 60 })],
    wide: [...wide.slice(1).map((b, i) => (i === 3 ? `M${wide[3]!.x} ${wide[3]!.y}C101.500 ${wide[3]!.y} 101.500 ${b.y} ${b.x} ${b.y}` : sideways(wide[i]!, b))), `M${end.x} ${end.y}C-1 ${end.y} 1.500 ${WIDE_HEIGHT - 90} 2.500 ${WIDE_HEIGHT + 60}`],
  };
  return ends ? { phone: out.phone.slice(0, 7), wide: out.wide.slice(0, 7) } : out;
}
/** Free places beside the road on a phone, on the side the road is not using. */
export function gaps(unit: number): Spot[] {
  const at = spots(unit).map((s) => s.phone);
  return [1, 3, 5].map((i) => { const mid = (at[i]!.x + at[i + 1]!.x) / 2; return { x: mid > 50 ? 11 : 89, y: (at[i]!.y + at[i + 1]!.y) / 2 }; });
}
