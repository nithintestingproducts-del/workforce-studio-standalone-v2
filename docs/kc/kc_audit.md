# Knowledge Curator audit

Source: `kc_build_brief.md` section 4 (50 stories). The files `docs/kc/kc_design_checklist.md` and `docs/kc/knowledge_curator_context_and_live_data.md` do not exist in this repo, and the PRD link was not opened. This audit uses the brief only.

How it was checked: code in `src/routes/discover/worker/page/kc/` plus the example data in `mocks/knowledgeCuratorLive.ts`. Live and Setup were viewed in the browser earlier in this session. Statuses below come from reading the code, not from re-clicking every control. No code was changed.

Differences between the brief and the build:
- **Display states.** The build has two for KC, Setup and Live. First week and Issue were removed for KC on request. Four states cannot be tested because two do not exist.
- **Tabs.** The build has Overview, Jobs, Knowledge, Workflows, Simulations, Logs. The brief says Overview, Jobs, Scope, Authority, Logs. Scope is a section of Knowledge and Authority is Workflows.
- **Other.** Loading states do not exist on any KC page. Undo exists on switches.

Pages: OV = Overview, JB = Jobs, KN = Knowledge (Scope), WF = Workflows (Authority), SM = Simulations, LG = Logs, ST = Setup.

## Epic 1: Enablement, Scope and Authority
| Story | Pri | Status | Evidence |
|---|---|---|---|
| 1.1 Enable from roster | P0 | Partial | ST `KcSetupChecklist`; no scope shows a prompt. Enabling does not queue Bootstrap or AI readiness. Disable/Pause is not modelled. |
| 1.2 Categories and folders | P0 | Partial | KN `KcScope` switches, none on in Setup. Categories only, no folders. No blocked-and-logged attempt. Autonomy shown as text. |
| 1.3 Exclude sensitive | P0 | Partial | KN `KcScope` locked excluded list. Admin cannot add exclusions. |
| 1.4 Ticket sources, lookback | P0 | Partial | KN `KcKnowledge` shows closed tickets only and 3 months, display only. No workspace/group scope. |
| 1.5 Citation threshold | P0 | Partial | KN "Minimum evidence" shown. Not verified as editable. |
| 1.6 Run schedule per job | P0 | Partial | JB `KcJobsTable` shows schedule, last/next run, Run now on Bootstrap and AI readiness. Frequency is not editable. |
| 1.7 Action permissions | P1 | Done | WF `KcAuthority` table: detects, needs approval, never allowed. |
| 1.8 Bulk publish, expiry | P0 | Partial | WF bulk publish switch plus `BulkPublishDialog` listing articles. SLA 30 days shown, not editable. |
| 1.9 Notifications | P1 | Done | WF `KcAuthoritySettings`: agent portal, optional Slack/Teams. |
| 1.10 PII removed | P0 | Partial | KN "Sensitive details" row. No locked credential-block control. |
| 1.11 Language, MSP | P1 | Missing | No draft language or partition control anywhere. |
| 1.12 External sources | P0 | Partial | KN `KcSources` lists name, type, status, last sync; Connect, Re-sync, Remove are demo toasts. No URL or PDF add, no folder pick. |

## Epic 2: Bootstrap
| Story | Pri | Status | Evidence |
|---|---|---|---|
| 2.1 Start, confirm scope | P0 | Partial | JB Run now on Bootstrap starts a toast. No confirm-scope step before it runs. |
| 2.2 Analyse tickets | P0 | Partial | Back-end behaviour. UI shows ticket and topic counts (SM replay, LG evidence). |
| 2.3 Grounded article | P0 | Partial | LG rows show evidence count. No article body, structure or per-step citation view. |
| 2.4 Drafts in KB, folder | P0 | Missing | No folder placement or "Drafted by Knowledge Curator" label in the UI. |
| 2.5 Review, publish bulk | P0 | Partial | WF bulk publish dialog; OV pipeline counts. No editor link. |
| 2.6 External overlap | P1 | Missing | None. |

