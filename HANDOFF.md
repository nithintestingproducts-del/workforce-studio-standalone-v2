# Freshworks Studio: source handoff

React 18 + Vite 6 + TypeScript. The Dew design system is vendored under `vendor/` and installed with `file:` deps, so no registry token is needed.

```sh
npm install
npx vite --port 4174     # open http://localhost:4174
npx tsc --noEmit         # typecheck
npx vitest run src       # tests (one vendored Dew theme-generator test always fails; ignore it)
npx vite build
```

- Do not delete `vendor/`.
- Studio lives in `src/routes/discover/`. Jobs and skills: `jobs/`. Knowledge: `knowledge/`. Connectors: `tools/`.
- The demo pill at the bottom right switches Setup, Live and Issue. State resets on reload.
- Conventions are in `CLAUDE.md`. Use Dew components and tokens only, and no em-dashes in copy.

## Where the work stands: Procedures (Future state)

The demo card (bottom right) has a **Version** switch; the prototype opens in **Development** and you switch to **Future state** from the card. **Development** is the existing Studio, unchanged, and the default. **Future state** (what ships after February) replaces the Jobs tab with **Procedures**, adds a full-page SOP editor and a floating Assistant button. Procedures-only: Future state also adds a layout switch (grouped by job, or flat) on the Procedures page.

- Code: `src/routes/discover/procedures/` (self-contained, CSS prefix `pr-`). Routes are in `src/App.tsx`: `agents/:agentId/procedures/new` and `.../procedures/:procedureId/edit`. The editor hides the left nav and shows breadcrumbs (a full-page gate in `DiscoverShell.tsx`, same as Reports).
- Flow: Procedures page, then New procedure (blank page, Figma 501:5692), then Generate, then the editor (Figma 501:6096). The `/` menu, Insert and Formatting bar, and if / else block are in `editor/`.
- Assistant (right pane, "Assistant", Freddy as the voice) is in `assistant/`. **The planner is scripted, not a live model**: it builds from keywords and asks a question when the request is vague. Try and the Assistant never share the right column.
- Default procedures are derived from each worker's existing jobs; custom ones persist in localStorage (`studio-procedures-v1`). Nothing is sent to a server.
- Not built on purpose: "Collect input", the Figma "Workflow" pill, an Assistant Settings or Digit tab.
- Open: the Agent Studio terminology list (Drives, Spaces, Sites naming) for the "folders" copy sweep; no unit tests yet for the Procedures module.
- Product context and the skills-sheet rules are in `docs/context/`. The product proposal is in `docs/procedures-proposal/`.
- Checks: `npx tsc --noEmit` and `npx vitest run src/routes src/lib` both pass.
