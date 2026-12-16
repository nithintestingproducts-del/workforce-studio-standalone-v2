/*
  What a skill or a connection fix looks like, for the insights whose fix is not a workflow.
  A skill is something a worker learns to do (what it is told, what it reads, what it must not
  do). A connection is access to another app (which permissions it holds). All of it is mock.
*/

export type SkillSpec = {
  worker: string;
  name: string;
  /** What employees say that starts the skill. */
  asks: string[];
  instructions: string;
  sources: { id: string; name: string; kind: 'Knowledge' | 'Connection'; note: string }[];
  guardrails: { id: string; text: string }[];
  /** Example exchanges with the skill on, one per ask. */
  examples: { ask: string; reply: string; cite: string }[];
};

export type ConnectionSpec = {
  app: string;
  account: string;
  status: { ok: boolean; text: string };
  scopes: { id: string; name: string; what: string; have: boolean; needed: boolean }[];
  /** What starts working once the connection is fixed. */
  unlocks: string[];
};

export const SKILLS: Record<string, SkillSpec> = {
  leave: {
    worker: 'Employee Concierge',
    name: 'Answer leave balance questions',
    asks: ['How many leave days do I have left?', 'Can I carry over my leave?', 'What is my sick leave balance?'],
    instructions:
      'When an employee asks about their leave balance, read their balance from Workday and answer in one or two sentences. Quote the rule from the Leave policy 2026 and link to it. If they want to book or change leave, hand them to the HR inbox.',
    sources: [
      { id: 'policy', name: 'Leave policy 2026', kind: 'Knowledge', note: 'Updated in January' },
      { id: 'workday', name: 'Workday leave balances', kind: 'Connection', note: 'Read only' },
    ],
    guardrails: [
      { id: 'read', text: 'Never change a balance or book leave' },
      { id: 'own', text: 'Only share the asking employee’s own balance' },
      { id: 'handover', text: 'Hand booking and disputes to the HR inbox' },
    ],
    examples: [
      {
        ask: 'How many leave days do I have left?',
        reply: 'You have 12 days of annual leave left for 2026. Up to 5 unused days carry over to next year.',
        cite: 'Workday balance · Leave policy 2026, section 3',
      },
      {
        ask: 'Can I carry over my leave?',
        reply: 'Yes. You can carry over up to 5 unused days into 2027. Anything above that is lost on 31 December.',
        cite: 'Leave policy 2026, section 3.2',
      },
      {
        ask: 'What is my sick leave balance?',
        reply: 'You have 8 of 10 sick days left this year. You do not need to book them in advance.',
        cite: 'Workday balance · Leave policy 2026, section 5',
      },
      {
        ask: 'Book Friday off for me',
        reply: 'I can’t book leave, but the HR team can. I’ve passed your request to the HR inbox and they’ll confirm by email.',
        cite: 'Handed to the HR inbox · limit: never book leave',
      },
    ],
  },
};

export const CONNECTIONS: Record<string, ConnectionSpec> = {
  mfa: {
    app: 'Microsoft Entra ID',
    account: 'svc-studio@acme.com',
    status: { ok: false, text: 'Expired 2 hours ago' },
    scopes: [
      { id: 'user-read', name: 'Read users', what: 'Look up the employee and their manager', have: true, needed: true },
      { id: 'dir-read', name: 'Read directory', what: 'Check group membership for the identity check', have: true, needed: true },
      { id: 'auth-write', name: 'Reset sign-in methods', what: 'Remove the old MFA method so the employee can register a new one', have: false, needed: true },
      { id: 'user-write', name: 'Edit user profiles', what: 'Not needed for this fix', have: false, needed: false },
    ],
    unlocks: ['MFA reset after an identity check', 'Password reset (already live, paused while expired)'],
  },
};
