/* Seeded data ported from the product-full build (minified names noted in comments). Numbers and strings are unchanged. */

export type ItemType = 'incident' | 'request' | 'conversation' | 'knowledge';
export type Band = 0 | 1 | 2;

export interface WorkItem { id: string; w: 'wc' | 'tr' | 'sh' | 'hh' | 'kc'; t: ItemType; n: string; v: number; s: number; c: number; a: [number, number, number]; g?: number }

export interface ChainStepDef extends Array<string | number> {}
export interface Chain { id: string; kind: 't' | 'k'; p: 0 | 1 | 2; items: number; defl?: boolean; w: [string, number, number][] }

export interface TopicDef { id: string; n: string; t: ItemType; share: number; off: number; subs: [string, string, number, number, string][] }

export const ITEM_TYPES: { id: ItemType; name: string; c: string }[] = [{ id: "incident", name: "Incidents", c: "var(--ch-1)" }, { id: "request", name: "Service requests", c: "var(--ch-2)" }, { id: "conversation", name: "Conversations", c: "var(--ch-3)" }, { id: "knowledge", name: "Knowledge", c: "var(--ch-4)" }];

export const WORK_ITEMS: WorkItem[] = [{ id: "tr-inc", w: "tr", t: "incident", n: "Resolve incident", v: 40, s: 4.3, c: 0.3, a: [34, 6, 0] }, { id: "tr-req", w: "tr", t: "request", n: "Fulfil service request", v: 26, s: 4, c: 0.1, a: [8, 18, 0] }, { id: "wc-conv", w: "wc", t: "conversation", n: "Resolve in conversation", v: 180, s: 4.1, c: 0.1, a: [180, 0, 0] }, { id: "wc-inc", w: "wc", t: "incident", n: "Capture and hand over", v: 77, s: 3.8, c: 0, a: [60, 17, 0] }, { id: "wc-req", w: "wc", t: "request", n: "Capture and hand over", v: 117, s: 3.9, c: 0, a: [83, 34, 0] }, { id: "sh-inc", w: "sh", t: "incident", n: "Fix software issue", v: 14, s: 3.4, c: -0.1, a: [7, 7, 0], g: 1 }, { id: "sh-req", w: "sh", t: "request", n: "Provision software access", v: 24, s: 3.6, c: 0.1, a: [7, 17, 0] }, { id: "hh-inc", w: "hh", t: "incident", n: "Fix hardware issue", v: 23, s: 2.8, c: -0.1, a: [9, 14, 0] }, { id: "hh-req", w: "hh", t: "request", n: "Order hardware", v: 34, s: 3, c: -0.1, a: [14, 20, 0], g: 1 }, { id: "kc-new", w: "kc", t: "knowledge", n: "Create article", v: 18, s: 3.9, c: -0.3, a: [18, 0, 0], g: 1 }, { id: "kc-ref", w: "kc", t: "knowledge", n: "Refresh stale article", v: 20, s: 3.7, c: -0.5, a: [20, 0, 0] }];

/**
 * The work items for a demo scenario. Live is the table above. Issue is the Ticket Resolver slipping: its scores fall by about a point
 * and more of its work moves from autonomous to a Human handover, so its bands drop and the incident and request topics read lower.
 */
export function workItemsFor(scenario: 'live' | 'issue'): WorkItem[] {
  if (scenario === 'live') return WORK_ITEMS;
  const slipping: Record<string, { s: number; a: [number, number, number] }> = {
    'tr-inc': { s: 3.1, a: [18, 22, 0] },
    'tr-req': { s: 3.0, a: [4, 22, 0] },
    'wc-inc': { s: 3.5, a: [48, 29, 0] },
    'wc-req': { s: 3.6, a: [66, 51, 0] },
  };
  return WORK_ITEMS.map((w) => (slipping[w.id] ? { ...w, s: slipping[w.id]!.s, c: -0.8, a: slipping[w.id]!.a } : w));
}

export const HUMAN_ONLY: Record<'incident' | 'request', { v: number; s: number }> = { incident: { v: 74, s: 3.3 }, request: { v: 60, s: 3.4 } };

export const FLOW_NAMES: string[] = ["Autonomous", "Human handover", "Human only"];

export const FLOW_COLORS: string[] = ["var(--ch-1)", "var(--ch-2)", "var(--ch-4)"];

