# Improve page handoff

Written for: another agent or developer who has the same repo and needs to pick up the Improve work.

Route: `/discover/improve` (list) and `/discover/improve/:id` (detail). Run with `npx vite --port 5173`. Check with `npx tsc --noEmit` and `npx vitest run src/routes` (952 tests pass at the time of writing).

## What Improve is

Ambient workers recommend changes so the other digital workers can do more. Automation Architect (`aa`) recommends workflows. Knowledge Curator (`kc`) recommends articles. The target workers are Hardware Handler, Software Handler, Ticket Resolver and Service Copilot.

## Files (all under `src/prototype/routes/discover/`)

- `pages/ImprovePage.tsx`: the list page. Header, "Recommended by" segment, scorecard, tabs (Open, Tracking, Dismissed, History), `Row` and `Tile` (card) components, `Source` meta line, Reset button (portal, inline styles), Toast with Undo.
- `pages/WorkflowInsightPage.tsx`: the detail page.
- `improve/workflows/DismissModal.tsx`: the "Why are you dismissing this recommendation?" modal, used by the list and the detail page.
- `improve/workflows/data.ts`: insights (O13 to O18, K1 to K3, L1 to L3, figma) and helpers (`hoursOf`, `range`, `waitLabel`, `finderOf`, `FINDER_*`, `WORKER_SHORT`, `ticketUrl`). Each insight has `problem` (the headline), `title` (the fix), `short`, `insight` (the longer problem text), `perMonth`, `mins`, `waitHours`, `sop`, `tickets`.
- `improve/workflows/store.ts`: localStorage store, key `improve.workflows.v1`. Seed data, star ("Saved"), read, dismiss, restore, create, `resetDemo`.
- `improve/workflows/Scorecard.tsx`: three KPI tiles (Time won back, Waiting for you or On its way, Still on the table). Follows the "Recommended by" filter.
- `improve/workflows/SopCard.tsx` and `nl.ts`: step cards and the natural-language editor ("ask the manager to approve before step 3").
- `improve/workflows/workflows.css`: all styles. New `wfx-*` blocks are appended at the end. Later blocks override earlier ones, so add new rules at the bottom. Several older rules higher up are dead or overridden (see "Cleanup").
- `src/routes/workflow-automator/WorkflowAutomatorHome.tsx`: skips article insights in the AI workflow list.

Prototype CSS is scoped under `.proto`, so anything portaled to `document.body` loses styles. The Reset button uses inline styles for that reason. `DismissModal` portals to `document.body` inside a `<div className="proto">` wrapper so the scoped CSS still applies.

## Current design (what is built)

### List page, rows and cards
- Headline is the problem (`insight.problem`), for example "Laptop and mobile requests wait 160 h". The fix name is not shown on the list.
- One meta line under the headline: "N tickets a month | saves X h a month". A light grey pipe (`.wfx-pipe`) separates the two parts. The hours (`.wfx-hrs`) are regular weight and the same grey as the line, and turn Dew success green on row or card hover.
- Left: a grey kind tile (workflow or article icon) with the recommender logo (AA or KC) on its corner. One tooltip on the logo: "X suggests a new workflow for Y".
- Primary action: Dew `TextButton` variant primary, label "Review" (was "Open"). It navigates with `useNavigate`.
- Save and Dismiss: a grouped `.wfx-quick` block. The star ("Save for later", "Saved" once set) and the text "Dismiss" show on hover only; a saved item keeps its star visible. Dismiss is Dew `TextButton` variant link, forced to near-black (`--color-boundary-border-boldest`) with `!important` over Dew's link blue.
- Rows: quick group sits before the Review button at the right edge. Cards: Review on the left of the foot, star and Dismiss at the right of the same row.
- Unread dot after the headline (click toggles read and unread). View switch (rows or cards) on the Open tab only, stored in localStorage `improve.view`. Tracking and Dismissed always use rows.
- Filter chip is "Saved" (was "To do").
- Dismiss opens `DismissModal` with three reasons ("Already have this", "Suggested fix is wrong", "Not relevant right now"), a Dew destructive "Dismiss recommendation" button and a secondary "Go back". Escape or clicking outside closes it. After dismissing from the list an Undo toast shows for 6 seconds.
- Scorecard tiles: white with a thin outline. Colour is only in the label and number. Titles are sentence case ("Time won back", "On its way", "Still on the table"), not all caps.
- The visible "Recommended by" label is removed. The segment keeps `aria-label="Recommended by"`.

