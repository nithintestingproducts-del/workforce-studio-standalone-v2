import { TextButton } from '@freshworks/dew-components';
import { useOnboardingForm } from '../../../OnboardingFormContext';
import { CrewDetailShell } from './CrewDetailShell';

const ARTICLES = [
  {
    title: 'Flight cancellation policy',
    meta: 'Last edited 3 years ago · 12.4k views',
    status: 'Out of date',
  },
  { title: 'Baggage allowance', meta: 'Fees changed in 2024 · 9.8k views', status: 'Out of date' },
  { title: 'Changing a booking', meta: 'Last edited 26 months ago · 8.1k views', status: 'Review' },
  { title: 'Refund timelines', meta: 'Last edited 2 years ago · 6.3k views', status: 'Review' },
];

export function HelpCenterDetail() {
  const { patch } = useOnboardingForm();

  return (
    <CrewDetailShell
      figmaNode="379:52390"
      role="knowledge-manager"
      completedBy="Knowledge manager"
      title="Your Help Center health report"
      description={
        <p>
          I read all 530 articles. Most are still accurate, and 118 haven&apos;t been touched in over two
          years.
        </p>
      }
      footer={
        <>
          <TextButton type="button" variant="primary">
            Refresh the 37 now
          </TextButton>
          <TextButton type="button" variant="secondary">
            Download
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
          <strong>412</strong>
          <span>current</span>
        </div>
        <div className="ws-crew-detail__stat">
          <strong>118</strong>
          <span>older than 2 years</span>
        </div>
        <div className="ws-crew-detail__stat">
          <strong>37</strong>
          <span>likely out of date</span>
        </div>
      </div>

      <section className="ws-crew-detail__panel ws-crew-detail__panel--tint">
        <div className="ws-crew-detail__bar-row">
          <span>Current</span>
          <span className="ws-crew-detail__bar-track">
            <span className="ws-crew-detail__bar-fill ws-crew-detail__bar-fill--teal" style={{ width: '78%' }} />
          </span>
          <span>78%</span>
        </div>
        <div className="ws-crew-detail__bar-row">
          <span>2 years or older</span>
          <span className="ws-crew-detail__bar-track">
            <span className="ws-crew-detail__bar-fill ws-crew-detail__bar-fill--teal" style={{ width: '22%' }} />
          </span>
          <span>22%</span>
        </div>
      </section>

      <section className="ws-crew-detail__panel">
        <h2 className="ws-crew-detail__panel-title">Oldest and most viewed</h2>
        {ARTICLES.map((row) => (
          <div key={row.title} className="ws-crew-detail__list-row">
            <div>
              <p className="ws-crew-detail__setup-label">{row.title}</p>
              <p className="ws-crew-detail__setup-detail">{row.meta}</p>
            </div>
            <span
              className={`ws-crew-detail__article-badge ws-crew-detail__article-badge--${row.status === 'Review' ? 'review' : 'stale'}`}
            >
              {row.status}
            </span>
          </div>
        ))}
      </section>
    </CrewDetailShell>
  );
}
