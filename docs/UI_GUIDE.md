# Building screens for Kooka

**Who it is for.** One busy founder with B1 English who practises 15 minutes a day, mostly on a phone. Bright and playful, honest but kind. The app must never feel like school or like a dashboard template.

**The idea.** Six Australian animals coach you. Everything a coach says sits in a speech bubble, because this is an app about speaking. Colours come from the bush: lagoon (main action), wattle (energy), gum (right), bottlebrush (wrong), jacaranda (words), reef (listening).

## Use what exists
- `@/components/ui`: Button, LinkButton, IconButton, Card, Bubble, Bar, Chip, ChipButton, Stars, Field, TextArea, Toggle, Segmented, Sheet, Empty, Skeleton, Notice, PageHead, SayButton, SaveButton, Hindi, Icon, `tone(colour)`. Icon names are in `ui/icons.tsx`.
- `@/components/art/Animal`, `CoachSays`, `Celebrate`. `@/components/talk/TalkBox`, `Scorecard` (`useScoreTalk`, `ScoreRing`), `TalkTask`.
- `@/components/games/GameFrame` (GameTop, GameIntro, GameResult), `games/contract.ts` (GameProps), `exercise/contract.ts`.
- Data: `@/store/store` (useStore actions, useData, useReady, useSettings, useProfile, useNow), `@/lib/useMakers` (useMakers, newSession), `@/content/load` (loadPack in the browser), engine functions in `@/engine/*`. Read these files before you write; do not write a second version of something that exists.
- Global classes in `src/app/globals.css`: stack, stack-s, stack-l, row, row-wrap, between, grid, grow, center, muted, small, num, sr. Tokens only (`var(--…)`): no hard-coded colours, so dark mode works by itself.
- Styles for one feature go in a CSS module next to it. Do not edit globals.css, ui/, store/, engine/, content/ or another builder's files. If you need a change there, say so in your report and work around it.

## Rules
1. **Phone first**: 390 px wide, one hand, nothing scrolls sideways, touch targets at least 44 px, main button near the thumb. Then make 1280 px good on purpose, not just stretched.
2. **Server and client**: library pages are server components that import `@/content/generated/<pack>.json` directly and use `generateStaticParams` with `dynamicParams = false`; interactive parts are small client components. In Next 16 `params` and `searchParams` are Promises. Next's own docs are in `node_modules/next/dist/docs/`. Give every page a `metadata` title. `useSearchParams` needs a Suspense boundary.
3. **Before saved progress loads** (`useReady()` false) show Skeleton, never zeros or a flash of the wrong state.
4. **No mic, no sound, no AI, no internet**: every screen must still make sense. Respect `settings.noMic`, `noAudio`, `timers`, `hindi`. AI is optional everywhere.
5. **Words on screen** are for a B1 reader: short, active, specific. Say what happens. Buttons say what they do and keep the same name through the flow. Sentence case. Australian spelling. No exclamation-mark cheering in every line, no jokes about mistakes, no emoji, no "→" arrows or "·" chains inside text. Mistake messages say what to do next. Honest claims only: speech scores are estimates from the browser's speech-to-text, not an official or phoneme-level assessment.
6. **Access**: real buttons, links, labels and headings in order; visible focus; state never shown by colour alone; `aria-live="polite"` for results; animations short and pointless ones removed (reduced motion is handled globally for CSS; check it for JS animation).
7. **Pretty, on purpose**: one strong idea per screen, generous type, varied layouts. Avoid: a grid of identical icon cards everywhere, tiny uppercase labels above headings, gradients as decoration, a coloured left border on cards, everything centred.
8. **Clean up** timers, speech, listeners and rAF on unmount. React strict mode runs effects twice in development.
9. Keep files readable: split a component when it passes about 250 lines. Comments only where the reason is not obvious.

## Check your work
A shared dev server already runs on port 3000. Do not start, stop or restart it, and do not run `next build` (it would fight the dev server). Other builders are working at the same time, so ignore errors in files that are not yours.
- Types: `npx tsc --noEmit | grep <your files>`
- Look at it: `node scripts/shot.mjs /path /tmp/claude-0/s/225236699093/scratchpad/<you>-name.png [--desktop] [--dark] [--fresh|--new] [--full] [--do "js"]`, then open the picture with Read and fix what looks wrong. Do this for phone, desktop and dark. The script also prints console errors and sideways scroll.
- Play it: write a short Playwright script in the scratchpad (import from `/home/user/English-Learning-tool/node_modules/@playwright/test/index.mjs`) that plays your feature from start to finish by touch size and by keyboard, including wrong answers, leaving in the middle and playing again. Close every browser you open.
- Do not commit. Do not install packages.
