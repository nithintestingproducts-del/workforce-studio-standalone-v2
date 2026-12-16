import { TextButton } from '@freshworks/dew-components';
import { useOnboardingForm } from '../../../OnboardingFormContext';
import { CrewDetailShell } from './CrewDetailShell';

const BREAKDOWN = [
  { label: 'Under 48h to departure', pct: 38 },
  { label: '2 to 7 days', pct: 27 },
  { label: '1 to 4 weeks', pct: 21 },
  { label: 'Over a month', pct: 14 },
];

const TICKET_TYPES = [
  { name: 'Same-day rebooking', meta: '212 breaches · median wait 7h 40m', badge: 'Urgent' },
  { name: 'Missed connection', meta: '148 breaches · median wait 5h 10m', badge: 'Urgent' },
  { name: 'Name correction', meta: '96 breaches · median wait 11h', badge: 'Urgent' },
  { name: 'Refund status', meta: '74 breaches · median wait 26h', badge: 'Normal' },
];

export function SlaBreachesDetail() {
  const { patch } = useOnboardingForm();

  return (
    <CrewDetailShell
      figmaNode="379:52571"
      role="sys-admin"
      completedBy="Sys admin"
      title="Where your SLAs are being missed"
      description={
        <p>
          38% of missed SLAs were trips departing within 48 hours. Urgent tickets sit in the same queue as
          everything else.
        </p>
      }
      footer={
        <>
          <TextButton type="button" variant="primary">
            Choose a plan
          </TextButton>
          <TextButton type="button" variant="secondary">
            Talk to sales
          </TextButton>
          <button
            type="button"
            className="ws-crew-detail__link-cta"
            onClick={() => patch({ workspacePhase: 'crewAtWork' })}
          >
            Continue setup
          </button>
        </>
      }
    >
      <div className="ws-crew-detail__stat-row">
        <div className="ws-crew-detail__stat">
          <strong>1,284</strong>
          <span>breaches analysed</span>
        </div>
        <div className="ws-crew-detail__stat">
          <strong>38%</strong>
          <span>within 48h of departure</span>
        </div>
        <div className="ws-crew-detail__stat">
          <strong>~490</strong>
          <span>avoidable a quarter</span>
        </div>
      </div>

      <section className="ws-crew-detail__panel">
        {BREAKDOWN.map((row) => (
          <div key={row.label} className="ws-crew-detail__bar-row">
            <span>{row.label}</span>
            <span className="ws-crew-detail__bar-track">
              <span className="ws-crew-detail__bar-fill" style={{ width: `${row.pct}%` }} />
            </span>
            <span>{row.pct}%</span>
          </div>
        ))}
      </section>

      <section className="ws-crew-detail__panel">
        <h2 className="ws-crew-detail__panel-title">Most affected ticket types</h2>
        {TICKET_TYPES.map((row) => (
          <div key={row.name} className="ws-crew-detail__list-row">
            <div>
              <p className="ws-crew-detail__setup-label">{row.name}</p>
              <p className="ws-crew-detail__setup-detail">{row.meta}</p>
            </div>
            <span
              className={`ws-crew-detail__urgency ws-crew-detail__urgency--${row.badge.toLowerCase()}`}
            >
              {row.badge}
            </span>
          </div>
        ))}
      </section>

      <section className="ws-crew-detail__promo">
        <p className="ws-crew-detail__promo-kicker">What Freshdesk would do</p>
        <p className="ws-crew-detail__promo-title">
          Flag these 48 hours out and route them to your senior agents.
        </p>
        <p className="ws-crew-detail__promo-copy">
          Your trial ends in 12 days. Subscribe to keep this running on your live queue.
        </p>
      </section>
    </CrewDetailShell>
  );
}