## Epic 3: New articles
| Story | Pri | Status | Evidence |
|---|---|---|---|
| 3.1 Ranked recommendations | P0 | Partial | OV `KcRecommendations` top fixes; LG ledger. Not a ranked list of article gaps. |
| 3.2 Open recommendation | P0 | Missing | No detail view with tickets and draft. |
| 3.3 Verified evidence only | P0 | Missing | No candidates or skipped-evidence view. |
| 3.4 Prevent duplicates | P0 | Missing | None. |
| 3.5 Edit, dismiss, publish | P0 | Partial | OV `KcQueue` shows dismissal reasons as totals. No per-draft actions. |
| 3.6 Proposal build-up | P1 | Partial | OV queue: expiring within 7 days, SLA. No escalation flow. |
| 3.7 Draft language | P1 | Missing | None. |
| 3.8 External check | P0 | Missing | None. |

## Epic 4: Edit and refresh
| Story | Pri | Status | Evidence |
|---|---|---|---|
| 4.1 Articles needing updates | P0 | Partial | LG Refresh rows with evidence and date. No dedicated list. |
| 4.2 Gaps and evidence | P0 | Missing | None. |
| 4.3 Targeted diff | P0 | Missing | No diff view. |
| 4.4 Never change in place | P0 | Partial | Copy says nothing is published on its own; no version history or revert. |
| 4.5 Accept, edit, dismiss | P0 | Missing | No per-proposal actions. |
| 4.6 One open proposal | P0 | Partial | Holds in example data only, not enforced or shown. |
| 4.8 Indicator in KB | P1 | Missing | Out of this app's KB. |
| 4.9 External edit suggestions | P0 | Missing | None. |

## Epic 5: Conflicts and duplicates
| Story | Pri | Status | Evidence |
|---|---|---|---|
| 5.1 Scan | P0 | Partial | JB conflicts job; OV "8 open groups". No daily option control. |
| 5.2 Compare cluster | P0 | Missing | None. |
| 5.3 One action | P0 | Missing | No Merge, Split, Update or Retire anywhere. |
| 5.4 Tickets where surfaced | P1 | Missing | None. |
| 5.5 Prepared drafts | P0 | Missing | None. |
| 5.6 Authoring-time check | P0 | Missing | None. |

## Epic 6: AI readiness
| Story | Pri | Status | Evidence |
|---|---|---|---|
| 6.1 Score 0 to 100 | P0 | Partial | OV `KcHealth` shows bands and average per area. No per-article score. |
| 6.2 Class | P0 | Done | OV `KcHealth` 80+, 60 to 79, under 60. |
| 6.3 Explain low score | P0 | Missing | No per-article reasons. |
| 6.4 Jump to fix | P0 | Missing | None. |
| 6.5 Keep scores current | P0 | Partial | JB Run now for scoring. Automatic refresh not shown. |
| 6.6 Advisory | P0 | Done | WF never-allowed list; copy. |
| 6.7 Track readiness | P1 | Done | OV `KcHealth`: class shares, 80+ share, open backlog. |

## Epic 7: Metrics
| Story | Pri | Status | Evidence |
|---|---|---|---|
| 7.1 Lifecycle events | P0 | Missing | No event capture or view. Back-end work. |
| 7.2 Deflection | P1 | Partial | OV `KcDeflection` overall estimate. Not per article or category. |
| 7.3 Success metrics | P1 | Partial | OV adoption, deflection, time to trusted knowledge, health. Security quality missing. |

## Counts
| Status | Count |
|---|---|
| Done | 5 |
| Partial | 24 |
| Missing | 21 |
| Wrong | 0 |

## P0 stories not Done, by page
- **Setup (ST):** 1.1.
- **Knowledge (KN):** 1.2, 1.3, 1.4, 1.5, 1.10, 1.12.
- **Workflows (WF):** 1.8.
- **Jobs (JB):** 1.6, 2.1, 6.5.
- **Overview and review work (OV, LG):** 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 3.8, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.9, 5.1, 5.2, 5.3, 5.5, 5.6, 6.1, 6.3, 6.4, 7.1.
  There is no Work page yet. Items 3.x, 4.x, 5.x need a detail and action view per proposal; this is the largest gap.

## Decisions needed
1. Tabs: keep the current six or switch to the brief's five.
2. Display states: KC has two. Restore First week and Issue, or keep two.
3. Where "go live" lives. Today it is in Setup only.
4. Settings at worker level or job level. Lookback 3 months or 30 days (build shows 3). Conflicts cadence. 5 or 6 readiness dimensions (build uses 5).
5. Whether items that are back-end only (2.2, 3.3, 7.1) need UI at all.
