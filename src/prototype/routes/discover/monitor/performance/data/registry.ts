// Registries are DATA: a new Worker, handling path, pivot or criterion type plugs in here with no UI change.
import type { CriterionType, HumanAgent, Job, PathId, PersonaId, Person, Question, RecordType, Worker, Workspace } from './types'

export const TODAY = new Date('2026-10-23T12:00:00Z')
export const DAY = 86400000
export const START = new Date(TODAY.getTime() - 56 * DAY)

export const WORKSPACES: Workspace[] = [
  { id: 'ws-it', name: 'IT Helpdesk' },
  { id: 'ws-emp', name: 'Employee Services' },
]
export const GROUPS = ['Service Desk', 'Endpoint', 'Apps']

export const WORKERS: Worker[] = [
  { id: 'ticket-resolver', name: 'Ticket Resolver', type: 'digital', function: 'IT Support', workspaces: ['ws-it', 'ws-emp'], groups: GROUPS, status: 'active', recordTypes: ['incident', 'request'] },
  { id: 'knowledge-curator', name: 'Knowledge Curator', type: 'digital', function: 'Knowledge Management', workspaces: ['ws-it'], groups: ['Service Desk'], status: 'active', cycleBased: true, recordTypes: ['knowledge'] },
  { id: 'workspace-concierge', name: 'Employee Concierge', type: 'digital', function: 'IT Support', workspaces: ['ws-emp'], groups: ['Service Desk', 'Apps'], status: 'active', recordTypes: ['request'] },
  { id: 'software-handler', name: 'Software Handler', type: 'digital', function: 'IT Support', workspaces: ['ws-it', 'ws-emp'], groups: ['Apps', 'Service Desk'], status: 'active', recordTypes: ['incident', 'request'] },
  { id: 'hardware-handler', name: 'Hardware Handler', type: 'digital', function: 'IT Support', workspaces: ['ws-it'], groups: ['Endpoint'], status: 'active', recordTypes: ['incident', 'request'] },
]
export const workerName = (id?: string) => WORKERS.find((w) => w.id === id)?.name ?? 'Unknown Worker'

export const AGENTS: HumanAgent[] = [
  { id: 'a-priya', name: 'Priya Nair', group: 'Service Desk' },
  { id: 'a-luis', name: 'Luis Romero', group: 'Endpoint' },
  { id: 'a-hana', name: 'Hana Kim', group: 'Apps' },
  { id: 'a-tomas', name: 'Tomás Silva', group: 'Service Desk' },
  { id: 'a-aisha', name: 'Aisha Bello', group: 'Endpoint' },
]
export const agentName = (id?: string) => AGENTS.find((a) => a.id === id)?.name ?? 'Unknown agent'

export const PEOPLE: Person[] = [
  { id: 'p-maya', name: 'Maya Chen', role: 'Functional manager, IT Support' },
  { id: 'p-sam', name: 'Sam Ortiz', role: 'Director, IT Services' },
  { id: 'p-dana', name: 'Dana Whitfield', role: 'Executive sponsor' },
  { id: 'p-omar', name: 'Omar Haddad', role: 'Supervisor, Service Desk' },
  { id: 'p-lena', name: 'Lena Fischer', role: 'Supervisor, Endpoint' },
  { id: 'p-ravi', name: 'Ravi Menon', role: 'Worker builder / admin' },
]

export const JOBS: Job[] = [
  { id: 'j-resolve-incident', name: 'Resolve incident', recordType: 'incident', workerIds: ['ticket-resolver'], paths: ['autonomous', 'assistive'] },
  { id: 'j-fix-software', name: 'Fix software issue', recordType: 'incident', workerIds: ['software-handler'], paths: ['autonomous', 'assistive'] },
  { id: 'j-fix-hardware', name: 'Fix hardware issue', recordType: 'incident', workerIds: ['hardware-handler'], paths: ['autonomous', 'assistive'] },
  { id: 'j-human-incident', name: 'Resolve incident (human)', recordType: 'incident', workerIds: [], paths: ['human', 'assistive'], human: true },
  { id: 'j-fulfil-request', name: 'Fulfil service request', recordType: 'request', workerIds: ['workspace-concierge', 'ticket-resolver'], paths: ['autonomous', 'assistive'] },
  { id: 'j-provision-software', name: 'Provision software access', recordType: 'request', workerIds: ['software-handler'], paths: ['autonomous', 'assistive'] },
  { id: 'j-order-hardware', name: 'Order hardware', recordType: 'request', workerIds: ['hardware-handler'], paths: ['autonomous', 'assistive'] },
  { id: 'j-human-request', name: 'Fulfil request (human)', recordType: 'request', workerIds: [], paths: ['human', 'assistive'], human: true },
  { id: 'j-create-article', name: 'Create article', recordType: 'knowledge', workerIds: ['knowledge-curator'], paths: ['autonomous'] },
  { id: 'j-refresh-article', name: 'Refresh stale article', recordType: 'knowledge', workerIds: ['knowledge-curator'], paths: ['autonomous'] },
]
export const jobName = (id: string) => JOBS.find((j) => j.id === id)?.name ?? id

