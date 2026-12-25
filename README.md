# Kooka

A playful daily trainer for client-ready business English, made for one busy founder: Hindi first language, about B1 English, selling AI, marketing and websites in Australia, also to care (NDIS) providers.

Fifteen minutes a day: a mixed review, one lesson, one weak point, one talk.

## What it does

**Finds where you are stuck.** Every answer and every talk feeds a "stuck radar". It looks for points you keep missing, items that keep slipping away, answers that are right but slow, words you recognise but cannot produce, tired words, filler sounds, lost structure and skills you avoid. Then it says what is wrong, why, and gives one button to fix it.

**Turns your voice into text and a scorecard.** Clarity, words, grammar, fluency and structure, with your own transcript marked up.

**Makes it stick.** Spaced repetition, recall without choices, mixed practice, and Brain Lock, where a script fades away as you learn it by heart.

| Inside | |
|---|---|
| Games | 40, from Article Arena and Word Rain to Tick & Talk and Boss Client |
| Learning path | 12 units, 96 lessons, from "hello" to your vision |
| Speaking blueprints | 138: introductions, projects, features, money, proof, doubts, conclusions, closing, follow-up, vision, reels |
| Words | 240 with synonyms, opposites and strength ladders, 90 swaps for "very …", 42 confusing pairs |
| Grammar | 47 rules with 617 drills, 15 of them only for a / an / the, plus 32 passages |
| Plain-English terms | 120 for AI, web, marketing, money, care and data |
| Accent | 37 sound lessons, 150 stress words, 75 Australian phrases, a voice melody tool |
| Clients | 12 invented clients, 34 scripted calls, and free live role-play with AI |
| More | 300 ready phrases, 32 stories, 84 hooks, 64 internet words, 26 rewrites for four channels, 55 speaking-test tasks |
| Rewards | Ranks won in boss rounds, 56 badges, daily quests, streaks with freezes, a weekly league against practice bots |

All of it feeds about 5,700 different question cards.

Works offline after the first visit, installs on a phone like an app, and is free to use without any account.

## Start

- **Put it online, add AI and sync:** [docs/SETUP.md](docs/SETUP.md)
- **Run it on your computer:** Node 22.18 or newer, then:

```bash
npm install
```

```bash
npm run dev
```

## Honest limits

- The free scorecard knows common slips. It cannot check every sentence, so it never says "client-ready" by itself. The AI coach can.
- Accent checks show which words your browser understood. They are not a phoneme-level or official assessment.
- Browsers often hide "um" and "uh", so filler counts can be too low.
- The Business Speaking Test is Kooka's own practice test, not an official exam.
- Content was written and cross-checked with AI, including a blind test of the answer keys. It has not been checked by a human teacher. If something looks wrong, it may be.

## For developers

Next.js (App Router), React, TypeScript, plain CSS modules. No database is needed: progress lives in the browser and can sync through Supabase.

| Folder | What is there |
|---|---|
| `src/content/data` | All teaching content as JSON. Rules in `schema.ts` and `rules.ts`, writing guide in `docs/CONTENT_GUIDE.md` |
| `src/engine` | Pure logic: exercises, sessions, rating, spaced repetition, stuck radar, speech scoring, offline grammar check |
| `src/store` | Progress, saving and merging between devices |
| `src/components`, `src/app` | Screens. Design rules in `docs/UI_GUIDE.md` |
| `src/server`, `src/app/api` | AI routes and the lock that protects your key |

```bash
npm test
```

```bash
npm run build && npm run test:e2e
```
