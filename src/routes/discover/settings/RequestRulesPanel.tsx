import { Fragment, useState } from 'react';
import { IconButton, InputField, Select, SliderPanel, TextButton, Toggle } from '@freshworks/dew-components';
import { Segmented } from '../../../components/ui/Segmented';
import {
  TICKET_OPS, TICKET_PROPERTIES, newTicketCondition, newTicketRule, ticketConditionComplete, ticketPropertyOf,
  type TicketCondition, type TicketRule,
} from '../../../lib/studio';

/*
  The rules builder for Ticket Resolver's requests, in a slider from the right with the page dimmed behind it, so the work is one focused
  task. A rule is conditions that must all hold, or any of which may hold; rules join each other with AND or OR. A text property also asks
  whether case matters. Nothing is kept until "Use these conditions"; Cancel, Escape or a click outside leave the page as it was.
*/

const copy = (rules: TicketRule[]) => rules.map((r) => ({ ...r, conditions: r.conditions.map((c) => ({ ...c })) }));

export function RequestRulesPanel({ start, onUse, onClose }: { start: TicketRule[]; onUse: (rules: TicketRule[]) => void; onClose: () => void }) {
  const [rules, setRules] = useState<TicketRule[]>(() => (start.length ? copy(start) : [newTicketRule()]));
  // The lists open inside the slider, so they sit above it instead of behind it.
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const open = rules.flatMap((r) => r.conditions).filter((c) => !ticketConditionComplete(c)).length;

  const editRule = (rid: string, fn: (r: TicketRule) => TicketRule) => setRules((now) => now.map((r) => (r.id === rid ? fn(r) : r)));
  const editCond = (rid: string, cid: string, patch: Partial<TicketCondition>) => editRule(rid, (r) => ({ ...r, conditions: r.conditions.map((c) => (c.id === cid ? { ...c, ...patch } : c)) }));

  const close = onClose;
  return (
    <SliderPanel open onOpenChange={(next) => { if (!next) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label="Which requests it handles">
        <SliderPanel.Content.Heading
          customHeader={(
            <div className="kn-sheet-head">
              <div>
                <h3>Which requests does Ticket Resolver handle?</h3>
                <p>A ticket is picked up when it matches these rules. The workspace and the type are fixed.</p>
              </div>
            </div>
          )}
        />
        <SliderPanel.Content.Body className="kn-sheet-body">
          <div className="st-rp-body" ref={setHost}>
            <p className="st-rp-fixed"><span>Type is <b>Incident</b></span><span className="st-req-lock">Fixed for Ticket Resolver</span></p>
            {rules.map((rule, ri) => (
              <Fragment key={rule.id}>
                {ri > 0 ? (
                  <div className="st-rp-join">
                    <Segmented label={`How rule ${ri + 1} joins the rule above`} value={rule.join} onChange={(next) => editRule(rule.id, (r) => ({ ...r, join: next as 'and' | 'or' }))} options={[{ id: 'and', label: 'AND' }, { id: 'or', label: 'OR' }]} />
                  </div>
                ) : null}
                <section className="st-rp-rule" aria-label={`Rule ${ri + 1}`}>
                  <header className="st-rp-head">
                    {/* Match all | Match any as one toggle in a straight row, the same control as Deploy's rule builder. */}
                    <Segmented
                      className="st-rp-match"
                      label={`How the conditions in rule ${ri + 1} combine`}
                      value={rule.match}
                      onChange={(next) => editRule(rule.id, (r) => ({ ...r, match: next as 'all' | 'any' }))}
                      options={[
                        { id: 'all', label: <span>Match <b>all</b></span> },
                        { id: 'any', label: <span>Match <b>any</b></span> },
                      ]}
                    />
                    {rules.length > 1 ? <IconButton size="mini" iconName="Delete" aria-label={`Remove rule ${ri + 1}`} onClick={() => setRules((now) => now.filter((r) => r.id !== rule.id))} /> : null}
                  </header>
                  <div className="st-rp-conds">
                    {rule.conditions.map((c, ci) => {
                      const p = ticketPropertyOf(c.field);
                      const ops = TICKET_OPS[p?.kind ?? 'list'];
                      return (
                        <Fragment key={c.id}>
                          {ci > 0 ? <span className="st-rp-pill" aria-hidden="true">{rule.match === 'all' ? 'AND' : 'OR'}</span> : null}
                          <div className="st-rp-cond">
                            <div className="st-rp-box">
                              <Select
                                portalTarget={host}
                                aria-label={`Rule ${ri + 1}, condition ${ci + 1}: property`}
                                placeholder="Enter field"
                                options={TICKET_PROPERTIES.map((item) => ({ value: item.id, label: item.label }))}
                                value={p ? { value: p.id, label: p.label } : null}
                                onValueChange={(next) => {
                                  if (!next) return;
                                  const np = ticketPropertyOf(next.value);
                                  // A different kind of property starts clean: a list value does not carry over to text, and "contains" does not exist for a list.
                                  const keep = np?.kind === p?.kind;
                                  editCond(rule.id, c.id, { field: next.value, op: keep ? c.op : 'is', value: keep && np?.kind === 'text' ? c.value : '', matchCase: false });
                                }}
                              />
                              {p ? (
                                <div className="st-rp-row">
                                  <Select
                                portalTarget={host}
                                    aria-label={`Rule ${ri + 1}, condition ${ci + 1}: comparison`}
                                    options={[...ops]}
                                    value={ops.find((o) => o.value === c.op) ?? null}
                                    onValueChange={(next) => next && editCond(rule.id, c.id, { op: next.value })}
                                  />
                                  {p.kind === 'list' ? (
                                    <Select
                                portalTarget={host}
                                      aria-label={`Rule ${ri + 1}, condition ${ci + 1}: value`}
                                      placeholder="Enter value"
                                      options={(p.values ?? []).map((v) => ({ value: v, label: v }))}
                                      value={c.value ? { value: c.value, label: c.value } : null}
                                      onValueChange={(next) => next && editCond(rule.id, c.id, { value: next.value })}
                                    />
                                  ) : (
                                    <InputField>
                                      <InputField.Field>
                                        <InputField.Input type="text" aria-label={`Rule ${ri + 1}, condition ${ci + 1}: value`} placeholder={p.placeholder ?? 'Enter value'} value={c.value} onChange={(next) => editCond(rule.id, c.id, { value: String(next ?? '') })} />
                                      </InputField.Field>
                                    </InputField>
                                  )}
                                </div>
                              ) : null}
                              {p?.kind === 'text' ? (
                                <label className="st-rp-case">
                                  <Toggle aria-label="Match case" checked={c.matchCase} onChange={(next) => editCond(rule.id, c.id, { matchCase: next })} />
                                  <span>Match case</span>
                                </label>
                              ) : null}
                            </div>
                            {rule.conditions.length > 1 ? <IconButton size="mini" iconName="CircleMinus" aria-label={`Remove condition ${ci + 1} from rule ${ri + 1}`} onClick={() => editRule(rule.id, (r) => ({ ...r, conditions: r.conditions.filter((x) => x.id !== c.id) }))} /> : null}
                          </div>
                        </Fragment>
                      );
                    })}
                  </div>
                  <footer className="st-rp-add">
                    <TextButton variant="link" size="mini" type="button" prefixIcon="CirclePlus" onClick={() => editRule(rule.id, (r) => ({ ...r, conditions: [...r.conditions, newTicketCondition()] }))}>Add condition</TextButton>
                  </footer>
                </section>
              </Fragment>
            ))}
            <div className="st-rp-newrule">
              <TextButton variant="secondary" type="button" prefixIcon="CirclePlus" onClick={() => setRules((now) => [...now, newTicketRule()])}>Add new rule</TextButton>
            </div>
          </div>
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="kn-sheet-foot ds-foot">
          <span className="st-rp-count" aria-live="polite">{open ? `${open} ${open === 1 ? 'condition needs' : 'conditions need'} a property and a value` : `${rules.length} ${rules.length === 1 ? 'rule' : 'rules'}`}</span>
          <TextButton variant="secondary" type="button" onClick={close}>Cancel</TextButton>
          <TextButton variant="primary" type="button" disabled={open > 0} onClick={() => onUse(rules)}>Use these conditions</TextButton>
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}
