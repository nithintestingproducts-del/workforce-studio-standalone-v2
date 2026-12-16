# Prompt for Claude Code (paste as is)

You are updating the Freshworks Studio app in this repo to match a newer design prototype. Read first: `CLAUDE.md`, `PRODUCT.md`, `docs/layout_spec.md`, then `docs/rollout-v21/SPEC.md`. The source of truth is `docs/rollout-v21/reference/ai_studio_workers_v21.html` (structure, copy, behaviour) and `docs/rollout-v21/data/studio-content.json` (all workers, jobs, skills, needs, apps, knowledge). Figma links, when given, decide visual detail. The production code is two days behind the prototype: where they differ, the prototype wins.

Rules
- Rebuild in React with Dew components and tokens, following `CLAUDE.md`. Do not paste the prototype's HTML, CSS or script into the app.
- Load content from `studio-content.json` through typed data modules (one source; no copy-pasted strings across files). Keep copy word for word.
- Branch from the current `setup-overview-v2` working tree after committing it as "Snapshot before rollout v21". One commit per phase. Do not push.
- After each phase: `npx tsc --noEmit`, `npx vitest run src/routes src/lib src/components`, open the affected routes at http://localhost:5190 and compare with the prototype side by side. Fix or replace tests for UI you remove; do not delete tests just to pass.
- Stop and ask me if the spec and the code conflict in a way you can't resolve, or if something would change routes other than `/discover/*`.

Phases
1. Data: add the five workers (Software Handler and Hardware Handler are new) and the content model from the JSON; derived state for needs, chosen apps, waiting jobs, readiness.
2. Navigation: Studio sidebar and the per-worker sidebar (SPEC §2); remove horizontal worker tabs; routes `/discover/agents/:id/:page` for overview, jobs, knowledge, tools, settings, approvals, handover, performance, logs; Deploy only at Studio level.
3. Studio Overview and worker Overview before first deploy (SPEC §3, §4).
4. Jobs list and job detail (SPEC §5).
5. Tools, worker and Studio (SPEC §6), with the shared side sheet.
6. Knowledge sources and scope sheet (SPEC §7).
7. Cleanup: remove dead components, run the full acceptance list (SPEC §9), and write `docs/rollout-v21/REPORT.md` listing what changed, what differs from the prototype and why, and screenshots of each route.
