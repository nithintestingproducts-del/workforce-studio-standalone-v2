// Work items for the Dashboard's flow: everything that came in through the Employee Concierge in the
// last 24 hours and how it was resolved, plus the articles the Knowledge Curator drafted. Live adds new
// arrivals every few seconds (`arrivals`).
// The Concierge is the only way in. It answers some in the chat, sends some to a Digit Worker and sends
// the rest straight to a Human. Chats it solves count as Autonomous.
// Seeded, so the numbers are stable between loads. Mock, nothing leaves the browser.
import { JOBS, type WorkerId } from '../../overview/data'
import { CH_W } from './sim'

/** Conversations are incidents or service requests too: the Concierge answers some in the chat. */
export type WIType = 'Incident' | 'Service request' | 'Article'
/**
 * How it came in and where it went: answered in chat by the Concierge, sent by the Concierge to a Digit
 * Worker or straight to a Human, or `direct`: raised straight in the Service desk (no Concierge), which goes to a
 * Human. `kc` is a Knowledge Curator draft.
 */
export type Route = 'chat' | 'dw' | 'human' | 'direct' | 'kc'
/**
 * How it was resolved. Autonomous: the Concierge or a Digit Worker resolved it with no Human. Human assisted:
 * a Digit Worker resolved it but a Human had to approve it. Human only: a Human resolved it (a Worker
 * could not, or it never reached a Worker).
 */
export type End = 'auto' | 'assist' | 'human'
export type DwId = 'tr' | 'sh' | 'hh'
/** `by: 'tr'` on a chat: the Ticket Resolver closed the conversation inside the Concierge chat, so no ticket was created (Deflected). */
export interface WorkItem { id: string; type: WIType; route: Route; end: End; w?: WorkerId; by?: 'tr'; ch: string; subj: string; /** When it came in (ms). */ at: number }

/** The one period the page shares: Where work goes, Digit Workers and How we did. Live is separate and only on the map. */
export type Period = '1h' | '1d' | '7d' | '30d'
export const PERIODS: { k: Period; lab: string }[] = [{ k: '1h', lab: '1 hour' }, { k: '1d', lab: '1 day' }, { k: '7d', lab: '7 days' }, { k: '30d', lab: '30 days' }]
/** The period as a phrase, for notes and sheets. */
export const PERIOD_LAB: Record<Period, string> = { '1h': 'Last hour', '1d': 'Last 24 hours', '7d': 'Last 7 days', '30d': 'Last 30 days' }
export const PERIOD_H: Record<Period, number> = { '1h': 1, '1d': 24, '7d': 168, '30d': 720 }
/** The live map moves every few seconds. */
export const LIVE_WINDOW_H = 0.25
/** What the page shows. Live is the last 15 minutes and keeps ticking, 5 minutes behind (the pipeline's delay); the others are fixed snapshots as of the last update. */
export type MapRange = 'live' | '30m' | '1h' | '1d' | '7d'
export const MAP_RANGES: { k: MapRange; lab: string; long: string; h: number }[] = [
  { k: 'live', lab: 'Live', long: 'Live', h: LIVE_WINDOW_H },
  { k: '30m', lab: '30 minutes', long: 'Last 30 minutes', h: 0.5 }, { k: '1h', lab: '1 hour', long: 'Last hour', h: 1 },
  { k: '1d', lab: '1 day', long: 'Last 24 hours', h: 24 }, { k: '7d', lab: '7 days', long: 'Last 7 days', h: 168 },
]
export const LIVE_MS = 3000
/** The work type tabs. They do not overlap: Conversations are what the Concierge answered in chat; Incidents and Service requests are the rest. */
export type TypeFilter = 'all' | 'Conversation' | WIType
export const TYPE_FILTERS: { k: TypeFilter; lab: string }[] = [{ k: 'all', lab: 'All' }, { k: 'Conversation', lab: 'Conversations' }, { k: 'Incident', lab: 'Incidents' }, { k: 'Service request', lab: 'Service requests' }]
export const DW: DwId[] = ['tr', 'sh', 'hh']

/** The path filter for the whole page: every section and chart shows only work items on the chosen path. */
export type PathFilter = 'all' | End
export const PATH_FILTERS: { k: PathFilter; lab: string }[] = [{ k: 'all', lab: 'All' }, { k: 'auto', lab: 'Autonomous' }, { k: 'assist', lab: 'Human assisted' }, { k: 'human', lab: 'Human only' }]
export const inPath = (x: { end?: End; path?: End }, p: PathFilter) => p === 'all' || (x.end ?? x.path) === p

