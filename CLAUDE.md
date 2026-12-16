# Freshworks Studio (fw-dew-starter)

React 18 + Vite 6 + Tailwind v4 + TypeScript demo app. UI is built on the Freshworks **Dew** design system, vendored under `vendor/@freshworks/` and installed with `file:` deps, so `npm install` needs no registry token.

## Run
```sh
npm install
npx vite --port 5190   # onboarding is at /studio
npx tsc --noEmit       # typecheck
npx vitest run src/routes   # onboarding tests (plain `npm test` also runs a vendored Dew test that is already broken)
```

## Where things are
- Onboarding: `src/routes/onboarding/`. Route `/studio` renders `OnboardingFlow.tsx`.
  - Welcome: `WorkersWelcome.tsx`. Five-step tour: `tour/TourFeed.tsx`, steps defined in `tour/model.ts` (`FEED`).
  - Step 2 ("watch"): `tour/watch/`. Shared chrome (header, dots, bottom bar): `shell/pieces.tsx` + `shell/shell.css`.
  - Copy and mock data: `data.ts`, `tour/model.ts`, `tour/watch/stories.ts`.
- The tour step is in the URL: `/studio` is the welcome, `/studio/:step` is a tour step (`crew`, `watch`, `tools`, `library`, `replay`). `TourFeed` reads it with `useParams`, so Back works and steps are linkable. `reached` is still local state.
- Motion: `src/routes/onboarding/motion.ts` holds the easing, durations and presets. Import `useReducedMotion` from there. Shared pieces live in `shell/`: `Switch` (spring toggle), `Sheet` (side sheet with Escape, focus trap and focus return), `Reveal` (`Stagger`/`Item`), `AnimatedNumber`.
- Watch step: one stage, `tour/watch/RelayMap.tsx` (ticket travels on an arc) beside the thread. Pacing helpers (`dwellMs`, `timeSkipLabel`, `TRAVEL_MS`) are in `watch/derive.ts` and tested in `pacing.test.ts`. Keep `derive.ts` exports and `derive.test.ts` passing.

## Conventions
- Use Dew components from `@freshworks/dew-components` where one exists (it ships `Toggle`, `Tooltip`, `SegmentedTabs`, `Badge`, `Select`, `Avatar`, `Wizard`, and more). Check `vendor/@freshworks/dew-components/dist/lib/components/` before hand-rolling a control.
- Styles use Dew tokens (`var(--color-text-primary)`, `--color-fill-*`, `--color-boundary-*`), not raw hex. Radii: `--onb-radius-card` (14px) and `--onb-radius-control` (10px), defined on `.onb-shell`. Font stays Dew's Inter.
- Hover styles go inside `@media (hover: hover) and (pointer: fine)`. Press feedback is `scale(0.97-0.99)` on `:active`.
- Motion must respect `prefers-reduced-motion`. Only animate `transform` and `opacity`.
- No em-dashes in user-facing copy.

## Notes
- Git: `Baseline: export as received` is the untouched export. Diff against it with `git diff 4043280`.
- A pristine copy of the export also exists outside the repo (scratchpad `studio-source-export.BACKUP`).
- Do not delete `vendor/`. Never commit `.env*` or tokens (`.npmrc` is redacted in this export).
- The dev server must be started from a shell that `cd`s into this folder first, because macOS blocks some tools from using `~/Documents` as a working directory.