export const CHAINS: Chain[] = [{ id: "h", kind: "t", p: 0, items: 180, defl: true, w: [["wc", 4.1, 100]] }, { id: "a", kind: "t", p: 0, items: 58, w: [["wc", 3.4, 35], ["tr", 3, 65]] }, { id: "b", kind: "t", p: 1, items: 41, w: [["wc", 3.9, 25], ["tr", 3.5, 40], ["hu", 3.4, 35]] }, { id: "c", kind: "t", p: 0, items: 38, w: [["wc", 4, 40], ["sh", 3.8, 60]] }, { id: "d", kind: "t", p: 0, items: 24, w: [["wc", 3.8, 30], ["hh", 2.4, 70]] }, { id: "e", kind: "t", p: 1, items: 33, w: [["wc", 3.9, 20], ["hh", 2.9, 45], ["hu", 3, 35]] }, { id: "f", kind: "t", p: 2, items: 74, w: [["hu", 3.3, 100]] }, { id: "g", kind: "k", p: 0, items: 38, w: [["kc", 3.8, 100]] }];

export const TICKET_TOPICS: Record<ItemType, string[]> = { incident: ["VPN drops on every call", "Excel crashes on the finance workbook", "Printer on 3rd floor is offline", "Laptop freezes in Teams", "Locked out after phone swap", "Second screen not detected"], request: ["Figma editor access", "New starter laptop and accounts", "Second monitor for my desk", "Shared mailbox access", "VPN token for a contractor", "Adobe licence"], conversation: ["How do I reset MFA?", "Where is the VPN guide?", "Guest Wi-Fi password", "Travel expense policy", "How do I book a desk?", "Holiday calendar for 2027"], knowledge: ["Reset MFA article", "VPN setup article", "Printer guide", "Laptop refresh policy"] };

export const STEP_WHY: Record<string, [string, string]> = { wc: ["Collected device, location and urgency, then handed to {n} with a brief.", "Handed to {n} without the device model, so it had to ask again."], conv: ["Answered in the conversation with the right article. The requester did not come back.", "The answer was generic. The requester came back the next day."], tr: ["Diagnosed the cause and applied the fix.", "Applied a workaround. The cause is still there."], sh: ["Provisioned the access after approval was recorded.", "Needed two attempts to install."], hh: ["Ordered the right model and tracked delivery to the desk.", "Ordered the wrong adapter. The requester reopened."], hu: ["Picked up with the brief and closed it in one reply.", "Asked the requester to repeat details already in the brief."], kc: ["Steps match the source runbook.", "One step is not backed by the linked tickets."] };

export const ID_BASE: Record<string, number> = { h: 5101, a: 1101, b: 1141, c: 1181, d: 1221, e: 1261, f: 1301, g: 3101 };

export const TICKET_JITTER: number[] = [0.4, -0.3, 0.2, -0.6, 0.1, -0.2];

export const ID_PREFIX: Record<ItemType, string> = { incident: "INC-", request: "REQ-", conversation: "CONV-", knowledge: "KB-" };

