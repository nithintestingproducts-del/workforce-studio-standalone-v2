---
name: digital-workers-product-context
description: "Freshworks Studio / Digital Workers domain facts (workers, jobs, data sources, wording rules, animation brief) from the knowledge-transfer doc"
metadata:
  node_type: memory
  type: project
  originSessionId: 35144101-7956-49e4-8f78-980511f53bb9
  modified: 2026-10-07T03:45:36.515Z
---

Source: `digital_workers_context_for_claude_code.md` (delivered via a local-agent-mode output path, read 2026-10-07). Authoritative domain reference for [[freshworks-studio-project]] and any work on `studio-source-export` or its onboarding/animation.

**What it is:** Freshworks Studio is where a service team sets up "digital workers" — AI teammates, each with one job area, that take real IT/HR work off a team inside tools they already use (Freshservice, Slack, Teams), and hand over to a person when needed. Workers form a "crew."

**Core principles:** one owner at a time for a live request; every handoff carries a brief (who/what/tried/suggested); safe by default (suggest-first until the customer raises authority); some actions are always a person (MFA resets, role changes, closing/deleting tickets, publishing knowledge); nothing goes live untested (simulated on last month's real requests first); plain words, no jargon.

**The 17-worker model, only 3 built (live + prototype):**
- **Employee Concierge** ("the front door") — only worker deployed to a channel (Slack/Teams/portal/email). Resolves simple requests itself, routes the rest with a brief. Jobs: Intent Understanding, Issue Deflection, Customer Visibility, Employee Context Grounding, Agent Handoff/Orchestration (+ Employee Technology Guidance in the model but not yet in the build — model has 6 jobs, build shows 5). Real data: 2,100 conversations/mo, 80.5% deflected, 96 hrs freed (~0.6 FTE).
- **Ticket Resolver** ("works a ticket start to finish") — acts as its own Freshservice Agent user, can't close/delete tickets. Jobs: Ticket Triage, Incident-Aware Ticket Response, Ticket RCA, Ticket Remediation, Ticket Audit. Real data: 1,748 tickets/mo, 77.1% closed alone, 199 hrs freed (~1.2 FTE), $7,970 net/mo.
- **Knowledge Curator** ("keeps your library accurate") — never talks to people directly, always drafts for human approval, never auto-publishes. Treat as a "hypothesis" per the model owners — don't present as fully settled externally. Real data: 44 articles drafted (91% unedited), 136 hrs freed (~0.85 FTE).
- 14 other named workers (Software Handler, Hardware Handler, Incident Resolver, Catalog Curator, etc.) exist only in the model/crew picker as "not started."

**Two data sets — never mix them:** (1) real live-build numbers (section 3 above, for Concierge/Resolver/Curator) vs (2) "Acme" example data (1,240 employees, Pro plan) used in all prototypes/onboarding screens. Any number shown in onboarding/animation must be labelled as an example if it's Acme data.

**Wording rules:** say "worker," "crew," "hand off," "the brief" — never "agent" for a worker (agents = human service-desk agents) or "bot." Say "a person" or the team name for humans. Don't invent worker names/capabilities beyond this doc. There is no "HR agent" — HR policy is one of Ticket Resolver's categories.

**The 5 animation/story scripts** (used in the "How they work together" screen and any onboarding animation): 1) "Can I get Figma?" → Concierge → Ticket Resolver → Software Handler → back to Concierge (done by a worker); 2) "VPN connect" → Concierge answers from KB, no ticket (answered in chat); 3) "Laptop won't turn on" → ticket → person (handed to a person); 4) "Locked out, new phone" → MFA is always a person, goes to Identity team (always a person); 5) "Email isn't working" → Resolver links 38 tickets to one incident (one fix, 38 tickets).

**Cast colors for animation:** Employee/Sam `#7aa2ff`; Concierge `#6d5bd0` (gradient `#7aa2ff→#b28bff`); Ticket Resolver `#0e7a5a`; Software Handler `#b45309`; a person `#a15c07` on `#fdf3e0`; Knowledge Curator `#8b5cf6`; positive/done `#15803d`; primary action `#2563eb`.

**Motion rules for this animation specifically (separate from [[studio-source-export-motion-system]]):** messages appear one at a time, 300-600ms apart; handoff lines get their own beat; the "brief" card is the hero object, visible whenever work changes hands; respect reduced motion (instant or simple fade); never shift layout (fixed container sizes, scroll inside); provide Play/Pause/Next/Back + "n of N" counter if interactive.

**Design language to match:** white cards, 14-18px radius, soft shadows, Inter, dark navy `#12344d` headings with one blue accent word, calm and precise — no sci-fi robots or glowing brains; workers are initials in rounded squares, not mascots. This matches the onboarding look already ported into `studio-source-export` (see [[studio-source-export-motio-system]] if present).

**Formulas:** Hours saved = Σ(requests handled × minutes team would've spent); Dollars = hours × $46/hr (editable); FTE = hours ÷ 160; ROI = (value−cost)/cost; Payback days = cost ÷ value-per-day. "Solved" = confirmed by person or no reply within 24h; reopens don't count.

**Open traps to not present as settled:** Concierge job count mismatch (6 in model vs 5 in build); Concierge's 96hrs "+12%" delta unverified; Concierge-vs-Resolver licence-assignment ownership is inconsistent across prototypes (use story 1 as written: Concierge→Resolver→Software Handler); Knowledge Curator is a hypothesis; Handoff is one central page, never drawn per-worker; plan limits differ (Growth/Pro/Enterprise job counts).

**Source files referenced (likely on the user's machine, not yet located in this repo):** `studio_concierge_page.html`, `studio_concierge_spec.md`, `studio_crew_prototype.html`, `studio_crew_handover.md`, `studio_onboarding_tour_v5.html`, `onboarding_crew_savings.html`, `worker_overview_data.md`, `worker_recommended_fixes.md`, `conversation_trace_spec.md`, `studio_vision_and_todos.md`, `worker_page_build_reference.md`, `cursor_prompt_worker_page.md`, `target_play_card.html`.

**Correction from the user (2026-11-13), supersedes the earlier "Resolver also takes Portal/Email tickets directly":** every request starts at Employee Concierge. Concierge reads it, then either routes it to another digital worker or hands it straight to a human. A worker such as Ticket Resolver only ever receives work from Concierge, never from the original source. The worker examines it, then either completes it and returns the result to Concierge (which resolves it) or passes it to a human. Same general flow for every worker: initiation (Concierge), evaluation (designated worker), outcome (result back to Concierge, or a human). The Ticket Resolver "How it works" animation already follows this (one source: Concierge). Use this wording for any animation or explainer.
