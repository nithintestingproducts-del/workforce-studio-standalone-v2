# Start here: Freshworks Studio, handed over for Syed

React 18, Vite 6, TypeScript. The Dew design system is vendored in `vendor/` and installed with `file:` dependencies, so **no registry token is needed**. Do not delete `vendor/`. `.npmrc` holds a placeholder, not a real token.

```sh
npm install
npx vite --port 5190      # open http://localhost:5190/discover/overview
npx tsc --noEmit          # typecheck, expected clean
npx vitest run src/routes src/components src/lib src/prototype   # 1,355 tests, expected all passing
npx vite build            # production build into dist/
```

Read `CLAUDE.md` first: Dew components and tokens only, no em-dashes in copy, hover styles inside `@media (hover: hover) and (pointer: fine)`, motion respects reduced motion.

## The demo card (bottom right)
Switches Setup, Live and Issue, Environment, Version (Development or Future state) and the summary style. Its choices are saved in the browser (localStorage), so **an old saved state can look wrong or break a newer build**. If something looks odd, run `localStorage.clear()` in the console and reload. The app also has a crash screen with a "Reset the demo" button (`src/components/AppErrorBoundary.tsx`).

## Where things are
- Studio: `src/routes/discover/`. Left navigation: `nav/` (Studio sidebar, worker sidebar, the demo card in `StateCard.tsx`).
- A digit's live Overview: `worker/live/overview9/` (always the combined "Capacity created" card now; "Separate cards" was removed).
- Improve (the designer's page, our edits): `src/prototype/routes/discover/pages/ImproveV1.tsx` (rows and grid), `WorkflowInsightPage.tsx` (the detail page), `InsightTiles.tsx` (the same card used inside Automation Architect), data and store in `improve/workflows/`.
- Procedures and the SOP editor (Future state version): `src/routes/discover/procedures/`. The slash menu is `editor/InsertMenu.tsx`; a tag is made by `tok()` in `model.ts`.
- Knowledge: `knowledge/`. Logs: `logs/`. Value and Monitor: `value/`, and `src/prototype/routes/discover/monitor/`.
- The prototype's styles are scoped under `.proto` (see `ProtoScope`). A rule written for it only applies inside that wrapper.

## What changed most recently
- Designer's build merged (Value, Monitor, Service Quality, Improve). Service Quality is now exactly the designer's folder.
- Improve: grid and rows share one card (type tile, headline, "tickets | saves X h a month", Review). The grid card is 16 px padded. The same card appears in Automation Architect's Recommendations and live Overview.
- Detail page follows the new insight-fix framework (pinned header, section rail, Dismiss modal).
- Procedures: rows page with Dew tabs; SOP editor with only three tag types (Knowledge, Connectors, Freshservice); tags are tinted chips with logos; tapping a tag edits it with Save; If / else uses a condition box and a single rail.
- Knowledge Curator: the IT workspace is built in and read only.
- Left navigation: six digits, grey or green status dots.
- Logs: pagination (10 a page), empty states, no Title column.

## Open items
- Status styling: the navigation dot (6 px), the worker card pill (a 12 px ring, about 10 px visible) and the Overview "Live, running" line are three different styles. A plan to unify them with the Dew green Tag was agreed in principle, not built.
- Studio navigation reads "live" from deployed state while a digit's pages read it from the demo switch; in the Live demo they can disagree.
- Rows view does not have the 16 px card tightening (grid only).
- The designer's rubric builder and other prototype files still use native controls in places.
- Nothing has been committed since the last Git commit; 111 files are changed in the working tree. Commit and push to `DW-Pre-deploy` when ready (remote: freshworks-ux/Digits-Design-Delivery). Never commit `.env*` or tokens.

## Deploy Genie build
```sh
npx vite build
cd dist && cp index.html 404.html && printf '/*  /index.html  200\n' > _redirects
zip -qr ../studio-deploygenie-vNN.zip index.html 404.html _redirects assets -x "*.map"
```