const DM = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const HM = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
/** The created date window a range covers, ending at `end`: "10:38 to 10:53" within a day, "2 Nov 10:53 to 9 Nov 10:53" across days. */
export function createdWindow(end: number, r: MapRange) {
  const h = MAP_RANGES.find((m) => m.k === r)!.h, a = new Date(end - h * H), b = new Date(end)
  return h < 24 ? `${HM(a)} to ${HM(b)}, ${DM(b)}` : `${DM(a)} ${HM(a)} to ${DM(b)} ${HM(b)}`
}

/** Human only has three sources, and every Human only number shows the split. Colours stay in the Human only family (light, dark, grey) so they never read as Human assisted. */
export type HumanSrc = 'fs' | 'wc' | 'dw'
// Three sources within one path, not three entities, so they step the Human only colour itself
// rather than taking categorical slots. That keeps them tied to Human only everywhere else instead
// of reading as another path.
export const HUMAN_SRC: { k: HumanSrc; lab: string; long: string; c: string }[] = [
  { k: 'fs', lab: 'Service desk', long: 'Raised straight in the Service desk', c: 'color-mix(in srgb, var(--ch-4) 72%, var(--text-strong))' },
  { k: 'wc', lab: 'Concierge', long: 'Sent straight to a Human by the Employee Concierge', c: 'var(--ch-4)' },
  { k: 'dw', lab: 'Digit Workers', long: 'Passed to a Human by a Digit Worker that could not resolve it', c: 'color-mix(in srgb, var(--ch-4) 45%, var(--surface-card))' },
]
/** Where a Human only work item came from, or null when it is not Human only. */
export const humanSrc = (x: WorkItem): HumanSrc | null => (x.end !== 'human' ? null : x.route === 'direct' ? 'fs' : x.route === 'dw' ? 'dw' : 'wc')

/** One definition per measure, for the info tooltips (the data dictionary). */
export const DEF = {
  flow: 'Every work item in the period, from how it came in (through the Employee Concierge or straight into the Service desk) to how it was resolved. Line thickness is the number of work items.',
  chat: 'Incidents and requests resolved in the Employee Concierge chat, by the Concierge or by the Ticket Resolver inside the conversation. No ticket was created. They count as Autonomous.',
  deflected: 'Conversations the Ticket Resolver closed inside the Concierge chat without a ticket being created.',
  unresolved: 'Work items in any status except Resolved or Closed: Open, In progress, Pending, Waiting on requester and Waiting for approval.',
  created: 'Every number on this page counts work items by their created date: when the work item came in. The range sets the created date window.',
  dw: 'Work items the Concierge passed to this Digit Worker because it could not resolve them in chat: resolved, resolved after a Human approval, or passed to a Human because the Worker could not resolve it.',
  auto: 'Resolved with no Human involved: by the Concierge in the chat, or by the Digit Worker the Concierge passed it to.',
  assist: 'A Digit Worker resolved it, but a Human had to approve it first, for example an access or purchase approval.',
  outcomes: 'The path a work item takes. Autonomous: no Human involved, the Concierge or a Digit Worker handles it. Human assisted: a Digit Worker handles it and a Human approves it. Human only: a Human handles it. Each box counts resolved and unresolved work items; select the unresolved count to list them.',
  hu: 'Everything a Human resolves, by where it came from: raised straight in the Service desk, sent by the Employee Concierge, or passed on by a Digit Worker that could not resolve it.',
  human: 'A Human resolved it. It came from one of three places: raised straight in the Service desk, sent by the Employee Concierge, or passed on by a Digit Worker that could not resolve it.',
  fs: 'Tickets raised straight in the Service desk, for example by email, the portal or phone. They do not go through the Concierge and go to a Human.',
  wcItems: 'Conversations the Concierge resolved in the chat itself. Sending work on to a Worker or a Human is not counted.',
  kcItems: 'Solution articles the Knowledge Curator drafted in the period.',
  autoShare: 'Share of this Worker\'s work items resolved with no Human.',
  quality: 'Average rubric score out of 5 on the Performance page, last 30 days.',
  status: 'Running: working on at least one item. Idle: nothing in progress. Status can be up to 5 minutes behind.',
}

const CHAT = ['How do I reset MFA?', 'Where is the VPN guide?', 'Guest Wi-Fi password', 'Printer driver for a Mac', 'Outlook will not sync', 'Request a software licence', 'Access to the finance share', 'Book a meeting room screen']
const TICK = ["Can't log into NetSuite", 'Figma seat for new designer', 'VPN dropping every 10 min', 'Laptop battery swelling', 'Okta MFA reset', 'Adobe licence transfer', 'Monitor flickering', 'New hire laptop', 'Jira access for contractor', 'Printer on 4th floor offline', 'Docking station not detected', 'Slack guest access']
const ARTS = ['Reset MFA on a new phone', 'Connect to the office VPN', 'Request a second monitor', 'Fix Outlook search', 'Book a meeting room', 'Set up a new laptop']

