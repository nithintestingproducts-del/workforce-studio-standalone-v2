---
name: studio-skills-sheet-source-of-truth
description: "The Google Sheet \"Digital workers - JTBDs and Skills\" is the final word on workers, jobs, skills and skill experiences in the Studio prototype; plus how connectors, disconnect and Deploy celebration were decided"
metadata:
  node_type: memory
  type: project
  originSessionId: 8e4e5025-fcef-44b4-a356-a6d11817b1a7
  modified: 2026-11-06T09:26:30.394Z
---

The Google Sheet "Digital workers - JTBDs and Skills" (id `1Vts-5vLW-E-b_svyRrXP0GSZNblAeUVb5IFlKdrQGl4`, tabs JTBD, Skills, Connectors, Coverage) is the user's final word. Keep only the jobs and skills it lists, in its order; struck-through rows (4 in Ticket Resolver as of 2026-11-02) are removed. Strikethrough only shows in the xlsx export (style/font strike), not in the plain-text read.

**Skill experiences (three only):** `edit: 'none'` read-only and nothing shown as editable; `'knowledge'` ("Add knowledge", Freshservice KB stays connected, another KB can be added); `'tools'` ("Add Tools", Freshservice tool shown fixed plus an "Add a connector" button). Exactly 5 skills are editable: TR Match known resolution (knowledge), SH Check entitlement/policy/licences (knowledge), TR Select resolution path, TR Execute resolution path, HH Reserve asset (tools). Employee Concierge skills carry no tool at all (sheet says "Internal system tools").

**Why:** the user said repeatedly "the sheet contains the only requirements" and was unhappy when extra skills were left in place (Intent Understanding had 8 where the sheet has 5).

**How to apply:** when the sheet changes, re-download it as xlsx (Drive `download_file_content`, xlsx mime), diff by worker + skill name, and keep descriptions from the sheet. Known open decisions: Human Assistance add-on (36 skills feeding Freshworker) is still in the app while the sheet's Human Assistance jobs are empty; Verify requester still uses People directory (sheet says ITAM; changing it drops the People directory setup step).

**Connectors (decided):** connecting a connector once on the Connectors page reaches every relevant skill automatically. Knowledge connectors (Google Drive, Atlassian as Confluence, Box) appear as extra read-only sources on every knowledge-reading skill; every other connected connector gets its own card ("MCP") beside Freshservice workflows in the skill panel and counts in the job card ("2 connectors"). Connect uses a two-step slider for every app (permissions, then "Before you connect" with "Just connect"), with a dashed 16px reviewer banner. Disconnect asks first ("If you disconnect it, any skills that use it will be removed." plus the skills list) and offers Undo in the toast.

**Deploy:** in Employee Concierge, Deploy has no confirm modal; it goes straight to a full-page "Your workers have been deployed." with confetti (`rollout/deploy/DeployCelebration.tsx`, `Confetti.tsx`).

Related: [[digital-workers-product-context]]