### Detail page (`/discover/improve/:id`)
- Whole heading is pinned (sticky): back link, title (the problem), and Dew buttons "Save for later" / "Saved", "Dismiss", "Create workflow" (or "Create article"). When scrolled, it shrinks to the title and buttons, with the back link hidden. A thin divider sits under the header at all times. The pin state comes from an `IntersectionObserver` on a sentinel element (`.wfx-sentinel`).
- The status pill (Drafting, Draft ready, Published) shows under the title only when the insight is no longer open. The old "Suggested workflow: ..." header line was removed. The fix name is the tooltip on the Create button and the heading in the Suggested workflow section.
- Body is a section rail: label and hint in a left column (170px), content on the right. Sections:
  1. Problem: lead sentence (`insight.insight`), then two numbers (median wait, tickets a month).
  2. What you get (or Last 7 days once published): one bordered strip with "54-81 h saved a month" (green, with a "how is this calculated" tooltip) and "30-45 min saved on each ticket".
  3. Suggested workflow: fix name as an 18px heading on the right, the lead line, the step cards with coloured kind tags (Check blue, Approval amber, Action purple, Message green, using Dew tokens), the "Edit in your own words" box, and the footer (create note, drafting progress, draft ready, or published).
  4. Evidence: three ticket chips, "Seen in N tickets a month", and "View all tickets" to expand.
- Last line of the page: the two small logos (recommender, arrow, worker) and "Suggested by Automation Architect for Hardware Handler · Found 21 Nov", with a divider above it and a tooltip.
- Heading ink is Dew's darkest neutral (`--wfx-ink`, from `--color-boundary-border-boldest`), set on `.wfx-detail`.
- Buttons use Dew `TextButton` (variants primary, secondary, link, destructive). Dew only has sizes `default` and `mini`; default is used everywhere.

### Dismiss and Save wording
- "Add to to do" / "To do" were renamed to "Save for later" / "Saved" everywhere (buttons, tooltips, aria labels, the filter chip, the empty message).

## Decisions and ideas not done

- Drop the rows/cards switch (proposed, not approved).
- Show "Recommended by" only when more than one worker has recommendations (proposed, not approved).
- One-line step details under each step and a "who does it" label (shown in an artifact, not built because the data has only short step sentences).
- Median wait ("160 h median wait") in the list meta line was tried and reverted.
- Grey-to-colour hover on the logo and tile was tried and reverted. Today the logo is the grey badge in the data-driven tile; only the hours turn green on hover.

## Reviewer feedback status

1. Lead with the problem: done (headline is the problem on list and detail).
2. Fewer icons, order problem then size then click: mostly done (tile with one logo badge, meta line, Review). The row still shows tile, dot, star and button.
3. Nested navigation is busy: not addressed (Recommended by, scorecard, tabs, rows/cards switch are all still there).
4. Detail CTAs higher and persistent: done (pinned header with Create).

## Cleanup (dead or overridden CSS)

- `.wfx-found-l`, the old `.wfx-val b` hover rule and the old per-row reason strip styles (`.wfx-why`, `.wfx-chipbtn` are still used elsewhere, check before deleting).
- Older scorecard tile rules in `workflows.css` that the "Scorecard tiles: white with a thin outline" block overrides.
- `.wfx-stickbar` and `.wfx-stickwrap` (the slim bar from the earlier detail concept) are no longer rendered.

## Next steps

1. Decide on the rows/cards switch and the conditional "Recommended by".
2. Replace `ticketUrl` (placeholder) in `data.ts` with the real ticket link.
3. Review the `problem` headlines and `insight` text for all 14 insights (the headlines were written for the prototype).
4. Check dark mode and phone width on the list and detail pages (not checked).
5. Look at the unexplained console 404 that shows up in some runs (not reproducible on Improve alone).

## Artifacts (design previews, private to the owner)

