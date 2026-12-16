import { useState } from 'react';
import { Icon, TextButton } from '@freshworks/dew-components';
import { ticketConditionSentence, ticketPropertyOf, type TicketRule } from '../../../lib/studio';
import { Section } from './parts';
import { RequestRulesPanel } from './RequestRulesPanel';

/*
  Which requests Ticket Resolver handles. The page shows a summary only: the workspace and the type are fixed for it, and the rules a
  person built sit under them, each as a sentence, in the same summary Deploy shows for channel rules. Building and changing the
  rules happens in a slider from the right. Nothing is kept until Save on the settings bar.
  Software Handler and Hardware Handler have theirs set in the backend, so only Ticket Resolver shows this.
*/

/** A rule as a sentence, regular weight, with each condition semi-bold so what was added stands out: "Tickets whose **category is Hardware** and **priority is not Low**." */
function RuleSentence({ rule, lead }: { rule: TicketRule; lead?: string }) {
  const ready = rule.conditions.filter((c) => ticketPropertyOf(c.field));
  if (!ready.length) return <>Choose a property to finish this rule.</>;
  return (
    <>
      {lead ? `${lead} tickets whose ` : 'Tickets whose '}
      {ready.map((c, i) => <span key={c.id}>{i > 0 ? (rule.match === 'all' ? ' and ' : ' or ') : null}<b>{ticketConditionSentence(c)}</b></span>)}.
    </>
  );
}

const Lock = () => <Icon name="Lock" size="xs" color="currentColor" />;

export function RequestFilters({ rules, onChange }: { rules: TicketRule[]; onChange: (next: TicketRule[]) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Section title="Which requests it handles" description="Only tickets matching these rules are picked up by Ticket Resolver. Everything else goes to your agents.">
      <div className="st-req">
        <p className="st-req-ws"><b>Workspace</b><span className="st-req-chip">IT</span><span className="st-req-lock"><Lock />Locked to IT. Ticket Resolver only picks up tickets in the primary IT workspace.</span></p>

        {/* The same summary as the channel rules on Deploy: each rule as a sentence, then the count and how they are checked, and Edit. */}
        <div className="st-req-sum" role="group" aria-label="Rules a ticket must match">
          {rules.length ? (
            <ol className="st-req-rules">
              {rules.map((rule, i) => (
                <li key={rule.id}>
                  <span className="st-req-n" aria-hidden="true">{i + 1}</span>
                  <span className="st-req-say"><RuleSentence rule={rule} lead={i > 0 ? (rule.join === 'or' ? 'Or' : 'And') : undefined} /></span>
                </li>
              ))}
            </ol>
          ) : null}
          <div className={`st-req-foot${rules.length ? ' has-rules' : ''}`}>
            <p>
              {rules.length ? `${rules.length} ${rules.length === 1 ? 'rule' : 'rules'}, plus type is Incident in the IT workspace.` : 'No conditions yet. It picks up every incident in the IT workspace.'}{' '}
              Everything else goes to <TextButton variant="link" size="mini" type="button" onClick={() => document.getElementById('st-cant-finish')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>If it can’t answer</TextButton>.
            </p>
            <TextButton variant="secondary" size="mini" type="button" onClick={() => setOpen(true)}>{rules.length ? 'Edit conditions' : 'Add condition'}</TextButton>
          </div>
        </div>
      </div>
      {open ? <RequestRulesPanel start={rules} onUse={(next) => { onChange(next); setOpen(false); }} onClose={() => setOpen(false)} /> : null}
    </Section>
  );
}
