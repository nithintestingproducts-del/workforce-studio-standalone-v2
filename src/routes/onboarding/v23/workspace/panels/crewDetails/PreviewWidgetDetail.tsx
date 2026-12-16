import { TextButton } from '@freshworks/dew-components';
import { useOnboardingForm } from '../../../OnboardingFormContext';
import { normalizeZendeskSubdomain } from '../../../normalizeZendeskSubdomain';
import { CrewDetailShell } from './CrewDetailShell';

function useBrand() {
  const { form } = useOnboardingForm();
  const subdomain = normalizeZendeskSubdomain(form.zendeskSubdomain) || 'modemax';
  const company = form.companyDisplayName.trim() || subdomain;
  return { siteHost: `${subdomain}.inc`, company };
}

const SETUP_ROWS = [
  { label: 'Brand', detail: 'Violet #5B2FC9 with white surfaces, from your site header', badge: 'Matched' },
  {
    label: 'Greeting',
    detail: "“Hi, I'm Modemax Support. How can I help with your trip?”",
    badge: 'Drafted',
  },
  {
    label: 'Quick replies',
    detail: 'Change booking, Baggage, Refund status, Talk to a person',
    badge: '4 added',
  },
  { label: 'Hand-off', detail: 'Passes to an agent after 2 unanswered questions', badge: 'On' },
];

export function PreviewWidgetDetail() {
  const brand = useBrand();
  const { patch } = useOnboardingForm();

  return (
    <CrewDetailShell
      figmaNode="384:16324"
      role="sys-admin"
      completedBy="Sys Admin"
      title="Your chat widget is ready"
      description={
        <p>
          Designed from {brand.siteHost}: your colours, logo and the friendly-but-brief tone in your top macros.
        </p>
      }
      footer={
        <>
          <TextButton type="button" variant="primary" suffixIcon="ArrowRight">
            Publish
          </TextButton>
          <TextButton type="button" variant="secondary">
            Edit widget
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
          <strong>3</strong>
          <span>brand colours matched</span>
        </div>
        <div className="ws-crew-detail__stat">
          <strong>4</strong>
          <span>greetings drafted</span>
        </div>
        <div className="ws-crew-detail__stat">
          <strong>EN, ES</strong>
          <span>languages on</span>
        </div>
      </div>

      <div className="ws-crew-detail__widget-preview">
        <div className="ws-crew-detail__widget-mock">
          <header className="ws-crew-detail__widget-header">
            <p>{brand.company} Support</p>
            <span>Usually replies instantly</span>
          </header>
          <p className="ws-crew-detail__widget-bubble">
            Hi, I&apos;m {brand.company} Support. How can I help with your trip?
          </p>
          <div className="ws-crew-detail__widget-chips">
            <span>Change booking</span>
            <span>Baggage</span>
            <span>Refund status</span>
          </div>
          <div className="ws-crew-detail__widget-input">Type a message</div>
        </div>
      </div>

      <section className="ws-crew-detail__panel">
        <h2 className="ws-crew-detail__panel-title">What I set up</h2>
        {SETUP_ROWS.map((row) => (
          <div key={row.label} className="ws-crew-detail__setup-row">
            <div>
              <p className="ws-crew-detail__setup-label">{row.label}</p>
              <p className="ws-crew-detail__setup-detail">{row.detail}</p>
            </div>
            <span className="ws-crew-detail__setup-badge">{row.badge}</span>
          </div>
        ))}
      </section>
    </CrewDetailShell>
  );
}
