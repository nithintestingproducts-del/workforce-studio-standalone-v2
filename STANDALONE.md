# Standalone Workforce Studio

This is the Freshworks Studio prototype (branch future-state) with the standalone Workforce Studio added under `src/standalone/`.
The Dew design system is vendored in `vendor/`, including its built `dist/` folders, so `npm install` needs no registry token.

## Run

```sh
npm install
npx vite --port 5190
# open http://localhost:5190/standalone/home
npx tsc --noEmit                               # typecheck
npx vitest run src/standalone src/App.test.ts  # standalone tests
```

## Preview build (the hosted link)

```sh
npx vite build --config vite.preview.config.ts   # writes /tmp/sa-preview; entry src/standalone/preview.tsx
```

## Where things are

- `src/standalone/StandaloneApp.tsx`: routes under `/standalone` (Home, Approvals, Integrations, Digits, Automations, Chat).
- `src/standalone/Shell.tsx`: Studio's sidebar and page card, New chat, Settings dialog, the right-hand chat and details panes.
- `pages/Home.tsx`: the setup steps; `pages/Integrations.tsx` and `integrations/`: Integrations; `pages/Digits.tsx`: Digits.
- `ui/MiniCard.tsx`: the shared card (AI Agent Studio agents grid style).
- `SettingsDialog.tsx`: Settings as a dialog.
- The only change outside `src/standalone/` is two lines in `src/App.tsx` (import and the `/standalone/*` route).

All names, numbers and results are example data.
