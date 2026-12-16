import type { CrewConfig, CrewRequest } from './crewTypes';
import type { DigitMode, TagMode } from './flowState';

/** What is on screen at one moment of the crew flow. The picture is drawn from this and nothing else. */
export type Stroke = 'req' | 'ans' | 'hand';
export type MemberMode = 'rest' | 'read' | 'busy' | 'done' | 'stop';
export type Member = { mode: MemberMode; sub: string; teamOn: boolean };
export type CrewComet = { kind: Stroke; line: 0 | 1 | 2; dir: 'out' | 'back'; ms: number; id: number };

export type CrewState = {
  scene: string;
  /** The channel the employee asked in is lit; `ping` counts up each time it should pulse, `pingAnswer` turns the pulse green. */
  channelOn: boolean;
  ping: number;
  pingAnswer: boolean;
  /** The three connectors (channel to ticket, ticket to Concierge, Concierge to worker): drawn or not, and the colour each is drawn in. */
  lines: [boolean, boolean, boolean];
  stroke: [Stroke, Stroke, Stroke];
  card: boolean;
  words: number;
  person: boolean;
  reply: boolean;
  digit: DigitMode;
  cardLive: boolean;
  /** Concierge's four steps: one is shown at a time. */
  tags: TagMode[];
  members: Record<string, Member>;
  /** How many lines of the summary the team has been given. */
  summary: number;
  /** The handover route is shown, and the summary chip runs along it (`id` counts up per run). */
  hand: boolean;
  chip: { id: number; ms: number } | null;
  comet: CrewComet | null;
  wave: { strength: number; id: number } | null;
  caption: string;
};

export const requestOf = (crew: CrewConfig, key: string): CrewRequest => crew.requests.find((r) => r.key === key) ?? crew.requests[0]!;

/** Who takes part in a request: the worker, your team when it cannot finish, and your knowledge when Concierge reads it. */
export const involvedIn = (r: CrewRequest): string[] => [r.worker, ...(r.team ? ['team'] : []), ...(r.knowledge ? ['knowledge'] : [])];

const freshMembers = (crew: CrewConfig): CrewState['members'] => Object.fromEntries(crew.crew.map((m) => [m.key, { mode: 'rest' as MemberMode, sub: m.sub, teamOn: false }]));

export const initialCrewState = (crew: CrewConfig, key: string): CrewState => ({
  scene: key, channelOn: false, ping: 0, pingAnswer: false, lines: [false, false, false], stroke: ['req', 'req', 'req'],
  card: false, words: 0, person: false, reply: false, digit: 'sleep', cardLive: false, tags: crew.steps.map(() => 'off' as TagMode),
  members: freshMembers(crew), summary: 0, hand: false, chip: null, comet: null, wave: null, caption: crew.idle,
});

/** The finished frame of a request, with no movement: what reduced motion shows. The answer is back and Concierge has replied. */
export const finalCrewState = (crew: CrewConfig, key: string): CrewState => {
  const r = requestOf(crew, key);
  const members = freshMembers(crew);
  members[r.worker] = r.team ? { mode: 'stop', sub: crew.stopped, teamOn: false } : { mode: 'done', sub: crew.handedBack, teamOn: false };
  if (r.team) members.team = { mode: 'rest', sub: crew.teamGot, teamOn: true };
  return {
    ...initialCrewState(crew, key), channelOn: true, lines: [true, true, true], stroke: ['ans', 'ans', r.team ? 'hand' : 'ans'], card: true, words: Number.MAX_SAFE_INTEGER,
    person: true, reply: true, digit: 'idle', cardLive: true, tags: crew.steps.map((_, i) => (i === crew.steps.length - 1 ? 'settle' : 'off') as TagMode),
    members, summary: r.summary?.length ?? 0, hand: Boolean(r.team), caption: r.captions[3],
  };
};
