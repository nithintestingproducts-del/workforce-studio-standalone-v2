# Workforce Studio: how the layout responds to window width

For developers. Covers the Freshservice frame (the default), the standalone app, and the right-hand panel (Try Concierge, the assistant, pickers, skill details).
Widths for Freshservice were **measured in the running app** at each viewport. The standalone table is read from the CSS. Source of truth: `src/routes/discover/discover.css`, `shell-motion.css`, `fs/fs.css`, `nav/nav.css`, `DiscoverShell.tsx`.

## 1. The parts

| Part | What it is | Freshservice | Standalone |
|---|---|---|---|
| Product rail | Freshservice's own icon rail, far left | 64px wide, full height | not drawn |
| Top bar | Breadcrumb, search, Create, icons | 64px high | not drawn |
| Left navigation | Studio or worker navigation | 240px, shrinking to 200px while a panel is open; 72px rail below 1100px | 256px; 72px rail below 1100px |
| Middle pane | The page. Scrolls inside itself | takes all remaining width | same |
| Right panel | Try Concierge, assistant, pickers, skill details | 340px | 360px |
| Gaps | Between navigation, page and panel | 8px | 8px |

The middle pane's **content** is capped at 1040px and centred. Extra width becomes empty margin, not wider content. Its side padding is 32px, 24px while a panel is open, and 16px at 900px or narrower.

## 2. The three rules

1. **Right panel: column or floating.**
   - Freshservice: **column from 1280px** up; **floats below 1280px**.
   - Standalone: **column from 1416px** up; **floats below 1416px**.
   - As a column it pushes the page over (the page narrows). Floating, it sits over the page, which does not move.
2. **Left navigation: full, or the 72px icon rail.** Full at 1100px and wider; the 72px rail below 1100px. The rail opens over the page (it never pushes it) when hovered or focused ("peek", 240px).
   - **While a panel is open in Freshservice, the navigation gives way first:** the page keeps at least 720px, and the navigation takes what is left, between 200px and 240px (`clamp(200px, 100vw − 1148px, 240px)`).
   - The navigation does **not** collapse to the rail when a panel opens. It stays full width at 1100px and up.
3. **Phones, 640px and narrower:** the Freshservice rail and top bar are hidden, the navigation becomes a 56px bar across the top, the page is full width, and a panel is a full-width sheet.

## 3. The main resolutions (Freshservice frame)

Page = the middle pane's box width. "Open" means a panel is open.

| Window | Panel closed: nav / page | Panel open: nav / page / panel | Panel mode |
|---|---|---|---|
| **1920** | 240 / 1600 | 240 / **1252** / 340 | column |
| **1600** | 240 / 1280 | 240 / **932** / 340 | column |
| 1536 | 240 / 1216 | 240 / 868 / 340 | column |
| **1440** | 240 / 1120 | 240 / **772** / 340 | column |
| **1366** | 240 / 1046 | 218 / **720** / 340 | column |
| **1280** | 240 / 960 | 200 / **652** / 340 | column |
| 1279 | 240 / 959 | 200 / 999 | **floats** over the page |
| 1100 | 240 / 780 | 200 / 820 | floats |
| 1024 | 72 rail / 872 | 72 rail / 872 | floats, 400 wide |
| 768 | 72 rail / 616 | 72 rail / 616 | floats, 400 wide |
| 390 (phone) | 56px top bar / 374 | 374 | full-width sheet |

The 1600 row is calculated from the same rule as its neighbours (page = window − 668 with the panel open); the others were measured.
Rule of thumb for the column modes: **closed: page = window − 320**; **open: page = window − 64 − navigation − 340 − 24**.

### What changes at each width

**1920 and 1600 (wide).** Plenty of room. The panel opens as a column and the page narrows to 1252 / 932. Content is capped at 1040, so at 1920 the page has about 100px of empty margin each side while a panel is open.

**1440.** Panel as a column; page 772.

**1366 (the common laptop).** Closed: navigation 240, page 1046. Open: navigation 218, page 720, panel 340. Nothing floats. 720 is the minimum the page is allowed to reach in this range.

**1280.** The smallest width where the panel is still a column. The navigation has shrunk to its 200px floor, so the page is 652, below the 720 target. This is the one place the "page keeps at least 720px" rule does not hold.

**1279 down to 1100.** The panel floats: fixed, 340 wide, 12px below the top bar, 8px from the right, 12px from the bottom, above the page. The page does not move or shrink. The navigation stays full (200px while a panel is open, 240px otherwise).

**1099 and below (tablet).** The navigation is always the 72px rail. Hover or keyboard focus opens it over the page to 240px. The panel floats, 400 wide, never wider than window − 96px.

**640 and below (phone).** Described in rule 3.

## 4. Standalone (no Freshservice frame), from CSS

| Window | Navigation | Panel |
|---|---|---|
| 1416 and up | 256px | 360px column, page pushed over |
| 1100 to 1415 | 256px | floats over the page, 360px (never wider than window − 96) |
| 641 to 1099 | 72px rail, peek to 256 | floats, up to 400px |
| 640 and below | top bar | full-width sheet |

## 5. Top bar (Freshservice only)

- 64px high. Left: breadcrumb. Right: search, Create, icons, avatar.
- Search width is `clamp(160px, 26vw, 380px)`; at **1280px and narrower** it is `clamp(120px, 16vw, 200px)`, and gaps tighten.
- The breadcrumb truncates before anything else gives way.

## 6. The floating panel, exactly

- `position: fixed; top: calc(12px + 64px); right: 8px; bottom: 12px; z-index: 40`.
- `width: min(340px, 100vw − 96px)` in Freshservice at 1100–1279; 400px at 1099 and below (see "Open questions").
- Enters with a 460ms spring slide from the right; leaves in 300ms. With reduced motion there is no animation.
- Escape closes it and gives focus back to what opened it.

## 7. Behaviour details

- **Motion.** Columns ease in 420ms on an expo curve; labels in the navigation fade over 200ms before they hide. All of it stops with "reduce motion".
- **Rail peek.** Opens after 120ms of the pointer resting, closes 180ms after it leaves. Keyboard focus opens it immediately; Escape or choosing a link closes it. Touch never peeks.
- **Scrolling.** The page scrolls inside the middle pane. The shell is exactly the height of the window and never grows.
- **Deploy page.** Its two-pane layout (the sentence and "What employees see") responds to the width of its own container, not the window. Inside this shell the container is at most 976px, so the preview sits **below** the sentence at every window width.

## 8. Open questions for design

1. **Floating panel width differs:** 340px at 1100–1279 but 400px at 1099 and below. A single width (340) would be simpler.
2. **Page is 652px at 1280 with a panel open,** below the 720px target. Options: drop the panel to floating below 1366 in Freshservice, or let the navigation collapse to the rail at that width. (A version that collapsed the navigation whenever a panel opened was tried and **rejected**: tapping the icons made the left navigation shrink unexpectedly.)
3. **Deploy preview below the sentence at all widths.** If the side-by-side layout is wanted, the Deploy page needs a wider content cap than 1040px.
