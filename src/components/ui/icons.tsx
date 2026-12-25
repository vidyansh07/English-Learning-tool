/** One icon family: 24px grid, round 2.2 strokes. `fill` icons use solid shapes. */
import type { ReactNode, SVGProps } from "react";

const stroke: Record<string, ReactNode> = {
  home: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  map: <><circle cx="6" cy="19" r="2" /><circle cx="18" cy="5" r="2" /><path d="M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7" /></>,
  grid: <><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  book: <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.500V5c-3-.5-6 0-8 1.500zm0 0v13" />,
  chart: <path d="M5 20v-7M12 20V4M19 20v-10" />,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.5 12H21M5.6 5.600l1.8 1.800M16.6 16.600l1.8 1.800M18.4 5.600l-1.8 1.800M7.4 16.600l-1.8 1.8" /></>,
  volume: <path d="M4 10v4h3.500L12 18V6L7.5 10zM15.5 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" />,
  turtle: <path d="M4 15a7 7 0 0 1 14 0zM18 13.500c2 0 3-.8 3-2.200M7 15v2.500M15 15v2.500M9 15l2-6" />,
  check: <path d="m5 12.5 4.5 4.500L19 7.5" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7.500V12l3 2" /></>,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>,
  refresh: <path d="M19 8a8 8 0 1 0 1 6M20 4v5h-5" />,
  download: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  upload: <path d="M12 16V5M7 9l5-5 5 5M5 20h14" />,
  cloud: <path d="M7 18a4 4 0 0 1-.5-8 6 6 0 0 1 11.5 1.500A3.3 3.3 0 0 1 17.5 18z" />,
  bulb: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.900c.6.5.9 1 .9 1.700h5.200c0-.7.3-1.2.9-1.700A6 6 0 0 0 12 3z" />,
  paper: <path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" />,
  shield: <path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z" />,
  medal: <><circle cx="12" cy="15" r="5" /><path d="m9 10.5-3-7h4l2 5 2-5h4l-3 7" /></>,
  play: <path d="M8 5.500v13l10.5-6.500z" />,
  pause: <path d="M8 5v14M16 5v14" />,
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2" />,
  headphones: <path d="M4 17v-4a8 8 0 0 1 16 0v4M4 15h3v5H5.500A1.5 1.5 0 0 1 4 18.500zM20 15h-3v5h1.500a1.5 1.5 0 0 0 1.5-1.500z" />,
  chat: <path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4.5 4V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />,
  pen: <path d="M4 20l1-4.500L16 4.500l3.5 3.500L8.5 19z" />,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5 15H4V5a1 1 0 0 1 1-1h10v1" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></>,
  money: <><circle cx="12" cy="12" r="8" /><path d="M14.5 9.500c-.5-1-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.1 0-2-.5-2.5-1.500M12 6.500v11" /></>,
  layers: <path d="m12 4 8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4" />,
  hash: <path d="M9 4 7 20M17 4l-2 16M4.5 9h15M4 15h15" />,
  wave: <path d="M3 12h2l2-6 3 13 3-16 3 13 2-4h3" />,
  info: <><circle cx="12" cy="12" r="8" /><path d="M12 11v5M12 8v.01" /></>,
  trash: <path d="M5 7h14M10 4h4M7 7l1 13h8l1-13" />,
  shuffle: <path d="M4 7h3c5 0 5 10 10 10h3M17 14l3 3-3 3M4 17h3c1.5 0 2.5-.8 3.3-2M13.5 9c.8-1.2 1.8-2 3.5-2h3M17 4l3 3-3 3" />,
};
const fill: Record<string, ReactNode> = {
  flame: <path d="M12.5 2.500c.6 3-1.2 4.6-2.6 6.300C8.6 10.4 7.5 12 7.5 14.500a4.5 4.5 0 0 0 9 .3c0-1.4-.5-2.5-1.2-3.5-.3 1-.9 1.7-1.7 2 .7-3.8.3-8-1.1-10.800z" />,
  star: <path d="m12 2.8 2.8 5.8 6.4.9-4.6 4.4 1.1 6.300L12 17.200l-5.7 3 1.1-6.300L2.8 9.500l6.4-.9z" />,
  heart: <path d="M12 20.500S3.5 15.7 3.5 9.500A4.5 4.5 0 0 1 12 7.300a4.5 4.5 0 0 1 8.5 2.200c0 6.2-8.5 11-8.5 11z" />,
  bolt: <path d="M13.5 2 4.5 13.500h6L9.5 22l9.5-12h-6.500z" />,
  gem: <path d="M7 4h10l4 6-9 11L3 10z" />,
  sparkle: <path d="M12 2.500c.8 5 3.5 7.7 8.5 8.500v1.500c-5 .8-7.7 3.5-8.5 8.5-.8-5-3.5-7.7-8.5-8.500V11c5-.8 7.7-3.5 8.5-8.500z" />,
};
export type IconName = string;
export function Icon({ name, size = 22, ...rest }: { name: IconName; size?: number } & Omit<SVGProps<SVGSVGElement>, "name">) {
  const solid = name in fill;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false" {...(solid ? { fill: "currentColor" } : { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const })} {...rest}>
      {solid ? fill[name] : (stroke[name] ?? stroke.info)}
    </svg>
  );
}
