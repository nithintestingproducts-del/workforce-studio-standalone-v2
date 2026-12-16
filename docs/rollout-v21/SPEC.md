# Rollout v21: spec

Source of truth: `reference/ai_studio_workers_v21.html` (open it in a browser; the bar at the top switches Before first deploy / Live). Content: `data/studio-content.json` (generated from that file). Figma, when provided, decides visual detail; this spec and the HTML decide structure, content and behaviour. Build with Dew components and tokens (see `CLAUDE.md`), not the prototype's CSS.

## 1. Model
Worker → Jobs (fixed, built in) → Skills → Tools (apps) + Knowledge.
- A skill asks for a **need** (People directory, Device management, Service desk…). The app chosen for a need serves every skill, in every worker, that asks for it. Chosen once, at Studio level.
- A job whose required need has no app is **Waiting**. A worker with a waiting job can't be marked ready; the Studio can't deploy it.
- Vocabulary: worker (not agent or bot), job, skill, tool or app, knowledge. Concierge talks about "Digits" only inside skill names taken from the source.

## 2. Navigation (replaces horizontal worker tabs)
**Studio sidebar:** Overview · Workers (Concierge, Ticket Resolver, Software Handler, Hardware Handler, Knowledge Curator, each with a progress badge `n/m` or Ready, or a waiting count when live) · Shared: Knowledge, Tools (badge "n to choose" before deploy) · Deploy: Deploy (badge "Last step") · Monitor (live only): Performance, Improve · Settings · Ask AI.
**Opening a worker swaps the sidebar** to the worker's own: `‹ AI Studio`, worker card (avatar, name, status), Overview · Configure: Jobs, Knowledge, Tools, Settings · People: Approvals, Handover · Monitor: Performance, Logs · Ask AI.
- Items a worker doesn't need are hidden, never reordered: Concierge has no Approvals; Knowledge Curator has no Tools or Handover.
- No horizontal tab bar on worker pages. Tabs only for views inside one page.
- Deploy exists only at Studio level. Workers end with **Mark ready**.
- Software Handler and Hardware Handler are new workers; add them everywhere the crew is listed.

## 3. Studio Overview, before first deploy
One column, max ~760.
1. Header: progress ring, "Welcome, Arivoli", "Set up your digital workforce", "Three steps, about 25 minutes. You can stop and come back."
2. One list of three steps; only the current step is open with one primary button; done steps show a tick and Edit.
   - Choose your tools: "Pick a people directory and a device management tool. Everything else is included with Freshservice." Shows app chips (dashed for a need still empty). Button: Choose tools.
   - Set up your workers: "n of 4 ready…" (Knowledge Curator optional). Button: Start with Concierge / Continue.
   - Deploy: "Choose where employees reach Concierge, then everything ready goes live together." Button: Review and deploy.
3. "How it fits together": Employees → Employee Concierge → Ticket Resolver, Software Handler, Hardware Handler; Knowledge Curator underneath "in the background". Each node shows status and opens the worker.
4. One quiet help line: Book a setup call · Read the guide · Ask AI.
Remove: the Steps/Connected tools switch, "Your workforce in action", "Your workers" card, outcome lists.
Live Overview keeps today's live content.

## 4. Worker Overview, before first deploy
Header (ring, "Set up · role", name, about), then one list of the worker's steps (`setupSteps` in the JSON) plus a final **Mark ready**. Current step open with Review + Looks right (Tools step: Choose tools). Tools shows "all included" when nothing needs choosing. Help line: Use recommended settings · Ask AI to set it up · Invite a teammate. After Mark ready: green "X is ready. It goes live with the Studio when you deploy." + Go to Deploy.

