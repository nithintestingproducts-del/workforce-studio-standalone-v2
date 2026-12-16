# Sticky tabs guideline

Applies to every worker page (Knowledge Curator, Ticket Resolver, Employee Concierge, and any worker added later). It is built into the shared `Page` component, so a page gets it by passing `tabs`. Do not add a second sticky layer.

## Rules

1. **Stick the tab bar only.** The header (avatar, name, status, actions) scrolls away. Pinning it as well would eat height for no gain; rule 10 shows who the worker is instead.
2. **Compact: tabs 36px tall, plus the 40px worker row.** Labels stay 14px. Targets stay well above the 24px WCAG 2.2 minimum. The unstuck page tabs used 44px; sticky bars should be as short as is still comfortable.
3. **One sticky layer.** The bar sits at `top: 0` of the scroll area (`.dsc-center`). Nothing else may be sticky above it.
4. **Full width of the pane.** The bar bleeds into the pane padding (`--page-pad-x`: 32, 16 below 900), so content never shows beside it.
5. **Near-opaque glass.** 92% surface colour with a 12px blur. Text behind the bar must not stay readable through it. Fallbacks: opaque when blur is unsupported or when the user asks for reduced transparency.
6. **The edge appears only when it is needed.** No shadow at the top of the page. Once content is behind the bar, it gets a hairline and a soft shadow (class `is-stuck`, set from a 1px marker).
7. **No jump, no hide-and-show.** The bar does not collapse, slide away or reappear on scroll direction. Hiding on scroll-down makes people hunt for it.
8. **Keep focus visible.** The scroll area has `scroll-padding-top: 56px`, so a focused control is never fully covered by the bar (WCAG 2.2 SC 2.4.11, Focus Not Obscured).
9. **Motion.** The only animation is the shadow fading in (hover duration). It is removed under `prefers-reduced-motion`.
10. **Say which worker this is, without moving anything.** The tabs keep their place and alignment. Once the header has scrolled away, a slim 40px row appears above them: 24px avatar, name, status, a thin divider, channels (for example Portal, Email), and the page's own actions at the right (Ask AI and Pause, or Go live) one step smaller, so the main actions never scroll out of reach. It fades in over 180ms and rises 8px over 320ms on an exponential ease-out, as the bar pins. The bar reaches up over the header's empty space by the row's height, so the page below never shifts when it pins. While the row is hidden it is `inert`, so nothing in it can take focus or be read out; once it shows it is a labelled group. Below 760px the status and channels drop out; below 640px Ask AI drops out too. No subtitle or level text.
11. **Same behaviour everywhere.** Tab names may differ per worker. Height, position, blur and edge do not.

## Setup progress (workers that are not live)

Under the header actions: one segment per required step, filled as each is done, with the words "2 of 3 ready", or "Ready to go live" in green. The same bar sits beside the buttons in the slim row. The text carries the meaning, never colour alone. Component: `SetupProgress` in `src/components/ui`.

## Header identity line (all workers)

State first, reach second: `● Working | Portal  Email`. The state is the most useful fact, so it leads; a thin divider separates it from the channels. The same order is used in the slim row.

## Where it lives

- `src/components/ui/PageHeader.tsx`: `Page` wraps `tabs` in `StickyTabs`, with an optional `stickyLead` card.
- `src/routes/discover/worker/WorkerPage.tsx`: builds the card from `miniMark`, `name` and `status`.
- `src/components/ui/ui.css`: `.ui-page-tabs`, `.ui-page-marker`, `.ui-page-lead`, `.ui-mini`.
- `src/routes/discover/discover.css`: `--page-pad-x`, `scroll-padding-top` on `.dsc-center`.

## Sources

- [NN/g, Sticky Headers](https://www.nngroup.com/articles/sticky-headers/): a shrinking or sticky header should be quick and smooth and must not disappear, jump or startle the user.
- [Smashing Magazine, Designing Sticky Menus: UX Guidelines](https://www.smashingmagazine.com/2023/05/sticky-menus-ux-guidelines/): sticky menus can hide focusable content and break at high zoom; use `scroll-padding`; keep them compact.
- [WCAG 2.2 SC 2.4.11 Focus Not Obscured (Minimum)](https://tabnav.com/academy/wcag/success-criterion-2.4.11): a focused control may not be fully hidden by a sticky header; `scroll-padding` is the usual fix.

Not verified from the search results: the often-quoted "about a tenth of screen height" and "22% faster" figures. They are not used here.
