export type StepperId = 'welcome' | 'tickets' | 'recommendation' | 'deploy' | 'done';

export type PanelId = 'walk' | 'promises' | 'scan' | 'breakdown' | 'picks' | 'dryrun' | 'reassure' | 'open-studio';

export type XpHook = { amount: number; label: string };

type StepBase = { id: string };

export type SayStep = StepBase & {
  type: 'say';
  text: string | ((ctx: ScriptContext) => string);
  small?: boolean;
  fast?: boolean;
  next: string;
  /** TODO: XP hook — award(xp.amount, xp.label) when this line is shown. */
  xp?: XpHook;
};

export type AskStep = StepBase & {
  type: 'ask';
  choices: { label: string; next: string }[];
};

export type ShowStep = StepBase & {
  type: 'show';
  workerId: string | null;
  lit?: string[];
  stage?: StepperId;
  note?: string;
  next: string;
  delay?: number;
  /** TODO: XP hook — award(xp.amount, xp.label) when this beat lands. */
  xp?: XpHook;
};

export type PanelStep = StepBase & {
  type: 'panel';
  panel: PanelId;
  next?: string;
};

export type ScriptStep = SayStep | AskStep | ShowStep | PanelStep;

export type ScriptContext = {
  ticketChoice: number;
};

export type FeedItem =
  | { id: string; kind: 'assistant'; text: string; small?: boolean }
  | { id: string; kind: 'user'; text: string }
  | { id: string; kind: 'typing' }
  | { id: string; kind: 'panel'; panel: PanelId };
