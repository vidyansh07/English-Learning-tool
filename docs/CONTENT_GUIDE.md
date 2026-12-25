# Writing content for Kooka

Kooka is a playful daily trainer for client-ready business English. The learner:

- speaks Hindi as a first language, lives and sells in Australia, level about B1 ("I manage, with mistakes");
- sells AI agents and automation, marketing and social media, websites/apps/SaaS, and works with care / NDIS providers;
- gets stuck on a / an / the, on tired words (good, nice, very), on "uh / eh / mm" and unorganised ideas, and on explaining technology and money simply;
- uses English on client calls, on Instagram and video, in email / WhatsApp / proposals, and in investor or partner pitches.

The target model is **clear, modern Australian business English**: warm, direct, short sentences.

## Rules

1. **Answers must be certain.** This app teaches English, so a wrong or debatable answer key is the worst possible bug. If two options could both be right in some reading, change the sentence until only one can be. For every gap, read the sentence with each wrong option and make sure it is really wrong, not only less common.
2. **Australian spelling**: organise, colour, centre, enquiry, program, licence (noun) / license (verb), practise (verb) / practice (noun). Money is in dollars. Dates like 14 March.
3. **Explanations are in plain English a B1 reader understands at once.** One or two short sentences. Talk to "you". No grammar-book terms without a plain meaning beside them.
4. **Real situations, not textbook ones.** Client calls, ad reports, chatbots, booking systems, invoices, reels, rosters. No "The cat sat on the mat".
5. **Vary everything**: names (Australian multicultural: Priya, Liam, Mei, Tom, Aisha, Nikos, Sione, Grace, Dev, Chloe…), industries (clinics, cafés, tradies, gyms, real estate, NDIS providers, online shops, accountants), sentence openings, and the position of the right answer.
6. **Honest business.** Never teach fake urgency, invented testimonials, guaranteed results or hidden fees. Good answers are truthful and specific. Say "in this test" or "for one client" with numbers. Invented companies only: no real brands as customers, and no claims about real companies' prices or performance.
7. **Care / NDIS**: say participant, support worker, provider, family, plan. Respectful, person-first language. Never promise funding, eligibility or clinical results.
8. **Strong words, not fancy words.** Prefer words people really say in Australian meetings. No "utilise", "synergise", "delve", "leverage" as good models (they may appear as things to avoid).
9. **Hindi** is in Devanagari, everyday spoken Hindi (common English loanwords are fine), and must really match the English meaning. Check spelling and gender agreement.
10. Difficulty: 1 = A2, 2 = easy B1, 3 = B1–B2, 4 = B2, 5 = C1. Most items are 2–4.
11. Do not repeat an idea with small changes. A hundred items should feel like a hundred, not ten written ten times.
12. Straight quotes in JSON (`'` and `\"`). Use the en dash `–` only where the schema asks for it or in number ranges.

## Slots (blueprints only)

`{name}` first name · `{role}` with article ("the founder") · `{business}` proper name · `{city}` after "in" · `{service}` plural/uncountable noun phrase after "we build" · `{audience}` plural noun phrase after "we help" · `{problem}` noun phrase after "they struggle with" · `{project}` singular noun phrase with a/an after "we built" · `{solution}` present-tense verb phrase after "it" · `{result}` noun phrase with a number after "the result was" · `{stack}` plain list after "we used" · `{price}` amount after "it costs" · `{vision}` base verb phrase after "we want to" · `{client}` first name.

The learner's own answers are dropped in, so the sentence around a slot must work for **any** answer of that shape. Never put a/an/the before a slot, never put 's after `{project}` or `{service}`, never split a slot. Samples live in `src/content/slots.ts`.

## How to work

- The schema with comments is `src/content/schema.ts`. Extra checks are in `src/content/rules.ts`. Read both, plus `slots.ts` if you write blueprints. **Do not edit any of them.** If a check seems wrong, reword the item.
- Write JSON arrays to `src/content/data/<pack>/<topic>.json`, at most about 25 items a file (12 for long items). Only touch the packs you were given.
- Run `node scripts/check-content.mjs <pack>` after each file, and fix everything it reports.
- Then read your own files once more as a picky English teacher and as a bored learner. Fix what either would complain about.
