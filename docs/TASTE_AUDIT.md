# Taste audit (before)

Scope: every worker, tab and screen outside onboarding. Branch `audit/redesign-2026-10-06`.
Method: screenshots of all 17 worker URLs plus Home, Monitor, Roster, Improve, Handoff, a
conversation trace and a stub page at 1440 and 390 wide, computed-style measurements in the
browser, and a regex scan of the 8,606 lines of product CSS (`discover.css`, `worker-page.css`,
`handoff.css`).

Out of scope: onboarding, and `src/routes/freshservice/*`, which is a replica of another
product's chrome rather than part of Studio.

## The ten most generic or inconsistent things

1. **Two different worker pages.** Resolver uses the legacy layout (`AgentHeader`, `dsc-tabs`,
   4 tabs, 22px title). Concierge and Curator use `WorkerStudio` (its own header, a 28px title,
   6-7 tabs with count pills, its own toast and sheets). Same product, two templates.
2. **No page-title scale.** Page titles are 32px (Home, Crews, Handoff), 28px (workers), 27px
   at line-height 1.55 (Monitor, Improve), 22px (Resolver, Agent Studio) and 18px (trace),
   across 8 implementations. Stub pages are a bare `h1` with no spacing system.
3. **Card titles have no hierarchy.** The same role is 12px, 12.5px, 13px or 15px at weights
   600, 650 or 700. There are 24 distinct card classes with radii of 11, 12 and 16px.
4. **No type scale.** 26 font sizes (10 of them fractional: 10.5, 11.5, 11.8, 12.5, 13.5, 14.5),
   30 line-heights mixing unitless and px, weights 620 and 650, letter-spacing in 17 variants.
   Dew's own font tokens are used 0 times.
5. **Spacing is off the grid.** 44% of 1,007 spacing declarations are off the 4px grid. 14px
   (79), 10px (74) and 18px (38) are among the most common values. Dew spacing tokens: 0 uses.
6. **Depth is noisy.** 32 distinct shadows from 4 different base colours. Every card is bordered,
   and 57% also carry a shadow, so most surfaces read as boxes inside boxes.
   `--dsc-shadow` and `--dsc-shadow-lift` are identical.
7. **Colour is hard-coded and contradictory.** 110 distinct hex values outside any token. There
   are 5 greens (`#0a7a3c`, `#00795c`, `#009272`, `#12a150`, `#15803d`), 5 ambers and a private
   `--wp-*` status palette that duplicates Dew's semantic tokens. Blue is `#2563eb` in some
   places and Dew brand `#003fd2` in others.
8. **Three tab bars and two segmented controls.** `dsc-tab` (workers), `dsc-imp-tabs` (Improve),
   `wp-seg` and `ho-seg` (11 uses between them), and zero Dew Tabs. At 390px the worker tab bar
   wraps onto three rows.
9. **No loading, error or consistent empty states.** There is no skeleton anywhere. Empty states
   exist in six different styles, one is dead code (`logs.empty` is never set), the Logs tab
   renders a blank card when a filter matches nothing, and the Knowledge, SOPs and Apps pages
   say "Drop the next Figma frame here and we'll fill it in."
10. **Phones get the desktop chrome.** At 390px the sidebar rail takes about 70px of the width,
    the worker header spends a third of the row on a large icon so the title wraps to two lines,
    and the metric tiles sit in a 300px column.

## Also noted
- Numbers use `tabular-nums` on 21 selectors and miss others (`.wp-kpi`, `.dsc-home-stat-value`,
  every number in Handoff).
- Hover feedback is missing on about a dozen controls (they snap with no transition).
- Filler and placeholder copy: "Coming soon", "wired up yet", "Drop the next Figma frame here".
- A 2px `box-shadow` pulse and 4 infinite loops keep running when offscreen.

---

# After

Shipped on the same branch, in small commits per category.

- One worker page template (`WorkerPage`) for all three workers. `AgentHeader` is deleted.
- One scale each: 7 font sizes (was 26), 4px spacing grid, radii 4/8/12/16/pill, three elevations
  (flat, raised, overlay) from Dew shadows, and semantic status tokens only.
- Hex outside tokens: 292 down to 10 (the AI gradient and the Slack and Notion brand marks).
- Shared components in `src/components/ui`: `Card`, `Tabs`, `Segmented`, `Badge`, `PageHeader`,
  `Page`, `StatTile`, `EmptyState`, `Skeleton`, `Toast`, `Switch`.
- Product CSS went from about 8.6k to 7.8k lines. 151 em dashes and the filler copy are gone.
- Phones get a 56px top bar instead of the rail, and tab bars scroll instead of wrapping.

## Five weakest points, and what happened

1. **Muted text contrast.** 45 rules used `--color-text-disabled` (3.9:1). Moved to
   `--text-muted` (7.2:1). Fixed.
2. **Roster had no hierarchy.** Every worker was an equal card. Working workers are now large
   tiles, the rest compact rows. Fixed.
3. **Home stat tiles** were bare numbers. Now `StatTile` with tabular numbers. Fixed.
4. **Loading states.** `Skeleton` now covers the Simulations run. Other screens have no async
   loads to cover. Partly addressed.
5. **Bespoke card internals remain** (metric cards, jobs, performance panels, trace cards, about
   14 classes). They share radius, padding and elevation tokens but not the `Card` component.
   Not done.

## Still open
- Resolver and Concierge logs use different list markup, and there is no shared `Table`.
- Onboarding descriptions still use `--color-text-disabled` (out of scope).
- The Freshservice replica is untouched.
