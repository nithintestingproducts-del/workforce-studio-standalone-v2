# Studio source export — handoff notes

This archive is a runnable slice of **Freshworks Studio** (the `fw-dew-starter` demo app). It is meant for engineers who do not have access to the original git remote.

## a. Freshworks Dew design system

| Package | Version | How it is installed |
| --- | --- | --- |
| `@freshworks/dew-components` | **1.0.1** | `file:./vendor/@freshworks/dew-components` |
| `@freshworks/dew-styles` | **0.8.1** | `file:./vendor/@freshworks/dew-styles` |
| `@freshworks/dew-theme-generator` | **0.0.8** | `file:./vendor/@freshworks/dew-theme-generator` |
| `@freshworks/dew-mcp-server` | **0.11.3** | `file:./vendor/@freshworks/dew-mcp` (folder name is `dew-mcp`) |

**Installation model:** vendored local packages under `vendor/@freshworks/`, not the public npm registry. The upstream packages normally publish to **GitHub Packages** (`npm.pkg.github.com` under scope `@freshworks`). This export includes those vendored trees so `npm install` works without a registry token.

**Where the code lives:**

- Components (built JS + typings): `vendor/@freshworks/dew-components/dist/` — entry types at `dist/index.d.ts`.
- Styles (CSS tokens): `vendor/@freshworks/dew-styles/dist/`.
- Theme generator: `vendor/@freshworks/dew-theme-generator/dist/`.
- MCP server (optional tooling, not required to run the UI): `vendor/@freshworks/dew-mcp/dist/`.

The app imports Dew in `src/styles/index.css` (`@freshworks/dew-styles/*`, `@freshworks/dew-components/assets/*`) and from `@freshworks/dew-components` in React files.

**Registry `.npmrc`:** A redacted template is included at the zip root. You only need it if you replace `file:` deps with registry installs and have a GitHub PAT with `read:packages`.

---

## b. Five-step Freshworks Studio onboarding (tour)

**Entry route:** `/studio` → `src/routes/onboarding/OnboardingFlow.tsx` (`OnboardingFlow`).

**Welcome (before the five tour steps):** `src/routes/onboarding/WorkersWelcome.tsx` — rendered when `stage === 'welcome'`.

**Tour (five steps):** `src/routes/onboarding/tour/TourFeed.tsx` — step index `0…4` maps to `FEED` in `src/routes/onboarding/tour/model.ts`.

| Step | Feed id | What renders it |
| --- | --- | --- |
| 1 | `crew` | `TourFeed.tsx` — inline `Crew` component (same file) |
| 2 | `watch` | `TourFeed.tsx` → `SectionBody` → `src/routes/onboarding/tour/watch/WatchItWork.tsx` |
| 3 | `tools` | `TourFeed.tsx` → `SectionBody` (tools / SOP / apps UI in `TourFeed.tsx`) |
| 4 | `library` | `TourFeed.tsx` → `SectionBody` (knowledge sharing UI in `TourFeed.tsx`) |
| 5 | `replay` | `TourFeed.tsx` → `SectionBody` (simulate-last-month UI in `TourFeed.tsx`) |

Shared tour chrome (header, progress dots, bottom bar): `src/routes/onboarding/shell/pieces.tsx` + `shell.css`.

**Other stages in `OnboardingFlow` (not in the default “Start with Workplace Concierge” path):** `conversation` → `ConversationStep.tsx`; `workspaces` / `sources` / `ready` are inline in `OnboardingFlow.tsx`. They are wired in code but not reached from the welcome button in the current demo.

---

## c. Dew components used in onboarding

All imports are from **`@freshworks/dew-components`** (vendored package above).

| Dew export | Used in |
| --- | --- |
| `TextButton` | `OnboardingFlow.tsx`, `TourFeed.tsx`, `ConversationStep.tsx`, `MessagePanels.tsx`, `WorkerCard.tsx`, `shell/pieces.tsx` |
| `Checkbox` | `OnboardingFlow.tsx` (workspaces), `WorkerCard.tsx` |
| `Icon` | `TourFeed.tsx`, `shell/pieces.tsx` |

**Not from Dew (custom onboarding UI):** plan/worker cards, progress dots, segmented plan control, connect buttons, and most layout — see `onboarding.css`, `shell/shell.css`, and `shell/pieces.tsx` (`SegmentedControl`, `BottomBar`, `ProgressDots`, etc. are local components, not Dew exports).

---

## d. Routing and step state

**Routing:** React Router v7 (`react-router-dom`). Browser URL paths (no hash). Onboarding is a single route: `/studio` → `OnboardingFlow`. Other product areas live under `/discover/*`, `/freshservice/*`, and `/` (legacy overview). See `src/App.tsx`.

**Onboarding step state:**

- **Top-level stage:** `useState<Stage>` in `OnboardingFlow.tsx` (`welcome` \| `tour` \| `conversation` \| `workspaces` \| `sources` \| `ready`). Not synced to the URL.
- **Tour sub-steps (five):** `useState` for `step` / `reached` in `TourFeed.tsx`. Footer navigation in `shell/pieces.tsx` (`BottomBar`, `ProgressDots`).
- **Discover “home mode” (pre vs live):** in-memory React state in `DiscoverShell.tsx` (`homeState`); changing mode resets demo flags — not persisted unless you add storage.

No global onboarding store or context provider.

---

## e. Commands

From the archive root (where `package.json` lives):

```sh
npm install
npm run dev
```

Dev server defaults to Vite (`http://localhost:5173` unless the port is taken).

```sh
npm run build
npm run preview
npm test
```

Requires **Node.js** compatible with Vite 6 and **React 18** (see `package.json`).

---

## f. Gotchas

**Environment variables:** The demo does not require `.env` files for local run. Code uses `import.meta.env.DEV` only for dev-only warnings in a few discover helpers (`hoursFreed.ts`, `overviewVisual.ts`). No secret env var names are used in `src/`.

**Mock / static data:**

- Onboarding copy and lists: `src/routes/onboarding/data.ts`, `src/routes/onboarding/tour/model.ts`, `src/routes/onboarding/tour/watch/stories.ts`.
- Discover shell demo state: `src/routes/discover/home/studio.ts`, `src/routes/discover/home/improve.ts`, `src/routes/discover/monitor/data.ts`, `src/routes/discover/handoff/data.ts`, worker mocks under `src/routes/discover/worker/page/mocks/`.

**Feature flags:** None in code; behavior is driven by local React state and hard-coded demo data.

**Tailwind:** v4 via `@tailwindcss/vite` in `vite.config.ts` — no separate `postcss.config` in this repo.

**Paths with spaces:** If your checkout path contains spaces, quote paths in shell commands.

**Build source maps:** `vite.config.ts` sets `build.sourcemap: true` (production builds emit source maps).

**What this zip intentionally omits:** `node_modules`, `.git`, root `dist/`, `.env*`, and GitHub Actions / Cursor config. **`vendor/@freshworks/` is included** so Dew `file:` dependencies resolve; do not delete it before `npm install`.
