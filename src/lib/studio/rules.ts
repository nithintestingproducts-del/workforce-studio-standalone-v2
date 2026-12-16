/**
 * Custom conditions for a channel: who reaches Concierge, decided by requester properties only.
 * Rules are checked in order and the first one that matches decides; "everyone else" covers whoever matches none.
 * Property values in the lists are example data.
 *
 * Custom conditions are switched off for now: every channel offers Everyone or Specific people only. Set `CUSTOM_CONDITIONS` to
 * true to bring the third answer, the rule builder and its summary back; nothing else has to change.
 */
export const CUSTOM_CONDITIONS = false;


export type RuleOp = 'is' | 'isNot' | 'contains' | 'startsWith' | 'endsWith';
export type RuleCondition = { id: string; field: string; op: RuleOp; value: string };
/** What happens to a request that matches: Concierge answers, it goes straight to a group, or it never reaches Concierge. */
export type RuleOutcome = { kind: 'concierge' } | { kind: 'group'; group: string } | { kind: 'none' };
export type AudienceRule = { id: string; match: 'all' | 'any'; conditions: RuleCondition[]; outcome: RuleOutcome };

export type RequesterProperty = { id: string; label: string; noun: string; kind: 'text' | 'list'; placeholder?: string; values?: string[] };

export const REQUESTER_PROPERTIES: readonly RequesterProperty[] = [
  { id: 'email', label: 'Requester email', noun: 'email', kind: 'text', placeholder: '@acme-eu.com' },
  { id: 'title', label: 'Requester title', noun: 'title', kind: 'text', placeholder: 'Engineer' },
  { id: 'name', label: 'Requester name', noun: 'name', kind: 'text', placeholder: 'Priya Raman' },
  { id: 'department', label: 'Department name', noun: 'department', kind: 'list', values: ['Engineering', 'Finance', 'IT', 'Marketing', 'Operations', 'People', 'Sales', 'Support', 'Legal', 'Design', 'Product'] },
  { id: 'manager', label: 'Reporting manager', noun: 'manager', kind: 'text', placeholder: 'Daniel Okafor' },
  { id: 'timezone', label: 'Requester timezone', noun: 'timezone', kind: 'list', values: ['GMT', 'CET', 'EST', 'PST', 'IST', 'SGT', 'AEST'] },
  { id: 'language', label: 'Requester language', noun: 'language', kind: 'list', values: ['English', 'German', 'French', 'Spanish', 'Japanese', 'Portuguese'] },
  { id: 'location', label: 'Requester location', noun: 'location', kind: 'list', values: ['Berlin', 'London', 'New York', 'San Francisco', 'Bengaluru', 'Singapore', 'Sydney'] },
];

export const OPS: Record<RequesterProperty['kind'], { id: RuleOp; label: string }[]> = {
  text: [{ id: 'is', label: 'is' }, { id: 'isNot', label: 'is not' }, { id: 'contains', label: 'contains' }, { id: 'startsWith', label: 'starts with' }, { id: 'endsWith', label: 'ends with' }],
  list: [{ id: 'is', label: 'is' }, { id: 'isNot', label: 'is not' }],
};

export const propertyOf = (field: string) => REQUESTER_PROPERTIES.find((p) => p.id === field);
export const opLabel = (op: RuleOp) => OPS.text.find((o) => o.id === op)?.label ?? op;

let seq = 0;
const nextId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(seq += 1)}`;
export const newCondition = (): RuleCondition => ({ id: nextId('c'), field: '', op: 'is', value: '' });
export const newRule = (outcome: RuleOutcome = { kind: 'concierge' }): AudienceRule => ({ id: nextId('r'), match: 'all', conditions: [newCondition()], outcome });

export const conditionComplete = (c: RuleCondition) => Boolean(propertyOf(c.field)) && c.value.trim().length > 0;
/** Rules can deploy once there is at least one, and every condition in every rule has a field and a value. */
export const rulesComplete = (rules: readonly AudienceRule[]) => rules.length > 0 && rules.every((r) => r.conditions.length > 0 && r.conditions.every(conditionComplete));

const sameOutcome = (a: RuleOutcome, b: RuleOutcome) => a.kind === b.kind && (a.kind !== 'group' || (b.kind === 'group' && a.group === b.group));
export const sameRules = (a: readonly AudienceRule[], b: readonly AudienceRule[], ao: RuleOutcome, bo: RuleOutcome) =>
  sameOutcome(ao, bo) && a.length === b.length && a.every((r, i) => {
    const s = b[i]!;
    return r.match === s.match && sameOutcome(r.outcome, s.outcome) && r.conditions.length === s.conditions.length
      && r.conditions.every((c, j) => c.field === s.conditions[j]!.field && c.op === s.conditions[j]!.op && c.value.trim() === s.conditions[j]!.value.trim());
  });

/** An outcome in a few words, for a channel that answers with Concierge or sends people to a group. */
export function outcomeLabel(o: RuleOutcome): string {
  if (o.kind === 'concierge') return 'Concierge answers';
  if (o.kind === 'group') return `Goes to ${o.group}`;
  return 'Does not reach Concierge';
}

/** One condition in plain words: "email ends with @acme-eu.com". */
export function conditionWords(c: RuleCondition): string {
  const p = propertyOf(c.field);
  if (!p) return 'a property you have not chosen';
  return `${p.noun} ${opLabel(c.op)} ${c.value.trim() || '…'}`;
}

/** An outcome inside a sentence. Concierge keeps its capital; the others read on from a colon. */
export function outcomeInline(o: RuleOutcome): string {
  if (o.kind === 'concierge') return 'Concierge answers';
  if (o.kind === 'group') return `goes to ${o.group}`;
  return 'does not reach Concierge';
}

/** A rule as a sentence: "People whose email ends with @acme-eu.com and whose department is Engineering: Concierge answers." */
export function ruleSentence(rule: AudienceRule): string {
  const ready = rule.conditions.filter((c) => propertyOf(c.field));
  if (!ready.length) return 'Choose a property to finish this rule.';
  const join = rule.match === 'all' ? ' and whose ' : ' or whose ';
  return `People whose ${ready.map(conditionWords).join(join)}: ${outcomeInline(rule.outcome)}.`;
}

/** The rules in one line for a card or a chip: "2 rules · everyone else: Concierge answers". */
export function rulesSummary(rules: readonly AudienceRule[], otherwise: RuleOutcome): string {
  if (!rules.length) return 'No rules yet';
  return `${rules.length} ${rules.length === 1 ? 'rule' : 'rules'} · everyone else: ${outcomeInline(otherwise)}`;
}
