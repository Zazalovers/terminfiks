# ReklamFiks: instructions for Claude Code

ReklamFiks is an ad studio for one seller who makes finished ads for small local shops in Switzerland, Kosovo and North Macedonia. It is a **separate product** in the TerminFiks repository. Nothing in here may change TerminFiks, and the TerminFiks rule "no AI" stays valid over there.

**Read `docs/` before you change anything:** `business.md` (who pays for what), `rules.md` (rules A1–A15, implement them exactly), `stack.md` and `data-model.md` (update both when you change them). The colours, fonts and tone come from `../docs/brand-book.md`.

## Layout

```
package.json              start, build and test both sides
Dockerfile                one container for everything
frontend/src/ads/         the ad engine: designs, texts, fact check, files (no React, no server)
frontend/src/pages/       landing page and the owner's private page
frontend/src/studio/      the studio (login)
frontend/dev/             ad sheet for looking at designs: /dev/sheet.html?brief=barber&format=story
backend/ReklamFiks.Api/   Endpoints, Rules, Ai, Data, Models, Migrations
backend/ReklamFiks.Tests/ tests against the real server
```

## Commands

```
npm run dev                     # API on 5081, web on 5174
npm test                        # front end and back end
npm run lint
npm run migration:add -- Name   # after a change in Models/
```

## Non-negotiables

- **Facts only (A1).** No number, price or claim in an ad that isn't in the shop's details. Applies to built-in texts, to the AI and to new designs.
- **The server guards the clean files (A6).** Never hand out or link a `Final` file of an unpaid pack.
- **No bulk messages, bots or scraping (A5)**, no AI people and no invented reviews (A2).
- **The AI key stays on the server.** Never put it into the front end, a log or a commit.
- **Texts:** the app's own words are in `*.copy.ts`, the WhatsApp messages in `lib/messages.ts`, the built-in ad texts in `ads/copybank.ts`. Albanian first. The studio speaks Albanian and German, everything a shop sees also English. Informal "ti" and "du", short sentences. Swiss spelling: "ss", never "ß".
- **New design:** draw it in `ads/draw/`, add it to `DESIGNS` in `ads/types.ts`, and look at it in all three formats with a long shop name, Albanian letters (ë, ç) and no price.
- **Mobile first:** every main action takes at most 2 taps and works at 320 px.
- **Data:** UTC, integer cents with a currency (A12). `storage/` and `.env` are never committed.
