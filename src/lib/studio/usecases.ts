import type { WorkerId } from './types';

/**
 * What a person can choose to automate on the Overview. Each choice comes with the digital workers it needs,
 * and the setup flow then asks only what that choice needs. Example requests and results are illustrative.
 */
export type UseCaseId = 'access' | 'software' | 'device' | 'kb';
export type UseCaseQuestion = 'handover' | 'channels' | 'approver';

export type UseCase = {
  id: UseCaseId;
  /** The row's title, and the setup header's eyebrow when it is the only choice. */
  title: string;
  /** Short form, for joined eyebrows. */
  short: string;
  outcome: string;
  /** The scene on the left of the row. Decorative: everything it says is in the text too. */
  example: { request: string; result: string; leadWorker: WorkerId; kind: 'chat' | 'article' };
  workers: WorkerId[];
  tag?: string;
  tint: string;
  questions: UseCaseQuestion[];
  testPrompts: string[];
};

/** Workers always read in this order, whatever the choice. */
export const WORKER_ORDER: readonly WorkerId[] = ['wc', 'tr', 'sh', 'hh', 'kc'];

export const USE_CASE_ORDER: readonly UseCaseId[] = ['access', 'software', 'device', 'kb'];

export const USE_CASES: Record<UseCaseId, UseCase> = {
  access: {
    id: 'access',
    title: 'Fix VPN, password and access issues',
    short: 'VPN and access',
    outcome: 'Employees ask in Slack. It’s fixed in the same chat.',
    example: { request: 'My VPN keeps dropping', result: 'Ticket Resolver fixed it', leadWorker: 'tr', kind: 'chat' },
    workers: ['wc', 'tr', 'kc'],
    tag: 'Most common',
    tint: '#EAF1FE',
    questions: ['handover', 'channels', 'approver'],
    testPrompts: ['My VPN keeps dropping', 'I can’t open the finance share'],
  },
  software: {
    id: 'software',
    title: 'Handle software requests',
    short: 'Software requests',
    outcome: 'Checked against your policy, approved, then installed.',
    example: { request: 'Can I get Figma?', result: 'Approved and installed', leadWorker: 'sh', kind: 'chat' },
    workers: ['wc', 'sh'],
    tint: '#F4EDFE',
    questions: ['handover', 'channels'],
    testPrompts: ['Can I get Figma?'],
  },
  device: {
    id: 'device',
    title: 'Get people the devices they need',
    short: 'Devices',
    outcome: 'Eligibility checked, device reserved, pickup sorted.',
    example: { request: 'I need a new laptop', result: 'Laptop reserved', leadWorker: 'hh', kind: 'chat' },
    workers: ['wc', 'hh'],
    tint: '#FFF2E6',
    questions: ['handover', 'channels'],
    testPrompts: ['My laptop battery dies in an hour'],
  },
  kb: {
    id: 'kb',
    title: 'Keep your knowledge base accurate',
    short: 'Knowledge base',
    outcome: 'Finds stale articles and drafts the fix. Nothing publishes without you.',
    example: { request: 'Connect to VPN', result: 'Draft ready for review', leadWorker: 'kc', kind: 'article' },
    workers: ['kc'],
    tint: '#FDEEF3',
    questions: ['approver'],
    testPrompts: ['This article is out of date'],
  },
};

export const useCaseList = (): UseCase[] => USE_CASE_ORDER.map((id) => USE_CASES[id]);

/** The workers a set of choices needs, with no repeats, always in reading order. */
export const teamOf = (ids: readonly UseCaseId[]): WorkerId[] =>
  WORKER_ORDER.filter((worker) => ids.some((id) => USE_CASES[id].workers.includes(worker)));

/** The questions those choices need, in the order they are asked. */
export const questionsOf = (ids: readonly UseCaseId[]): UseCaseQuestion[] =>
  (['handover', 'channels', 'approver'] as UseCaseQuestion[]).filter((q) => ids.some((id) => USE_CASES[id].questions.includes(q)));

export const estimateFor = (workers: number) => `About ${workers + 1} minutes`;
export const countLabel = (n: number) => `${n} digital ${n === 1 ? 'worker' : 'workers'}`;

/** What the setup header calls the choice: its own title, "Automate all of it", or the short names joined. */
export function useCaseLabel(ids: readonly UseCaseId[]): string {
  if (ids.length === 1) return USE_CASES[ids[0]!].title;
  if (ids.length >= USE_CASE_ORDER.length) return 'Automate all of it';
  return ids.map((id) => USE_CASES[id].short).join(', ');
}

/** Example prompts the Test step offers for these choices. */
export const promptsOf = (ids: readonly UseCaseId[]): string[] => [...new Set(ids.flatMap((id) => USE_CASES[id].testPrompts))];