- Rows and detail options: https://claude.ai/artifact/CbNG1NLsGM94VHBGmk1bxC
- Card icon options: https://claude.ai/artifact/NPAZBkCrUw3a3fbCYYrgcc
- List icon options: https://claude.ai/artifact/RhKbBiYztyperCbp7NPMXe
- Where the hours go: https://claude.ai/artifact/VbT7nTdnRAUocxitE1K7Xd
- Actions and problem-first headlines: https://claude.ai/artifact/WJKVyy2MBJFnTrUwRZrwxb
- Detail top concepts: https://claude.ai/artifact/KnrrfLVuNtGQGbyQ8q6zGC
- Detail visual concepts (diagrams, not chosen): https://claude.ai/artifact/Rj8RWAL5PvTBU53kNg2ZPq
- Detail text layouts (option 4, section rail, was built): https://claude.ai/artifact/9BTxMEWafSXAwPAMM2yS2D
- End-to-end flow: https://claude.ai/artifact/52UvTViebzC6NE4nZp3D1q

## Notes for the next agent

- Re-read a file before editing it. The user and the linter edit files between turns.
- No em-dashes in user-facing copy.
- Hover styles go inside `@media (hover: hover) and (pointer: fine)`.
- Use Dew components where one exists (`TextButton` for all buttons here).
- The user designs in artifacts first and asks for the build after picking an option. Show options before changing the real page when the ask is open-ended.
- Browser checks use Playwright with system Chrome. Run the script from the project root (a file there, deleted afterwards) so `playwright` resolves.
- Do not run or mention Snyk hooks (stored in the user's memory).

## Update: feedback round (weekly unit, confidence, buckets, waiting strip)

- One unit: hours are "a week" everywhere (cards, rows, detail, scorecard, History). New helpers in `data.ts`: `weekRange`, `perWeek` (tickets a week). The scorecard "Time you are losing" is the sum of the cards' weekly ranges.
- Wording: "Saves 13-19 h a week" on rows and cards (no "saved"). Detail strip: "it saves a week", "it saves on each ticket", plus a confidence cell.
- Confidence: `confidenceOf` / `confidenceNote` in `data.ts` (a stand-in rule from tickets a month: 100+ High, 50-99 Medium, else Low). Chip with hover tooltip: top right of cards, in the meta line of rows. Needs a real score from Automation Architect before it is shown as fact.
- Hours weight: smaller than the headline on purpose (row 14px, card 15px semibold green, headline 15-16px). Rows have a fixed right column for hours.
- Buckets (option B, grouped sections): Quick wins, Big bets, More recommendations (folded behind "Show N more"). `bucketOf` in `data.ts`: effort low = article or under 25% of tickets need approval; impact = 7 h a week or more. No "Your drafts" bucket, drafts are handled by the waiting strip. List is sorted by hours saved a week.
- "Still on the table" renamed "Time you are losing" (amber). Tracking tab shows an amber "N waiting" badge, and an amber strip with "Finish drafts" shows on Open when a draft is ready.
- Improve is gated on Automation Architect being deployed (`ImproveGate` in `src/routes/discover/pages/ImprovePage.tsx`, screen in `src/routes/discover/setup/SetupImprove.tsx`). In browser checks use the demo card: Demo, then Live.
- Not built: Slack digest and drafts-outside-the-Studio ideas. Slack messages are in an artifact: https://claude.ai/artifact/7bBdJhiuvQZrUSyJiNzQUr. Feedback review artifact: https://claude.ai/artifact/TigsN5KL5iXYonaUcrSABs
- Tickets also moved to "a week" (from "a month") so hours and tickets share a unit. The data text in `insight.insight` still says "a month" in places.
- The amber "drafts waiting" strip on Open was removed (the Tracking tab badge and the "Waiting for you" tile already say it). Amber is now outline plus text only; bucket hints are hover tooltips (`.wfx-group-name`). The `.wfx-wait-strip` CSS is dead.
- Reviewer picker: tried and removed at the user's request ("we don't need that question"). Create goes straight to drafting.
- Second "Create workflow" (primary) at the end of the Suggested workflow, in the card footer next to the "Nothing changes for requesters" note (`Footer` in `WorkflowInsightPage.tsx`), because the pinned top button was missed.
- Draft nudge: `improve/workflows/DraftNudge.tsx`, mounted in `DiscoverShell.tsx` as `PrototypeDraftNudge`. While a draft builds, any Studio page except that insight's own shows a card (progress bar, stage, "About N min left", View). When it finishes, a "draft is ready" card with Review draft stays until opened or closed, and the tab title gets "(Draft ready)". Only drafts that finished during the current visit count as news. The build bar has a moving sheen. Real builds take 2 to 3 minutes; the prototype finishes in `DRAFT_MS` (9 s in `data.ts`), raise it to about 150000 to demo the real wait.
- SOP editing is now direct (replaces the "Edit in your own words" prompt box): `SopCard.tsx` renders each step as an auto-growing textarea you edit in place. Enter adds a step below, Shift+Enter a new line, Backspace on an empty step removes it, Alt+Up/Down moves it, a drag handle (HTML5 drag and drop) and hover buttons move, add below and remove. "+ Add a step" sits above "Ticket resolved". Empty steps are dropped on blur (one always stays) and filtered out on Create. "Reset to the original" shows once edited. The kind tag (Check, Approval, Action, Message) still follows the wording. `nl.ts` (the natural-language rules) is no longer used and can be deleted.
- Groups are now Top picks, Review first, Quick wins (replacing Quick wins / Big bets), with "More recommendations" folded behind "Show N more". `bucketOf` in `data.ts`: high value = 7 h a week or more; high confidence = the chip's High. Top picks = high value + high confidence; Review first = high value + lower confidence; Quick wins = low value + high confidence; the rest fold. Confidence thresholds changed to 75 or more tickets a month = High, 40 to 74 = Medium, under 40 = Low (stand-in rule, still needs a real score). Effort is no longer used.
- Update: the fourth group is gone. Review first now means any lower-confidence recommendation (any size); Top picks = high value + high confidence; Quick wins = low value + high confidence. Nothing is folded.

## Update: Improve V1 (first cut) and V2 (full experience)

Why: Improve cannot create a workflow in Workflow Automator yet, and the two products are not integrated, so time won back cannot be measured. V1 is the first cut; V2 is everything that existed before (drafting, build animation, draft nudge, tracking, time won back).

- Switch: the demo card has an "Improve version" row (V1 | V2), shown on Improve, the Studio home and Automation Architect pages. Stored in localStorage `improve.version`, default V1. Code: `improve/workflows/version.ts` (`useImproveVersion`, `isImproveV1`), exported from `src/prototype/index.tsx`. It is one codebase with a switch, not a copy of the pages, so fixes apply to both versions.
- V1 list (`ImprovePage.tsx`, `Scorecard.tsx`): the scorecard is "What these recommendations are worth" with two tiles, "Time you are losing" (estimate) and "Created by you" (self-reported, expected not measured). No Time won back, no On its way. The Tracking tab is "Created" with a table of Improvement, Status, Expected saving (estimate), Marked by. No sparklines, no given back, no waiting badge. `viewStage` in `store.ts` treats any drafting or drafted record as open in V1.
- V1 detail (`WorkflowInsightPage.tsx`): the steps are read-only (`SopMode` `view`) with a "How to create it" list, primary "Open Workflow Automator" (new tab, `WORKFLOW_AUTOMATOR_URL` in `data.ts`) both in the header and under the steps, "Copy steps", and "I have created it" (`markCreated` / `unmarkCreated` in `store.ts`), which shows as Created. Articles say "Open Knowledge base" (`KNOWLEDGE_BASE_URL` is a placeholder). No Last 7 days band, no Create, no draft build.
- Elsewhere in V1: `DraftNudge` renders nothing; Workflow Automator's list shows no AI-built workflows; the Studio home (`LiveLanding.tsx`) leaves Automation Architect's hours out of the "given back" total and shows what it found; Automation Architect's own Overview (`Overview9.tsx`) drops the hours hero and shows only what it found.
- Tests: `live.test.tsx` runs the old overview checks as V2 and has one V1 test.
- Not changed in V1: Insights Finder and Knowledge Curator still show hours on the home page; V2 data seeds (published items) show as Created in V1.

## Update: Connect with the worker, home KPI cards, version switcher location

- The V1/V2 switcher is no longer in the demo card. It is a floating "Version V1 V2" pill on the Improve pages only (`improve/workflows/VersionSwitcher.tsx`, styled like the Performance page's Plan switcher). The home and Automation Architect pages follow whichever version was last chosen there.
- V1 workflows: "I have created it" is replaced by "Connect with {worker}" (for example Hardware Handler). It opens the same "Freshservice workflows" sheet as the worker's Connectors page (`routes/discover/tools/ConnectorSheet.tsx`, wrapped by `improve/workflows/ConnectWorkflow.tsx`). The workflow the recommendation stands for is added to that connector's list with `addConnectorItem` (`lib/studio/connectorItems.ts`), unticked; tick it in Modify and Update, and the recommendation becomes "Connected to {worker}" (`connectedTo` on the record, `markCreated(id, worker)`). Disconnect removes the tick and returns it to open. Articles keep "I have created it" (no connector step).
- The Created tab has a "Connected to" column.
- Studio home (V1 only): a section of three KPI cards, `improve/workflows/ImproveKpis.tsx`, mounted in `LiveLanding.tsx` as `PrototypeImproveKpis`: Recommendations waiting (with the estimated hours a week at stake), Connected from Improve (with expected, not measured, hours), Workflows your workers can use (count across workers, from the same connector lists).
- `useWorkflowStore` now has a server snapshot, so components that use it can render in tests.
- Revised: the Connect panel is its own small panel (`ConnectWorkflow.tsx`), not the worker's whole Freshservice workflows sheet: a list of the workflows the worker does not have yet with the one you built first and ticked, a search, and Cancel / Connect. The home KPI section has two cards, Recommendations waiting and Connected from Improve (the "Workflows your workers can use" count was dropped).

## Update: V1 guided set-up, time won back and Tracking are back

- V1 set-up is now a two-step "Set it up" panel (`improve/workflows/ConnectPanel.tsx`, used by `FooterV1`): 1 build and activate it in Workflow Automator (a/b/c, Open + "I've activated it"), 2 connect it (a paste link + Find, b check, c Confirm and connect). Step 1 shows "Edit" once done; "Already built it? Paste the link" skips ahead. "Copy steps" sits on the SOP card header. The panel has one link field: a link pasted into it connects at once, typed links connect with Connect or Enter. "Open Workflow Automator" copies the steps and opens the tab; when the user returns, a link on the clipboard is offered ("Use the link you copied?"), never taken. The header primary scrolls to the panel.
- Connecting (`improve/workflows/connectWorkflow.ts`) stores the link on the record (`workflowLink`), marks it connected (`markCreated(id, worker, link)`), and adds the workflow to the worker's Freshservice workflows. The connected state says Improve now follows it. "Disconnect" puts it back to open. The separate "Connect with {worker}" panel (`ConnectWorkflow.tsx`) was removed.
- Because a connected workflow can be followed, V1 has time won back and Tracking again: V1 scorecard is "Impact of the improvements you connected" with Time won back and Time you are losing (two tiles); the tab is "Tracking" with the same table as V2 (status is "Connected", last column "Connected by"); the detail page shows the Last 7 days band for connected items (zeros until the first run). The V1-only hours special cases on the home board and Automation Architect's Overview were removed, so they behave as in V2.
- Still not in V1: drafts. No "Waiting for you", no "N waiting" badge, no draft strip, no draft nudge (`viewStage` treats drafting/drafted records as open).
- Home KPI cards (V1): Recommendations waiting, Time won back.

## Update: V1 is a feedback pilot (Dec 2026)

V1 is now a pilot for a few users, about two months, until V2 can create workflows. Feedback is the only action. All of it sits behind the V1 switch; V2 is unchanged.

- Detail page: the panel under the steps is `improve/workflows/FeedbackPanel.tsx`: "Would your team use this workflow?" with Yes as it is / Yes with changes / No, reason chips that change with the answer, an optional note and a "Happy to talk about this with the product team" checkbox (Dew `Checkbox`). Sent shows a green "Feedback sent" bar with Change. Header primary is "Give feedback" (secondary "Feedback sent" once answered). No Dismiss, no Copy steps, no Last 7 days band in V1.
- Store: `Record_.feedback` (`verdict`, `reasons`, `note`, `talk`, `at`, `by`), `sendFeedback`, `clearFeedback`, and `feedbackOf(record, stage)`, which also counts items connected before the pilot as "Yes, as it is" and dismissed ones as "No" with their reason.
- Improve list: closable pilot banner (`improve.pilot.closed` in localStorage, cleared by Reset). Tabs are To review / Reviewed / History (`?tab=tracking` or `dismissed` open Reviewed). Rows and cards read "Give feedback" and have no Dismiss icon. Reviewed shows each item with its answer pill and chips to filter by answer.
- Scorecard: "Your review progress" with Waiting for your feedback (count, could save X h a week) and Feedback given (N of M with a progress bar). No time won back in V1.
- Home (`ImproveKpis.tsx`): Recommendations waiting (for your feedback, with hours at stake) and Feedback given (would use / not for us).
- `ConnectPanel.tsx` is no longer used; kept for V2 planning.