function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/**
 * The mix of paths, from the Performance page's jobs: about a third answered in chat, a third sent to a
 * Digit Worker (resolved, resolved after a Human approval, or passed to a Human), and the rest Human only: sent by the
 * Concierge or raised straight in the Service desk. Incidents and requests are roughly half and half.
 */
const PATHS_W: [Omit<WorkItem, 'id' | 'ch' | 'subj' | 'at' | 'type'>, number][] = [
  [{ route: 'chat', end: 'auto', w: 'wc' }, 40],
  [{ route: 'dw', end: 'auto', w: 'tr' }, 13.3], [{ route: 'dw', end: 'assist', w: 'tr' }, 6.2],
  [{ route: 'dw', end: 'auto', w: 'sh' }, 6.2], [{ route: 'dw', end: 'assist', w: 'sh' }, 4.4],
  [{ route: 'dw', end: 'auto', w: 'hh' }, 7.1], [{ route: 'dw', end: 'assist', w: 'hh' }, 6.2],
  [{ route: 'dw', end: 'human', w: 'tr' }, 2.6], [{ route: 'dw', end: 'human', w: 'sh' }, 1.2], [{ route: 'dw', end: 'human', w: 'hh' }, 1.4],
  [{ route: 'human', end: 'human' }, 12.5],
  [{ route: 'direct', end: 'human' }, 14],
]
/** Tickets raised straight in the Service desk come by these channels. */
const DIRECT_CH: [string, number][] = [['Email', 6], ['Portal', 5], ['Phone', 3]]
const weighted = <T,>(R: () => number, p: [T, number][]) => { let r = R() * p.reduce((s, x) => s + x[1], 0); for (const [v, n] of p) if ((r -= n) <= 0) return v; return p[0][0] }
let seq = 5100
/** One requester work item that came in at `at`. */
export function makeItem(R: () => number, at: number): WorkItem {
  const path = weighted(R, PATHS_W)
  // The Software and Hardware Handlers fulfil service requests; everything else is roughly half incidents.
  const type: WIType = path.w === 'sh' || path.w === 'hh' ? 'Service request' : R() < 0.52 ? 'Incident' : 'Service request'
  const pre = path.route === 'chat' ? 'CH' : type === 'Incident' ? 'INC' : 'SR'
  // Just under half of the chats are closed by the Ticket Resolver inside the conversation (Deflected).
  const by = path.route === 'chat' && R() < 0.45 ? { by: 'tr' as const } : {}
  const ch = weighted(R, path.route === 'direct' ? DIRECT_CH : CH_W.map(([c, w]) => [c, w] as [string, number]))
  return { ...path, ...by, type, at, id: `${pre}-${seq++}`, ch, subj: (path.route === 'chat' ? CHAT : TICK)[Math.floor(R() * (path.route === 'chat' ? CHAT : TICK).length)] }
}

/** When the page loads; every item's time is relative to it. */
export const ANCHOR = Date.now()
const H = 3_600_000
/** The last 30 days, busier in working hours and quieter at weekends: about 22 work items an hour at the weekday peak. Plus article drafts. */
export const WORK_ITEMS: WorkItem[] = (() => {
  const R = mulberry32(29), out: WorkItem[] = []
  for (let m = 0; m < 30 * 24 * 60; m++) {
    const t = ANCHOR - m * 60_000, dt = new Date(t), hr = dt.getHours(), wk = dt.getDay() % 6 === 0 ? 0.35 : 1, rate = (hr >= 8 && hr < 18 ? 0.36 : hr >= 6 && hr < 21 ? 0.14 : 0.04) * wk
    if (R() < rate) out.push(makeItem(R, t - Math.floor(R() * 60_000)))
  }
  for (const k of [3, 15, 30, 60, 100, 170, 260, 330, 420, 520, 610, 700]) out.push({ type: 'Article', route: 'kc', end: 'auto', w: 'kc', at: ANCHOR - k * H, id: `KB-${seq++}`, ch: '–', subj: ARTS[k % ARTS.length] })
  return out
})()

/** Work that arrived around `now`: usually none or one every few seconds. Live adds these every `LIVE_MS`; an update adds them for the time since the last one. */
export function arrivals(now: number, R = Math.random): WorkItem[] {
  const n = R() < 0.45 ? 0 : R() < 0.85 ? 1 : 2
  return Array.from({ length: n }, () => makeItem(R, now - Math.floor(R() * 2000)))
}