export const TOPICS: TopicDef[] = [{ id: "inc-net", n: "Network & sign-in", t: "incident", share: 0.52, off: 0.3, subs: [["vpn", "VPN drops", 0.7, -0.2, "VPN drops on every call"], ["locked", "Locked out", 0.3, 0.3, "Locked out after phone swap"]] }, { id: "inc-dev", n: "Laptops & screens", t: "incident", share: 0.31, off: -0.5, subs: [["freeze", "Laptop freezes", 0.72, -0.3, "Laptop freezes in Teams"], ["screen", "Second screen", 0.28, 0.4, "Second screen not detected"]] }, { id: "inc-app", n: "Office apps & printing", t: "incident", share: 0.17, off: 0.1, subs: [["excel", "Excel crashes", 0.55, 0.2, "Excel crashes on the finance workbook"], ["printer", "Printer offline", 0.45, -0.3, "Printer on 3rd floor is offline"]] }, { id: "req-sw", n: "Software & licences", t: "request", share: 0.24, off: 0.2, subs: [["design", "Design tools", 0.62, -0.1, "Figma editor access"], ["adobe", "Adobe licences", 0.38, 0.1, "Adobe licence"]] }, { id: "req-acc", n: "Access & mailboxes", t: "request", share: 0.58, off: 0.3, subs: [["mailbox", "Shared mailboxes", 0.68, 0.2, "Shared mailbox access"], ["token", "VPN tokens", 0.32, -0.3, "VPN token for a contractor"]] }, { id: "req-hw", n: "Hardware & new starters", t: "request", share: 0.18, off: -0.6, subs: [["monitor", "Monitors", 0.55, -0.4, "Second monitor for my desk"], ["starter", "New starter kit", 0.45, 0.5, "New starter laptop and accounts"]] }, { id: "cv-how", n: "How-to questions", t: "conversation", share: 0.62, off: 0.2, subs: [["mfa", "MFA reset", 0.66, 0.1, "How do I reset MFA?"], ["vpnguide", "VPN guide", 0.34, -0.1, "Where is the VPN guide?"]] }, { id: "cv-pol", n: "Policy questions", t: "conversation", share: 0.26, off: -0.3, subs: [["travel", "Travel and expenses", 0.6, -0.3, "Travel expense policy"], ["holiday", "Holidays", 0.4, 0.4, "Holiday calendar for 2027"]] }, { id: "cv-off", n: "Office & facilities", t: "conversation", share: 0.12, off: 0.1, subs: [["wifi", "Guest Wi-Fi", 0.64, 0.2, "Guest Wi-Fi password"], ["desk", "Desk booking", 0.36, -0.2, "How do I book a desk?"]] }, { id: "kb-acc", n: "Access articles", t: "knowledge", share: 0.7, off: 0.2, subs: [["kmfa", "MFA", 0.6, 0.2, "Reset MFA article"], ["kvpn", "VPN", 0.4, -0.2, "VPN setup article"]] }, { id: "kb-dev", n: "Device articles", t: "knowledge", share: 0.3, off: -0.25, subs: [["kprint", "Printers", 0.55, -0.2, "Printer guide"], ["klaptop", "Laptop policy", 0.45, 0.25, "Laptop refresh policy"]] }];

export const CATEGORY_DRIVERS: Record<ItemType, [string, string, number, number][]> = { incident: [["net", "Network & VPN", 0.26, 0.2], ["office", "Email & Office apps", 0.22, 0.1], ["device", "Laptops & devices", 0.2, -0.5], ["signin", "Accounts & sign-in", 0.18, 0.3], ["print", "Printing", 0.14, -0.3]], request: [["sw", "Software & licences", 0.3, 0.1], ["order", "Hardware orders", 0.24, -0.6], ["access", "Access & permissions", 0.26, 0.3], ["starter", "New starter setup", 0.2, -0.1]], conversation: [["howto", "How-to questions", 0.45, 0.1], ["policy", "Policy questions", 0.3, 0], ["status", "Status checks", 0.25, -0.2]], knowledge: [["guides", "How-to guides", 0.4, 0.1], ["fixes", "Troubleshooting", 0.35, -0.2], ["policies", "Policies", 0.25, 0.1]] };

export const TOPIC_ROWS: { id: string; n: string; t: ItemType; v: number; s: number }[] = [{ id: "vpn", n: "VPN & remote access", t: "incident", v: 34, s: 4.1 }, { id: "mfa", n: "Password & MFA", t: "incident", v: 29, s: 4.3 }, { id: "screens", n: "Laptops & screens", t: "incident", v: 26, s: 3 }, { id: "printing", n: "Printing", t: "incident", v: 15, s: 3.3 }, { id: "licences", n: "Software licences", t: "request", v: 38, s: 3.8 }, { id: "mailbox", n: "Mailbox & shared access", t: "request", v: 31, s: 4.2 }, { id: "starters", n: "New starters", t: "request", v: 22, s: 3.4 }, { id: "hardware", n: "Hardware orders", t: "request", v: 27, s: 2.8 }, { id: "policy", n: "Policies & how-to", t: "conversation", v: 61, s: 4.1 }, { id: "kb-how", n: "How-to articles", t: "knowledge", v: 17, s: 3.9 }, { id: "kb-fix", n: "Troubleshooting articles", t: "knowledge", v: 14, s: 3.5 }, { id: "kb-policy", n: "Policy articles", t: "knowledge", v: 7, s: 3.8 }];

export const BAND_SPREAD: number[] = [-1.3, -0.9, -0.6, -0.4, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8];

