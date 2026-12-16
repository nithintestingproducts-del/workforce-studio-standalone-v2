export type PersonaId = 'manager' | 'supervisor' | 'director' | 'exec' | 'admin' | 'agent'
export type RecordType = 'incident' | 'request' | 'knowledge'
export type PathId = 'autonomous' | 'assistive' | 'human'
export type CriterionType = 'computed' | 'judgment' | 'gate'
export type Question = 1 | 2 | 3 | 4 | 5
export type Source = 'ticket field' | 'conversation' | 'article' | 'outcome link' | 'SME sample'

export interface Worker {
  id: string
  name: string
  type: 'digital' | 'human'
  function: string
  workspaces: string[]
  groups: string[]
  status: 'active' | 'paused' // paused: future kill switch
  cycleBased?: boolean
  recordTypes: RecordType[]
}
export interface Workspace { id: string; name: string }
export interface Job { id: string; name: string; recordType: RecordType; workerIds: string[]; paths: PathId[]; human?: boolean }
export interface HumanAgent { id: string; name: string; group: string }

export interface Target { op: '>=' | '<=' | '=' ; value: number; unit?: string }
export interface Calculation { measure: string; field: string; condition: string }
export interface Criterion {
  id: string
  name: string
  question: Question
  type: CriterionType
  definition: string
  llmInstructions?: string
  source?: Source
  calculation?: Calculation
  target?: Target
  /** The PRD marks many targets as proposed or still to be decided. */
  targetStatus?: 'proposed' | 'to be decided'
  weight?: number
  alertOnBreach?: boolean
  // mock-reasoning templates (data, not code)
  hi?: string
  lo?: string
  actualHi?: string
  actualLo?: string
}
export interface RubricVersion {
  version: number
  date: string
  author: string
  note: string
  criteria: Criterion[] // immutable once published
}
export interface Rubric { recordType: RecordType; versions: RubricVersion[] }

export interface CritScore {
  criterionId: string
  score: number
  confidence?: number
  actual: string
  reasoning: string
  passed?: boolean
}
export type Actor = 'dw' | 'dw-before' | 'dw-after' | 'human'
export interface Step {
  actor: Actor
  workerId?: string
  agentId?: string
  jobId: string
  score: number
  rawScore: number
  crits: CritScore[]
  at: string
}
export interface Item {
  id: string
  type: RecordType
  title: string
  path: PathId
  topic: string
  group: string
  workspaceId: string
  category: string
  priority: 'Low' | 'Medium' | 'High'
  date: string
  outcome: string
  agentId?: string
  handoverReason?: string
  dropoffStage?: string
  handoverAt?: string
  rubricVersion: number
  steps: Step[]
  overall: number
  lowConf: boolean
  gate?: { criterionId: string; stepIdx: number }
}
export interface Evaluation { itemId: string; workerId: string; workspaceId: string; handlingPath: PathId; rubricVersion: number; overall: number; confidence: 'high' | 'low'; timestamp: string }

export interface AlertRule {
  trigger: 'trust_gate_breached' // Phase 2: score_band_threshold
  condition: { gateId: string }
  channel: 'slack' | 'teams'
  recipients: string[]
  schedule: 'immediate'
  enabled: boolean
}
export interface Digest { cadence: 'weekly' | 'monthly'; day: string; time: string; channel: 'slack' | 'teams'; recipients: string[] }
export interface Snapshot { id: string; createdAt: string; scope: string; portfolioScore: number; workers: { id: string; score: number; change: number }[] }
export interface Person { id: string; name: string; role: string }

export interface Filters {
  ws: string
  range: string
  from?: string
  to?: string
  type: 'all' | RecordType
  topic?: string
}
