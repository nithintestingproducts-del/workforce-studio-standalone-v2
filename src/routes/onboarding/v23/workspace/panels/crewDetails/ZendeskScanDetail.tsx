import { TextButton } from '@freshworks/dew-components';
import { useOnboardingForm } from '../../../OnboardingFormContext';
import { CrewDetailShell } from './CrewDetailShell';

const SIMPLIFICATIONS = [
  { title: 'Refund macros', detail: '63 near-duplicates become 4 with placeholders', save: '-59' },
  { title: 'Booking change macros', detail: '48 macros become 6', save: '-42' },
  { title: 'Escalation triggers', detail: '17 triggers do the same thing for different tags', save: '-12' },
  { title: 'Ticket forms', detail: '8 forms had no tickets in 12 months', save: '-8' },
];

export function ZendeskScanDetail() {
  const { patch } = useOnboardingForm();

  return (
    <CrewDetailShell
      figmaNode="379:52226"
      role="sys-admin"
      completedBy="Sys Admin"
      title="What I found in your Zendesk setup"
      description={
        <p>
          I read your ticket forms, macros and triggers. Most of it can move across as it is, and some of it
          can be simpler.
        </p>
      }
      footer={
        <>
          <TextButton type="button" variant="primary" suffixIcon="ArrowRight">
            Apply the simplified setup
          </TextButton>
          <TextButton type="button" variant="secondary">
            Review one by one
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
          <strong>14 → 6</strong>
          <span>ticket forms</span>
        </div>
        <div className="ws-crew-detail__stat">
          <strong>312 → 41</strong>
          <span>macros</span>
        </div>
        <div className="ws-crew-detail__stat">
          <strong>58 → 22</strong>
          <span>triggers</span>
        </div>
      </div>

      <section className="ws-crew-detail__panel">
        <h2 className="ws-crew-detail__panel-title">Biggest simplifications</h2>
        {SIMPLIFICATIONS.map((row) => (
          <div key={row.title} className="ws-crew-detail__list-row">
            <div>
              <p className="ws-crew-detail__setup-label">{row.title}</p>
              <p className="ws-crew-detail__setup-detail">{row.detail}</p>
            </div>
            <span className="ws-crew-detail__save-badge">{row.save}</span>
          </div>
        ))}
      </section>
    </CrewDetailShell>
  );
}