export const TOPIC_OF_TICKET: Record<string, [string, string]> = { "VPN drops on every call": ["net", "vpn"], "Excel crashes on the finance workbook": ["office", "licences"], "Printer on 3rd floor is offline": ["print", "printing"], "Laptop freezes in Teams": ["device", "screens"], "Locked out after phone swap": ["signin", "mfa"], "Second screen not detected": ["device", "screens"], "Figma editor access": ["sw", "licences"], "New starter laptop and accounts": ["starter", "starters"], "Second monitor for my desk": ["order", "hardware"], "Shared mailbox access": ["access", "mailbox"], "VPN token for a contractor": ["access", "vpn"], "Adobe licence": ["sw", "licences"], "How do I reset MFA?": ["howto", "policy"], "Where is the VPN guide?": ["howto", "policy"], "Guest Wi-Fi password": ["howto", "policy"], "Travel expense policy": ["policy", "policy"], "How do I book a desk?": ["howto", "policy"], "Holiday calendar for 2027": ["policy", "policy"], "Reset MFA article": ["guides", "kb-how"], "VPN setup article": ["guides", "kb-how"], "Printer guide": ["fixes", "kb-fix"], "Laptop refresh policy": ["policies", "kb-policy"] };

export const LOW_CONF_PER_MONTH: Record<ItemType, number> = { incident: 14, request: 9, conversation: 6, knowledge: 4 };

export const FAILED_PER_MONTH: Record<ItemType, number> = { incident: 3, request: 2, conversation: 1, knowledge: 1 };

export const UNSCORED_SAMPLES: { id: string; t: ItemType; topic: string; why: string }[] = [{ id: "INC-1131", t: "incident", topic: "Teams calls drop on hotel Wi-Fi", why: "The conversation was too long to read in full. Retrying with the summary." }, { id: "REQ-2077", t: "request", topic: "Visio licence for a contractor", why: "The approval record could not be read from the service desk. Retrying tonight." }, { id: "INC-1142", t: "incident", topic: "Outlook search returns nothing", why: "The scorer timed out. Retrying in the next run." }, { id: "KB-3019", t: "knowledge", topic: "Printer driver article", why: "The source runbook link is broken, so the steps could not be checked." }, { id: "CONV-5133", t: "conversation", topic: "Where do I find my payslip?", why: "The answer linked to a page the scorer cannot open." }];

export const GROUPS: { n: string; share: number; off: number }[] = [{ n: "Service Desk", share: 0.46, off: 0.2 }, { n: "Endpoint", share: 0.31, off: -0.35 }, { n: "Apps", share: 0.23, off: 0.25 }];

export const RUBRIC_OK_WHY: Record<string, string> = { "r-correct": "The fix solved it and the employee confirmed it works.", "r-note": "Root cause and the steps taken are recorded in order.", "r-clear": "Plain language, and the next step was stated.", "r-tone": "Acknowledged that this was blocking the employee\u2019s work.", "r-first": "First reply in 4 minutes.", "r-sla": "Closed 6 hours before the SLA was due.", "r-hand": "Reached the right team first time.", "r-policy": "Links to the current policy.", "r-steps": "Each step has an expected result.", "r-follow": "Short steps with screenshots.", "r-review": "Owner and review date shown." };

export const CRITERION_FAIL_WHY: Record<string, string> = { "Steps match a knowledge article or known fix": "The steps taken do not match any known fix or article.", "Employee confirms it works": "Closed without the employee confirming it works.", "A workaround is given as the fix": "A workaround was given as the fix. The cause is still there.", "Reopened within 7 days": "The employee reopened it 3 days later.", "Root cause recorded": "The note says what was done, but not what caused it.", "Steps listed in order": "The steps in the note are out of order.", "Note is empty or one line": "The resolution note is one line.", "Plain language, no jargon": "Replies used terms like \u201CMDM profile\u201D without explaining them.", "Next step stated": "The last reply did not say what happens next.", "Asks the employee to repeat details": "Asked the employee for the device model already in the ticket.", "Acknowledges the impact": "Did not acknowledge that this was blocking the employee\u2019s work.", "Blames the employee": "Told the employee they had set it up wrong.", "Replied within 15 minutes": "First reply came after 2 hours.", "No reply within business hours": "No reply until the next business day.", "Closed before the SLA due time": "Closed 3 hours after the SLA was due.", "SLA breached": "The SLA was breached by 3 hours.", "Two or fewer reassignments": "Reassigned three times before it reached the right team.", "Sent back to the same group twice": "Sent back to the Service Desk twice.", "Links to the current policy": "Does not link to the current policy.", "States a retired process": "Describes a process that was retired last year.", "Each step has an expected result": "Two steps do not say what the employee should see.", "Missing a required step": "Leaves out signing out and back in, so the fix does not work on its own.", "Short steps with screenshots": "Long paragraphs and no screenshots.", "Written for IT staff only": "Written for IT staff, with terms an employee would not know.", "Owner and review date shown": "No review date is shown.", "No owner": "The article has no owner." };

