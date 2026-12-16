import { TextButton } from '@freshworks/dew-components';
import { categoryHours, formatCount, type DryRunTicket, type TicketAnalysis } from './ticketAnalysis';

const PICKS = [
  { id: 'resolver', name: 'Ticket Resolver', pill: 'Start here', detail: (analysis: TicketAnalysis) => `Example data. Takes ${formatCount(analysis.coveredTickets)} tickets a month.` },
  { id: 'concierge', name: 'Employee Concierge', pill: '', detail: () => 'Answers the simple ones in chat first.' },
  { id: 'curator', name: 'Knowledge Curator', pill: '', detail: () => 'Best once a few tickets are closed.' },
] as const;

export function WalkPanel({ note }: { note: string }) {
  return (
    <div className="onb-conv-card">
      <p className="onb-conv-bubble">“My VPN won’t connect”</p>
      <p className="onb-conv-caption">{note}</p>
    </div>
  );
}

export function PromisesPanel() {
  const items = [
    ['Workers do the repetitive work.', 'The same few questions, asked again and again.'],
    ['They ask before they act.', 'Each starts by showing you its work. You decide when to trust it more.'],
    ['You can see everything.', 'Every action is logged, with the reason.'],
  ];
  return (
    <div className="onb-conv-card">
      <ol className="onb-conv-promises">
        {items.map(([title, body], index) => (
          <li key={title}>
            <span>{index + 1}</span>
            <p>
              <strong>{title}</strong>
              {body}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ScanPanel({ phase, width }: { phase: string; width: number }) {
  return (
    <div className="onb-conv-card">
      <p className="onb-conv-scanline">{phase}</p>
      <div className="onb-conv-scan" aria-hidden="true">
        <i style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export function BreakdownPanel({ analysis, ticketChoice }: { analysis: TicketAnalysis; ticketChoice: number }) {
  return (
    <div className="onb-conv-card">
      <p className="onb-conv-kicker">Example data</p>
      <table className="onb-conv-table">
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Tickets</th>
            <th scope="col">Agent time</th>
            <th scope="col">Worker</th>
          </tr>
        </thead>
        <tbody>
          {analysis.categories.map((category, index) => (
            <tr key={category.name} className={index === ticketChoice ? 'is-mine' : undefined}>
              <th scope="row">{category.name}</th>
              <td>{formatCount(category.tickets)}</td>
              <td>{formatCount(categoryHours(category))} hrs</td>
              <td>{category.workerId ? 'Resolver' : 'No worker'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PicksPanel({
  analysis,
  selected,
  onToggle,
  onContinue,
  locked,
}: {
  analysis: TicketAnalysis;
  selected: Record<string, boolean>;
  onToggle: (id: string) => void;
  onContinue: () => void;
  locked?: boolean;
}) {
  const count = Object.values(selected).filter(Boolean).length;
  return (
    <div className="onb-conv-card">
      <ul className="onb-conv-picks">
        {PICKS.map((pick) => {
          const on = Boolean(selected[pick.id]);
          return (
            <li key={pick.id}>
              <button
                type="button"
                className={`onb-conv-pick${on ? ' is-on' : ''}`}
                aria-pressed={on}
                onClick={() => onToggle(pick.id)}
              >
                <span>
                  <strong>
                    {pick.name}
                    {pick.pill ? <em>{pick.pill}</em> : null}
                  </strong>
                  {pick.detail(analysis)}
                </span>
                <span className="onb-conv-tick" aria-hidden="true">
                  {on ? '✓' : ''}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <TextButton variant="primary" type="button" disabled={locked || count === 0} onClick={onContinue}>
        {count ? 'Continue' : 'Choose a worker'}
      </TextButton>
    </div>
  );
}

export function DryRunPanel({ tickets }: { tickets: DryRunTicket[] }) {
  return (
    <div className="onb-conv-card">
      <p className="onb-conv-kicker">Example data</p>
      <ul className="onb-conv-dry">
        {tickets.map((ticket) => (
          <li key={ticket.id}>
            <span className="onb-conv-dry-id">{ticket.id}</span>
            <span>
              {ticket.title}
              <small>{ticket.note}</small>
            </span>
            <span className={`onb-conv-tag is-${tagClass(ticket.outcome)}`}>{ticket.outcome}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function tagClass(outcome: DryRunTicket['outcome']) {
  if (outcome === 'Would handle') return 'ok';
  if (outcome === 'Hands to a person') return 'hand';
  return 'gap';
}

export function ReassurePanel() {
  const items = [
    ['Nothing sends without your approval.', 'Every worker starts in “Ask me first”.'],
    ['Pause any worker in one click.', 'Nothing already done is undone, and nothing new happens.'],
    ['Trust is earned.', 'When you’ve approved a run of replies unchanged, I’ll suggest letting it handle those on its own.'],
  ];
  return (
    <div className="onb-conv-card">
      <ul className="onb-conv-promises">
        {items.map(([title, body]) => (
          <li key={title}>
            <span aria-hidden="true">✓</span>
            <p>
              <strong>{title}</strong>
              {body}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
