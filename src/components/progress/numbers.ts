/** Number words shared by the progress pages. */
export function ordinal(n: number): string {
  const tens = n % 100, one = n % 10;
  return `${n}${tens >= 11 && tens <= 13 ? "th" : one === 1 ? "st" : one === 2 ? "nd" : one === 3 ? "rd" : "th"}`;
}
export const percent = (x: number) => `${Math.round(x * 100)}%`;
export const count = (n: number) => n.toLocaleString("en-AU");
export const plural = (n: number, one: string, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
