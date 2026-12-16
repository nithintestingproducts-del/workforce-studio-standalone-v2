import { useRef, useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import {
  LAUNCH_GROUPS, OPS, REQUESTER_PROPERTIES, conditionComplete, newCondition, newRule, outcomeInline, propertyOf, ruleSentence, rulesComplete,
  type AudienceRule, type RuleCondition, type RuleOutcome,
} from '../../../../lib/studio';
import { SidePanel } from './SidePicker';

/** An outcome as one value for a select: "concierge", "none", or "group:Service Desk". */
const outcomeKey = (o: RuleOutcome) => (o.kind === 'group' ? `group:${o.group}` : o.kind);
const outcomeFrom = (key: string): RuleOutcome => (key.startsWith('group:') ? { kind: 'group', group: key.slice(6) } : key === 'none' ? { kind: 'none' } : { kind: 'concierge' });

function OutcomeSelect({ id, label, value, hand, onChange }: { id: string; label: string; value: RuleOutcome; hand: string | null; onChange: (o: RuleOutcome) => void }) {
  // The handover group first, since it is the usual place; then every other group.
  const groups = [...new Set([...(hand ? [hand] : []), ...LAUNCH_GROUPS.map((g) => g.name)])];
  return (
    <select id={id} aria-label={label} value={outcomeKey(value)} onChange={(e) => onChange(outcomeFrom(e.target.value))}>
      <option value="concierge">Concierge answers</option>
      <optgroup label="Goes straight to a person">
        {groups.map((g) => <option key={g} value={`group:${g}`}>Goes to {g}</option>)}
      </optgroup>
      <option value="none">Does not reach Concierge</option>
    </select>
  );
}

/**
 * Custom conditions for one channel, in the side panel. Rules are numbered and checked in order: the first that matches decides.
 * Each reads as a sentence underneath, so the person can check what they built. Nothing is kept until "Use these rules".
 */
export function RuleBuilder({ channel, where, rules: start, otherwise: startOtherwise, hand, onUse, onClose }: {
  channel: string; where: string; rules: AudienceRule[]; otherwise: RuleOutcome; hand: string | null;
  onUse: (rules: AudienceRule[], otherwise: RuleOutcome) => void; onClose: () => void;
}) {
  const [rules, setRules] = useState<AudienceRule[]>(() => (start.length ? start.map((r) => ({ ...r, conditions: r.conditions.map((c) => ({ ...c })) })) : [newRule()]));
  const [otherwise, setOtherwise] = useState<RuleOutcome>(startOtherwise);
  const first = useRef<HTMLSelectElement>(null);
  const ok = rulesComplete(rules);
  const open = rules.flatMap((r) => r.conditions).filter((c) => !conditionComplete(c)).length;

  const editRule = (rid: string, fn: (r: AudienceRule) => AudienceRule) => setRules((list) => list.map((r) => (r.id === rid ? fn(r) : r)));
  const editCond = (rid: string, cid: string, patch: Partial<RuleCondition>) =>
    editRule(rid, (r) => ({ ...r, conditions: r.conditions.map((c) => (c.id === cid ? { ...c, ...patch } : c)) }));
  const move = (index: number, by: -1 | 1) => setRules((list) => {
    const next = [...list];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item!);
    return next;
  });

  return (
    <SidePanel
      className="lc-rules-panel"
      title={`Who gets Concierge in ${channel}?`}
      reason={`Decide by requester properties in ${where}. Rules are checked in order, and the first one that matches decides.`}
      onClose={onClose}
      focusRef={first}
    >
      {(close) => ({
        body: (
          <div className="lc-rules">
            <ol className="lc-rule-list">
              {rules.map((rule, ri) => (
                <li key={rule.id} className="lc-rule">
                  <div className="lc-rule-h">
                    <span className="lc-rule-n" aria-hidden="true">{ri + 1}</span>
                    <b>Rule {ri + 1}</b>
                    <span className="lc-rule-acts">
                      {ri > 0 ? <button type="button" aria-label={`Move rule ${ri + 1} up`} onClick={() => move(ri, -1)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6l6 6" /></svg></button> : null}
                      {ri < rules.length - 1 ? <button type="button" aria-label={`Move rule ${ri + 1} down`} onClick={() => move(ri, 1)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6l6-6" /></svg></button> : null}
                      {rules.length > 1 ? <button type="button" aria-label={`Remove rule ${ri + 1}`} onClick={() => setRules((list) => list.filter((r) => r.id !== rule.id))}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button> : null}
                    </span>
                  </div>

                  {rule.conditions.length > 1 ? (
                    <div className="lc-rule-match" role="radiogroup" aria-label={`Rule ${ri + 1}: how conditions combine`}>
                      {(['all', 'any'] as const).map((m) => (
                        <label key={m} className={rule.match === m ? 'is-on' : ''}>
                          <input type="radio" name={`m-${rule.id}`} checked={rule.match === m} onChange={() => editRule(rule.id, (r) => ({ ...r, match: m }))} />
                          Match <b>{m === 'all' ? 'all' : 'any'}</b>
                        </label>
                      ))}
                    </div>
                  ) : null}

                  <ul className="lc-conds">
                    {rule.conditions.map((c, ci) => {
                      const p = propertyOf(c.field);
                      const ops = OPS[p?.kind ?? 'text'];
                      return (
                        <li key={c.id} className={`lc-cond${conditionComplete(c) ? ' is-ok' : ''}`}>
                          {ci > 0 ? <span className="lc-cond-join" aria-hidden="true">{rule.match === 'all' ? 'and' : 'or'}</span> : <span className="lc-cond-join" aria-hidden="true">If</span>}
                          <div className="lc-cond-b">
                            <select ref={ri === 0 && ci === 0 ? first : undefined} aria-label={`Rule ${ri + 1}, condition ${ci + 1}: property`} value={c.field}
                              onChange={(e) => { const np = propertyOf(e.target.value); editCond(rule.id, c.id, { field: e.target.value, op: np?.kind === 'list' && !OPS.list.some((o) => o.id === c.op) ? 'is' : c.op, value: np?.kind === 'list' ? '' : c.value }); }}>
                              <option value="" disabled>Choose a property</option>
                              <optgroup label="Requester properties">
                                {REQUESTER_PROPERTIES.map((rp) => <option key={rp.id} value={rp.id}>{rp.label}</option>)}
                              </optgroup>
                            </select>
                            <div className="lc-cond-row">
                              <select aria-label={`Rule ${ri + 1}, condition ${ci + 1}: comparison`} value={c.op} disabled={!p} onChange={(e) => editCond(rule.id, c.id, { op: e.target.value as RuleCondition['op'] })}>
                                {ops.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                              </select>
                              {p?.kind === 'list' ? (
                                <select aria-label={`Rule ${ri + 1}, condition ${ci + 1}: value`} value={c.value} onChange={(e) => editCond(rule.id, c.id, { value: e.target.value })}>
                                  <option value="" disabled>Choose</option>
                                  {p.values!.map((v) => <option key={v}>{v}</option>)}
                                </select>
                              ) : (
                                <input aria-label={`Rule ${ri + 1}, condition ${ci + 1}: value`} disabled={!p} placeholder={p?.placeholder ?? 'Value'} value={c.value} onChange={(e) => editCond(rule.id, c.id, { value: e.target.value })} />
                              )}
                            </div>
                          </div>
                          {rule.conditions.length > 1 ? (
                            <button type="button" className="lc-cond-x" aria-label={`Remove condition ${ci + 1} from rule ${ri + 1}`} onClick={() => editRule(rule.id, (r) => ({ ...r, conditions: r.conditions.filter((x) => x.id !== c.id) }))}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 12h12" /></svg>
                            </button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                  <button type="button" className="lc-rule-add" onClick={() => editRule(rule.id, (r) => ({ ...r, conditions: [...r.conditions, newCondition()] }))}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Add condition
                  </button>

                  <label className="lc-rule-then"><span>Then</span>
                    <OutcomeSelect id={`o-${rule.id}`} label={`Rule ${ri + 1}: what happens`} value={rule.outcome} hand={hand} onChange={(o) => editRule(rule.id, (r) => ({ ...r, outcome: o }))} />
                  </label>
                  <p className="lc-rule-say" aria-live="polite">{ruleSentence(rule)}</p>
                </li>
              ))}
            </ol>

            <button type="button" className="lc-rule-new" onClick={() => setRules((list) => [...list, newRule()])}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Add rule
            </button>

            <div className="lc-rule-else">
              <label htmlFor="o-else"><b>Everyone else</b><small>Anyone no rule matches.</small></label>
              <OutcomeSelect id="o-else" label="Everyone else: what happens" value={otherwise} hand={hand} onChange={setOtherwise} />
            </div>
          </div>
        ),
        footer: (
          <>
            <span className="lc-pick-count" aria-live="polite">{ok ? `${rules.length} ${rules.length === 1 ? 'rule' : 'rules'} · everyone else: ${outcomeInline(otherwise)}` : `${open} ${open === 1 ? 'condition needs' : 'conditions need'} a property and a value`}</span>
            <span className="lc-pick-sp" />
            <TextButton variant="secondary" type="button" onClick={() => close()}>Cancel</TextButton>
            <TextButton variant="primary" type="button" disabled={!ok} onClick={() => { const r = rules; const o = otherwise; close(() => onUse(r, o)); }}>Use these rules</TextButton>
          </>
        ),
      })}
    </SidePanel>
  );
}
