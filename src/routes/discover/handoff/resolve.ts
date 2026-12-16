import {
  AFTER_SENTENCE,
  DEST_GROUPS,
  HOW,
  OPTIONS,
  STRATEGIES,
  behaviorDefaults,
  type DestKind,
  type HandoffState,
  type Method,
  type MsgKey,
  type RouteRow,
  type Scenario,
} from './data';

export type Preview =
  | { kind: 'none' }
  | { kind: 'off'; name: string }
  | {
      kind: 'go';
      who: string;
      how: string;
      because: string;
      note: string;
      vipOff: boolean;
      confidential: boolean;
      message: string;
      via: string;
      backup: string;
      wait: [number, number];
      handback: boolean;
      curate: boolean;
    };

export function destValue(kind: DestKind, target: string) {
  return `${kind}|${target}`;
}

export function applyDestination(row: RouteRow, value: string): RouteRow {
  if (value === 'off') return { ...row, on: false };
  const split = value.indexOf('|');
  const tt = value.slice(0, split) as DestKind;
  const target = value.slice(split + 1);
  const next: RouteRow = { ...row, tt, target };
  if (row.on === false) next.on = true;
  if (tt === 'external') next.method = 'redirect';
  else if (next.method === 'redirect') next.method = 'ticket';
  if (tt === 'oncall') next.method = 'live';
  if (tt !== 'group' && tt !== 'skill') next.strategy = '';
  else if (!next.strategy) next.strategy = STRATEGIES[0];
  return next;
}

export function routeCaption(row: RouteRow) {
  if (row.on === false) return '';
  return `${HOW[row.method]} · backup ${row.backup}`;
}

export function missingTopics(state: HandoffState) {
  return state.rows.filter((row) => !row.backup || !row.target).length;
}

export function behaviorDirty(state: HandoffState) {
  const defaults = behaviorDefaults();
  return (
    state.sens !== defaults.sens ||
    state.lad[0] !== defaults.lad[0] ||
    state.lad[1] !== defaults.lad[1] ||
    state.afterAll !== defaults.afterAll ||
    OPTIONS.some((option) => state.opts[option.id] !== defaults.opts[option.id])
  );
}

export function fillMessage(template: string, who: string, eta: string) {
  return template.replace(/\{who\}/g, who).replace(/\{eta\}/g, eta);
}

function because(note: string) {
  if (/^[A-Z]{2}/.test(note)) return note;
  return note.charAt(0).toLowerCase() + note.slice(1);
}

function scenarioFlag(scenario: Scenario, key: string) {
  return Boolean(scenario[key as keyof Scenario]);
}

export function resolvePreview(state: HandoffState, scenario: Scenario): Preview {
  if (scenario.handled) return { kind: 'none' };
  if (scenario.why && !state.opts[scenario.why]) {
    const option = OPTIONS.find((item) => item.id === scenario.why);
    return { kind: 'off', name: option?.name ?? scenario.why };
  }

  const exception = state.exc.find((item) => item.on && item.k && scenarioFlag(scenario, item.k));
  const vipOff = Boolean(scenario.vip && !exception);
  const route = exception ?? state.rows.find((item) => item.id === scenario.cat) ?? state.rows.find((item) => item.def);
  if (!route) return { kind: 'none' };

  let method: Method = route.method;
  let target = route.target;
  let msg: MsgKey = route.method;
  let eta = '';
  let note = '';
  if (route.method === 'live') eta = 'in about 2 minutes';
  if (route.method === 'ticket') eta = 'within 4 business hours';

  if (state.time === 'after') {
    const urgent = Boolean(scenario.crit);
    if (route.after === 'queue' || (route.after === 'oncall' && !urgent)) {
      method = 'ticket';
      msg = 'hold';
      eta = 'at 09:00 next business day';
      note = 'Team is offline. Held until morning.';
    } else if (route.after === 'selfserve') {
      method = 'ticket';
      msg = 'hold';
      eta = 'at 09:00 next business day';
      note = 'Offered self-service and a callback.';
    }
  }

  if (state.time === 'none') {
    method = 'ticket';
    target = route.backup;
    msg = 'nobody';
    eta = 'within the hour';
    note = 'Nobody was available, so the backup got it.';
  }

  return {
    kind: 'go',
    who: target,
    how: HOW[method],
    because: because(scenario.note),
    note,
    vipOff,
    confidential: Boolean(route.conf),
    message: fillMessage(state.msgs[msg], target, eta),
    via: route.cat,
    backup: route.backup,
    wait: state.lad,
    handback: state.opts.handback,
    curate: state.opts.curate,
  };
}

export function destinationItems(allowOff: boolean) {
  const items: { id: string; label: string; group: string }[] = [];
  if (allowOff) items.push({ id: 'off', label: 'Off', group: '' });
  DEST_GROUPS.forEach((group) => {
    group.options.forEach((option) => {
      items.push({ id: destValue(group.id, option), label: option, group: group.name });
    });
  });
  return items;
}

export function afterItems() {
  return (Object.keys(AFTER_SENTENCE) as (keyof typeof AFTER_SENTENCE)[]).map((id) => ({
    id,
    label: AFTER_SENTENCE[id],
    group: '',
  }));
}
