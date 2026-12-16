# Studio layout spec: frames at 1280 to 1920

Measured in the running app (`src/routes/discover/discover.css`), not estimated. All values in px.

## The frame

| Part | Value |
|---|---|
| Page padding | 12 top and bottom, 8 left and right |
| Gap between panes | 8 |
| Pane radius | `--r-card` (Dew card radius), 1px border `--color-boundary-border-mildest` |
| Left navigation, full | 256 wide |
| Left navigation, rail | 72 wide (icons only) |
| Assistant, docked | 400 wide (never below 320) |
| Assistant, overlay | min(400, viewport − 96), 12 from top and bottom, 8 from the right |
| Middle pane | the rest, scrolls on its own |
| Content column | max 1040 wide including padding, centred in the middle pane |
| Content padding | 28 top, 32 sides, 56 bottom |
| Content width after padding | 976 at the widest |

Formula, full nav: middle = viewport − 16 (page padding) − 256 − 8 (one gap) = viewport − 280.
With the assistant docked: middle = viewport − 16 − 256 − 400 − 16 (two gaps) = viewport − 688.
Rail: middle = viewport − 16 − 72 − 8 = viewport − 96.

## Breakpoints

| Width | What changes |
|---|---|
| 1280 and up | Full left navigation (256). Assistant docks beside the middle pane. |
| 1279 and down | Left navigation becomes the 72 rail: labels, section titles, the state names and the user name hide. The assistant stops docking and floats over the middle pane. |
| 900 and down | Content padding drops to 16 top, 16 sides, 32 bottom. Two-column rows stack. |
| 720 and down | Page-level layouts collapse to one column. |

There is no phone navigation yet: the rail stays at every width below 1279.

## Sizes by width (measured)

| Viewport | Left nav | Middle pane | Content column | Content after padding | Assistant |
|---|---|---|---|---|---|
| 1920, assistant closed | 256 | 1640 | 1040 | 976 | none |
| 1920, assistant open | 256 | 1232 | 1040 | 976 | 400 docked |
| 1600, assistant closed | 256 | 1320 | 1040 | 976 | none |
| 1600, assistant open | 256 | 912 | 910 | 846 | 400 docked |
| **1440, assistant closed** | **256** | **1160** | **1040** | **976** | none |
| **1440, assistant open** | **256** | **752** | **750** | **686** | **400 docked** |
| 1366, assistant closed | 256 | 1086 | 1040 | 976 | none |
| 1366, assistant open | 256 | 678 | 676 | 612 | 400 docked |
| 1280, assistant closed | 256 | 1000 | 998 | 934 | none |
| 1280, assistant open | 256 | 592 | 590 | 526 | 400 docked |
| 1240, assistant closed | 72 | 1144 | 1040 | 976 | none |
| 1240, assistant open | 72 | 1144 | 1040 | 976 | 400 floating, left edge at 832 |
| 1024, assistant closed | 72 | 928 | 926 | 862 | none |

The content column is the middle pane minus its 2px border, up to 1040. On Windows add roughly 15 for the scrollbar gutter.

## Cards that depend on width

Cards read their own width, not the window (container queries):

| Card | Changes at |
|---|---|
| Value hero ("What your crew saved") | Panel drops under the figures below about 900 of card width; the two figures stack below about 560 |
| Skyline card | Corner stats move to a row below 560; weekday labels hide below 520 |
| Jobs list (Knowledge Curator) | Metrics and tool columns hide below 760 |

## What to design for

1. **1440 is the reference.** Closed: 256 | 1160. Open: 256 | 752 | 400.
2. **1280 with the assistant open leaves 590 of content.** That is the tightest docked case and it forces stacked cards. Decide whether to keep it, or switch to the floating assistant already used below 1280.
3. **Above 1600 nothing grows.** The content column stays 1040 and the spare width becomes side margin (about 300 each side at 1920). Say so in Figma, or raise the max for wide screens.
4. **Below 1280 the assistant covers content** rather than pushing it, so frame it as an overlay with a backdrop-free shadow.
