# Motion audit

Branch `audit/redesign-2026-10-06`. Scope: every worker, tab and screen outside onboarding
(onboarding keeps its own `motion`-based system in `src/routes/onboarding/motion.ts`) and the
Freshservice replica.

Single source of tokens: `src/styles/motion.css`.

| Token | Value | Use |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | everything that enters, exits or responds |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | things that move on screen (tab indicator) |
| `--dur-press` / `--dur-hover` | 120ms / 160ms | press feedback, hover, small fades |
| `--dur-fade` / `--dur-exit` | 120ms / 160ms | reduced-motion fade, exits |
| `--dur-panel` / `--dur-enter` | 240ms / 280ms | tab and panel, page enter |
| `--dist-enter` / `--dist-slide` | 8px / 24px | entrances, assistant slide |
| `--stagger` | 48ms | first load only |
| `--scale-from` | 0.96 | menus, dialogs, pop-ins (never `scale(0)`) |

Nothing is over 400ms, and no UI uses `ease` or `linear`. The only `linear` is the shimmer, which
is constant motion.

## Before: what was found

| Animation | Property | Duration | Easing | Problem |
| --- | --- | --- | --- | --- |
| Page enter (`dsc-reveal`) | opacity, translateY | 450-600ms | default `ease` | too long, default easing |
| Monitor pulse | `box-shadow` | 1.8s loop | `ease-out` | paints every frame, ran offscreen |
| Crew live dot | `box-shadow` | loop | `ease` | same |
| 4 infinite loops | various | n/a | n/a | kept running offscreen |
| `useCountUp` | number | up to 900ms | n/a | over 400ms |
| Worker tab underline | border colour | none | none | snapped, no direction |
| Segmented controls (`wp-seg`, `ho-seg`) | background | none | none | snapped |
| Toggle switches (`wp-sw`, `ho-sw`) | `left` | 200ms | `ease` | animated a layout property |
| Assistant panel | none | 0 | n/a | appeared and vanished |
| Menus, dialogs | none | 0 | n/a | appeared with no origin |
| Card hover | `box-shadow` | 150-250ms | `ease` | animated a shadow, 32 distinct shadows |
| Buttons | none | n/a | n/a | no `:active` feedback |
| Skeletons | none existed | n/a | n/a | no loading state |
| Reduced motion | partial | n/a | n/a | slides kept sliding, loops kept looping |

## After

| Animation | Property | Duration | Easing | Interruptible |
| --- | --- | --- | --- | --- |
| Page enter (`m-enter`, keyed per route) | opacity, translateY(8px) | 280ms | ease-out | restarts on route change |
| Worker tab panel (`m-panel`) | opacity, translateX(±8px) by direction | 240ms | ease-out | yes |
| Tab and segmented indicator | transform (translate + scaleX) | 240ms | ease-in-out | yes (CSS transition) |
| First-load stagger (`m-stagger`) | opacity, translateY(8px) | 280ms, 48ms steps | ease-out | n/a, once |
| Button press | `scale` 0.97 | 120ms | ease-out | yes |
| Card hover lift | transform -2px, shadow layer opacity | 160ms | ease-out | yes; `(hover: hover)` only |
| Switch thumb | transform | 160ms | ease-out | yes |
| Skeleton shimmer | transform | 1.4s loop | linear | paused offscreen; off under reduced motion |
| Menus (`ho-list`, stage select) | opacity, scale from 0.96, origin-aware | 160ms | ease-out | open only |
| Dialogs | opacity, scale from 0.96, then `display` | 240 in / 160 out | ease-out | yes (transition) |
| Assistant panel | opacity, translateX(8px) | 280 in / 160 out | ease-out | exit via `useExitDelay` |
| Toast | opacity, translateY(8px) | 280 in / 160 out | ease-out | exit via `useExitDelay` |
| Highlight ring (`wp-flash`) | opacity of a `::after` layer | 1.2s | ease-out | n/a |
| Monitor pulse, live dots | transform, opacity | loop | ease-out | paused offscreen |
| Count-up | number | at most 400ms | ease-out | n/a |

### Reduced motion
Slides, staggers, pops, panels, menus and dialogs become a 120ms opacity fade. Shimmer, pulses
and loops stop. Smooth scrolling turns off. Hover lift and press scale are removed. Verified by
lifting every `prefers-reduced-motion` rule out of its media block and reading computed styles:
`.m-enter` and `.m-panel` resolve to `m-fade 0.12s`, loops resolve to `none`.

## Five weakest details found in review

1. **Dialogs closed instantly** while opening in 240ms. Fixed: transition with `allow-discrete`,
   opens in about 200ms and closes in about 160ms, then `display: none` (sampled in the browser).
2. **The highlight ring snapped off** (`box-shadow` swapped on and off). Fixed: a pseudo-element
   layer that fades out over 1.2s.
3. **Menus close instantly.** Deliberate: they open 160ms and close with no exit, which is the
   faster path for something used often. Not changed.
4. **Page switch has an enter but no exit.** Deliberate: an exit would add 160ms of dead time to
   every navigation. Not changed.
5. **Native `<dialog>` exit depends on `allow-discrete`** (Chrome 117+, Safari 17.4+, Firefox 129+).
   Older browsers still work, without the exit.

## Verification
- Keyboard-only: tab order is sidebar, nav, worker header, tabs, content. All 14 stops sampled show
  `:focus-visible` with a visible ring (box-shadow, since `outline` is `none`).
- 390 wide, 16 routes in a fresh tab: no console errors, no page-level horizontal scroll.
- Reduced motion: emulated as described above (the OS setting cannot be toggled from here).

## Caveat
The embedded browser pane can report `visibilityState: hidden`, which throttles
`requestAnimationFrame`. CSS animations still run, so every claim above is from CSS, but
`motion`-driven (onboarding) transitions can only be timed when the pane is visible.