export const FLOW_DELTA: number[] = [0.4, 0.2, -0.1];

export const GROUP_COLORS: string[] = ["var(--ch-1)", "var(--ch-2)", "var(--ch-4)"];

export const CATEGORY_COLORS: string[] = ["var(--ch-1)", "var(--ch-2)", "var(--ch-3)", "var(--ch-4)", "var(--ch-0)"];

export const WORK_TABS: { id: string; n: string }[] = [{ id: "all", n: "All requester work" }, { id: "incident", n: "Incidents" }, { id: "request", n: "Service requests" }, { id: "conversation", n: "Conversations" }];

export const DEFAULT_BANDS: Record<ItemType, [number, number]> = { incident: [3, 4], request: [3, 4], conversation: [3, 4], knowledge: [3, 4] };

export const BAND_ROWS: { id: ItemType; name: string }[] = [{ id: "incident", name: "Incidents" }, { id: "request", name: "Service requests" }, { id: "conversation", name: "Conversations" }, { id: "knowledge", name: "Knowledge" }];

export const BAND_INFO: { k: 'warn' | 'brand' | 'ok'; g: string; n: string }[] = [{ k: "warn", g: "\u25B2", n: "Needs improvement" }, { k: "brand", g: "\u25CF", n: "Acceptable" }, { k: "ok", g: "\u2713", n: "On target" }];

export const CHANNELS: string[] = ["All channels", "Slack", "Teams", "Portal"];

export const VIEW_BY: { id: string; n: string; of: string }[] = [{ id: "flow", n: "Work handled", of: "how the work was handled" }, { id: "group", n: "Group", of: "group" }, { id: "cat", n: "Rubric category", of: "rubric category" }];

export const PERIODS_META: Record<string, { n: string; vol: number; at: string; of: string }> = { "1d": { n: "Every day", vol: 41, at: "every day", of: "the past day" }, "1w": { n: "Every week", vol: 290, at: "every week", of: "the past week" }, "1m": { n: "Every month", vol: 1240, at: "every month", of: "the past month" }, "6m": { n: "Every 6 months", vol: 7020, at: "every 6 months", of: "the past 6 months" } };

export const HANDLING: Record<string, { n: string; hint: string; buckets: string[] }> = { autonomous: { n: "Autonomous", hint: "AI resolved it with no human involved", buckets: ["A"] }, "human-handled": { n: "Human Handled", hint: "A human worked it, with or without AI help", buckets: ["S", "H"] }, "human-only": { n: "Human Only", hint: "A human resolved it with no AI help", buckets: ["H"] } };

export const BUCKET_SHARE: Record<string, number> = { A: 0.35, S: 0.25, H: 0.4 };

export const STATUS_SHARE: Record<string, number> = { Resolved: 0.7, Closed: 0.3 };

export const FIELDS: Record<string, { n: string; v: string[] }> = { urgency: { n: "Urgency", v: ["High", "Medium", "Low"] }, priority: { n: "Priority", v: ["Urgent", "High", "Medium", "Low"] }, type: { n: "Ticket type", v: ["Incident", "Service request"] }, source: { n: "Source", v: ["Portal", "Email", "Chat", "Phone"] }, group: { n: "Group", v: ["Service Desk", "Network", "Desktop Support", "Field Services"] } };

/** `k4`, `x1`, `Fbe`, `Vbe`: period tables. */
export const PERIOD_DAYS: Record<string, number> = { 1: 1, 7: 7, 30: 30, 90: 90, 180: 180 };
export const PERIOD_NAME: Record<string, string> = { 1: 'day', 7: '7 days', 30: '30 days', 90: '90 days', 180: '6 months' };
export const PERIOD_OPTIONS: Record<string, string[]> = { '1d': ['1', '7', '30', '90'], '1w': ['7', '30', '90'], '1m': ['30', '90'], '6m': ['180'] };
export const CADENCE_DAYS: Record<string, number> = { '1d': 1, '1w': 7, '1m': 30, '6m': 180 };

/** `y2`... the build's sample size at which a chart point turns hollow. */
export const LOW_ITEMS_AT = 4;