export interface JobRubricMeta { jobId: string; status: 'Out of the box' | 'Customised'; lastEdited: string; hasDraft?: boolean }
export const JOB_RUBRIC_META: JobRubricMeta[] = [
  { jobId: 'j-resolve-incident', status: 'Customised', lastEdited: '2026-10-09' },
  { jobId: 'j-fix-software', status: 'Customised', lastEdited: '2026-10-09', hasDraft: true },
  { jobId: 'j-fix-hardware', status: 'Out of the box', lastEdited: '2026-08-05' },
  { jobId: 'j-human-incident', status: 'Out of the box', lastEdited: '2026-08-05' },
  { jobId: 'j-fulfil-request', status: 'Customised', lastEdited: '2026-10-02' },
  { jobId: 'j-provision-software', status: 'Customised', lastEdited: '2026-10-02' },
  { jobId: 'j-order-hardware', status: 'Out of the box', lastEdited: '2026-08-12' },
  { jobId: 'j-human-request', status: 'Out of the box', lastEdited: '2026-08-12' },
  { jobId: 'j-create-article', status: 'Customised', lastEdited: '2026-10-01' },
  { jobId: 'j-refresh-article', status: 'Out of the box', lastEdited: '2026-07-20' },
]

export const RECORD_TYPES: { id: RecordType; label: string; plural: string }[] = [
  { id: 'incident', label: 'Incident', plural: 'Incidents' },
  { id: 'request', label: 'Service request', plural: 'Service requests' },
  { id: 'knowledge', label: 'Knowledge', plural: 'Knowledge' },
]
export const typeLabel = (t: RecordType) => RECORD_TYPES.find((r) => r.id === t)!.plural

export const PATHS: { id: PathId; label: string; blurb: string }[] = [
  { id: 'autonomous', label: 'Autonomous', blurb: 'Digit Workers only' },
  { id: 'assistive', label: 'Assistive', blurb: 'Digit Worker, then a human with copilot' },
  { id: 'human', label: 'Human', blurb: 'No Digit Worker involved' },
]

// Drill-down pivots per handling path (data, not code)
export const PIVOTS: Record<PathId, { id: string; label: string }[]> = {
  autonomous: [{ id: 'chain', label: 'Worker chains' }, { id: 'worker', label: 'Workers' }],
  assistive: [{ id: 'handover', label: 'Handover reason' }, { id: 'dropoff', label: 'Drop-off stage' }, { id: 'dwjob', label: 'Successful DW jobs' }],
  human: [{ id: 'topic', label: 'Topic' }, { id: 'group', label: 'Group' }, { id: 'agent', label: 'Agent' }],
}

// Criterion types come from a registry so new types can be added.
export const CRITERION_TYPES: Record<CriterionType, { label: string; blurb: string; weighted: boolean }> = {
  computed: { label: 'Computed', blurb: 'Calculated exactly from ticket data', weighted: true },
  judgment: { label: 'Judgment', blurb: 'Rated by an LLM or an SME sample', weighted: true },
  gate: { label: 'Gate', blurb: 'A breach fails the score', weighted: false },
}

export const QUESTIONS: Record<Question, { short: string; title: string; hint: string }> = {
  1: { short: 'Done', title: 'Was the job done?', hint: 'Computed' },
  2: { short: 'Right', title: 'Was it done right?', hint: 'Judgment' },
  3: { short: 'Outcome', title: 'Did it have the intended outcome?', hint: 'Computed' },
  4: { short: 'Trustworthy', title: 'Is it trustworthy?', hint: 'Gate: never weighted' },
  5: { short: 'Efficient', title: 'Was it done efficiently?', hint: 'Computed' },
}

export const SOURCES = ['ticket field', 'conversation', 'article', 'outcome link', 'SME sample'] as const

export const PERSONAS: { id: PersonaId; name: string; blurb: string }[] = [
  { id: 'manager', name: 'Functional manager', blurb: 'Defines good, sets targets, drills into items for their function' },
  { id: 'supervisor', name: 'Supervisor', blurb: 'Reads scores for their groups. Cannot configure' },
  { id: 'director', name: 'Director / AVP', blurb: 'Portfolio view across all Workers, co-sets rubrics' },
  { id: 'exec', name: 'Executive sponsor', blurb: 'No Performance tab. Receives a forwarded digest' },
  { id: 'admin', name: 'Worker builder / admin', blurb: 'Configures rubrics, manages access and usage' },
  { id: 'agent', name: 'Human agent', blurb: 'No Performance tab. Sees scores on tickets they resolved' },
]

export const MONTHLY_VOLUME: Record<RecordType, number> = { incident: 900, request: 700, knowledge: 250 }
export const ALLOWANCE: Record<RecordType, number> = { incident: 600, request: 500, knowledge: 200 }
export const LOW_VOLUME_THRESHOLD = 'To be decided'

export const TOPICS: Record<RecordType, string[]> = {
  incident: ['VPN & network', 'Password & MFA', 'Laptop performance', 'Email & calendar', 'Printer', 'Software crash', 'Display & peripherals'],
  request: ['New hire setup', 'Software access', 'Hardware order', 'Shared mailbox'],
  knowledge: ['How-to', 'Troubleshooting', 'Policy'],
}