## 5. Jobs page
- Header: "Jobs" + "4 jobs, in order, plus an optional add-on." Then at most one banner: "To finish setting up, choose a tool for People directory and Device management." + Choose tools (opens Tools).
- A vertical lifecycle line: start marker (yellow, from `trigger`, opens Deploy; Knowledge Curator opens Settings) → numbered job rows → end marker "If it can’t finish · Hands over to <team> with a summary" (opens Handover; Curator: "When a draft is ready · It waits for your approval").
- Job row: number, name, `short` description, then "6 skills · 3 tools · knowledge" with small app marks (dashed amber if not connected, name on hover), status on the right (Ready / Waiting for <need> / Off). Live: "88% on its own · 3,300 runs" (example data).
- Add-on jobs (`addon: true`, Human assist) sit below under "Alongside your human agents · Optional. Doesn’t affect the jobs above.", unnumbered, Off by default.
- `comingSoon` jobs: one footnote line, not rows.
- Footer line under the list: "Open a job to see its skills, switch one off, or change the tools it uses." (keep it; add "Coming soon: <names>." when `comingSoon` is not empty).
- Header sentence: "N jobs, in order" (Concierge and Knowledge Curator: "4 jobs." / "4 jobs, in order."), adding ", plus an optional add-on" only when the worker has an add-on job.
- Job detail: smaller header (26px title, one-line `short`, "Starts with: …" in small grey), On/Off switch, Uses strip, numbered skill list with each skill's tool chips and its own switch, live line "runs · % on its own · handed over today". Next-job link, except before an add-on.

## 6. Tools page (worker and Studio): apps as cards, no tabs
Header: "The apps <worker> works in. Pick an app once, and every skill that needs it uses it." Banner when needs are empty: "Choose 2 apps to finish. People directory and Device management. 2 jobs wait for them."
Groups (`appGroups`), each a grid of cards ending with an **Add an app** card:
- Freshservice (Freshservice, ITAM, Service Catalog, Workflows, Freddy Copilot): Included.
- People and identity (Entra ID, Okta, Google Workspace, Workday) and Devices (Intune, Jamf, Kandji): "Can fill <need>" + Use it / Switch to it; the one in use says In use.
- Chat (Slack, Microsoft Teams): Concierge only, Connect.
- Custom MCP servers: owner and review status.
Card: app mark, status pill, name, "Fills <need>", and for apps in use "4 skills · Identify software model, Check existing installs +2". Tapping a card opens a side sheet: the need, options, what the skills do with it, and every skill that uses it (grouped by worker on the Studio page), each opening its job.
Add an app sheet: catalog extras for that group + "Your own MCP server (reviewed by IT security first)". An added app appears as a card.
Knowledge sources are **not** on Tools.

## 7. Knowledge page (worker)
- "Sources it reads": per source, folders chosen · count · freshness, "Read by <skills>", AI-ready %.
- "Add a source": Freshservice knowledge base, Confluence, Google Drive, SharePoint, Notion, Public website, Upload files.
- Source sheet: folder tree with group and item checkboxes and counts (locked groups: "Blocked by a Studio rule"), "What to include" chips (`contentTypes`), "Skills that read it" checkboxes (`knowledgeSkillCandidates`), "Only share what the person may see" switch, Remove.
- Changing the selection updates the Jobs page ("knowledge" in the row, Reads chips in job detail).

## 8. States and rules
- Statuses: Setting up n of m → Ready → Live. Job: Ready, Waiting for <need>, Off, Stopped (live).
- Before first deploy, Performance, Logs and the Monitor group are hidden, in both the Studio and worker sidebars. This is a deliberate decision. The prototype HTML still shows them there; that is a prototype bug, so follow this spec, not the HTML.
- The version label inside the HTML ("v15") is a leftover. Ignore it.
- All numbers are Acme example data and must be labelled as such (existing rule).
- Copy: no em-dashes, sentence case, short sentences. Keep text exactly as in the JSON/HTML unless Figma says otherwise.

## 9. Acceptance
For each worker, before and after deploy: the sidebar, Overview, Jobs, a job detail, Tools and Knowledge match the HTML in structure and copy. Picking Entra ID and Intune on Tools turns Software and Hardware Handler's waiting jobs Ready and their Jobs rows show the chosen app. Full path works: choose tools → set up 4 workers → Mark ready → Deploy enabled. `npx tsc --noEmit` and `npx vitest run src/routes src/lib src/components` pass; update or replace tests that cover removed UI.