export const ageH = (x: WorkItem, now: number) => Math.max(0, (now - x.at) / H)
export const inPeriod = (x: WorkItem, p: Period, now: number) => ageH(x, now) < PERIOD_H[p]
/** The map: the last 15 minutes in Live, or the chosen range. */
export const inLive = (x: WorkItem, now: number, r: MapRange = 'live') => ageH(x, now) < MAP_RANGES.find((m) => m.k === r)!.h
export const inType = (x: WorkItem, t: TypeFilter) => (t === 'all' ? x.type !== 'Article' : t === 'Conversation' ? x.route === 'chat' : x.type === t && x.route !== 'chat')

/** What this persona can see: Concierge work needs the Concierge in scope; a Worker's work needs that Worker. */
export function visible(items: WorkItem[], scope: WorkerId[]) {
  const wc = scope.includes('wc')
  return items.filter((x) => (x.route === 'direct' ? true : x.route === 'dw' || x.route === 'kc' ? scope.includes(x.w!) : wc))
}

/** In Live a new work item crosses the map left to right: it is in its channel and way in at once, reaches its
 * Digit Worker or a Human after `HAND_MS`, and is resolved after `DONE_MS` (a Human takes `HAND_MS` longer). */
export const HAND_MS = 6000, DONE_MS = 15000
/** When an item reaches the Human card and when it is resolved, in ms after it came in. */
const toHuman = (x: WorkItem) => (x.route === 'dw' ? DONE_MS : HAND_MS)
const toDone = (x: WorkItem) => (x.route === 'chat' ? HAND_MS : x.end === 'human' ? toHuman(x) + DONE_MS - HAND_MS : DONE_MS)
/** In Live, whether a work item that came in moments ago has reached its end yet. */
export const isDone = (x: WorkItem, now: number) => now - x.at >= toDone(x)

/** Counts for the map. With `now`, items that came in moments ago only count as far as they have got. */
export function flowOf(items: WorkItem[], now = Infinity) {
  const n = (f: (x: WorkItem) => boolean) => items.filter(f).length
  const age = (x: WorkItem) => now - x.at
  const done = (x: WorkItem) => age(x) >= toDone(x), hand = (x: WorkItem) => age(x) >= HAND_MS, atHu = (x: WorkItem) => age(x) >= toHuman(x)
  const per = Object.fromEntries(DW.map((w) => [w, {
    auto: n((x) => x.w === w && x.end === 'auto' && done(x)), assist: n((x) => x.w === w && x.end === 'assist' && done(x)),
    moved: n((x) => x.w === w && x.end === 'human' && atHu(x)), wip: n((x) => x.w === w && hand(x) && age(x) < DONE_MS),
  }])) as Record<DwId, { auto: number; assist: number; moved: number; wip: number }>
  const chat = n((x) => x.route === 'chat' && done(x)), direct = n((x) => x.route === 'direct')
  const passed = n((x) => x.route !== 'direct' && x.route !== 'chat' && hand(x))
  const src = Object.fromEntries(HUMAN_SRC.map((h) => [h.k, n((x) => humanSrc(x) === h.k && atHu(x))])) as Record<HumanSrc, number>
  const humanDone = n((x) => x.end === 'human' && done(x))
  // Each channel feeds the Concierge, Service desk directly, or both (email does both).
  const names = [...new Set([...CH_W.map(([c]) => c), ...DIRECT_CH.map(([c]) => c)])]
  const channels = names.map((c) => ({ c, n: n((x) => x.ch === c), wc: n((x) => x.ch === c && x.route !== 'direct'), fs: n((x) => x.ch === c && x.route === 'direct') }))
  const assist = DW.reduce((s, w) => s + per[w].assist, 0)
  return { total: items.length, viaWc: items.length - direct, direct, chat, passed, human: src.fs + src.wc + src.dw, humanDone, src, per, channels, auto: chat + DW.reduce((s, w) => s + per[w].auto, 0), assist }
}

/** Quality per Worker: its jobs' rubric scores weighted by volume, as on the Performance page. */
export function quality(w: WorkerId) {
  const js = JOBS.filter((j) => j.w === w), v = js.reduce((s, j) => s + j.v, 0)
  return v ? js.reduce((s, j) => s + j.s * j.v, 0) / v : null
}

export const ago = (h: number) => (h < 1 / 60 ? 'just now' : h < 1 ? `${Math.max(1, Math.round(h * 60))}m ago` : `${Math.round(h)}h ago`)
