import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import studioMark from '@/assets/v23/studio-welcome/studio-mark.svg';
import '@/styles/v23/digits-simulation.css';

type SimulationPhase = 'idle' | 'loading' | 'loaded';
type PeriodDays = 7 | 30 | 90;

const PERIODS: PeriodDays[] = [7, 30, 90];

const PROJECTED_IDLE = [
  { key: 'cost', label: 'Cost saved' },
  { key: 'time', label: 'Time saved' },
] as const;

type CategoryRow = {
  title: string;
  meta: string;
  outcome: string;
  detail: string;
  team: boolean;
};

type PeriodSnapshot = {
  baselineIdle: { value: string; label: string }[];
  baselineLoaded: { value: string; label: string }[];
  // highlight: true marks the one projected card rendered with the green highlight (Cost saved).
  projectedLoaded: { value: string; label: string; highlight: boolean }[];
  commonTopics: string[];
  categories: CategoryRow[];
};

function scaleRequests(base30: number, period: PeriodDays): number {
  return Math.max(1, Math.round((base30 * period) / 30));
}

function buildCategories(period: PeriodDays): CategoryRow[] {
  const howTo = scaleRequests(380, period);
  const policy = scaleRequests(140, period);
  const software = scaleRequests(170, period);
  const passwords = scaleRequests(150, period);
  const devices = scaleRequests(130, period);
  const outages = scaleRequests(70, period);
  const other = scaleRequests(200, period);

  const handled = (requests: number, rate: number) => Math.max(1, Math.round(requests * rate));
  const hrs = (base30: number) => Math.max(1, Math.round((base30 * period) / 30));

  return [
    {
      title: 'How-to questions',
      meta: `${howTo} requests · Concierge`,
      outcome: `${handled(howTo, 0.85)} handled`,
      detail: `≈ ${hrs(43)} hrs back`,
      team: false,
    },
    {
      title: 'Policy and HR questions',
      meta: `${policy} requests · Concierge`,
      outcome: `${handled(policy, 0.25)} handled`,
      detail: `≈ ${hrs(6)} hrs back`,
      team: false,
    },
    {
      title: 'Software and licences',
      meta: `${software} requests · Ticket Resolver + Software Handler`,
      outcome: `${handled(software, 0.75)} handled`,
      detail: `≈ ${hrs(43)} hrs back`,
      team: false,
    },
    {
      title: 'Passwords and access',
      meta: `${passwords} requests · Ticket Resolver`,
      outcome: `${handled(passwords, 0.6)} handled`,
      detail: `≈ ${hrs(18)} hrs back`,
      team: false,
    },
    {
      title: 'Devices and hardware',
      meta: `${devices} requests · Ticket Resolver + Hardware Handler`,
      outcome: `${handled(devices, 0.22)} handled`,
      detail: `≈ ${hrs(12)} hrs back`,
      team: false,
    },
    {
      title: 'Outages',
      meta: `${outages} requests · Incident Resolver`,
      outcome: 'Your team',
      detail: '',
      team: true,
    },
    {
      title: 'Everything else',
      meta: `${other} requests · Your team`,
      outcome: 'Your team',
      detail: '',
      team: true,
    },
  ];
}

function buildCommonTopics(period: PeriodDays): string[] {
  return [
    `How-to questions · ${scaleRequests(380, period)}`,
    `Everything else · ${scaleRequests(200, period)}`,
    `Software and licences · ${scaleRequests(170, period)}`,
    `Passwords and access · ${scaleRequests(150, period)}`,
  ];
}

const PERIOD_DATA: Record<PeriodDays, PeriodSnapshot> = {
  7: {
    baselineIdle: [
      { value: '2.5k', label: 'Tickets resolved' },
      { value: '22', label: 'Human agents involved' },
      { value: '3.0k', label: 'Total resolution time (hrs)' },
      { value: '$28', label: 'Avg cost per ticket' },
    ],
    baselineLoaded: [
      { value: '2.5k', label: 'Tickets resolved' },
      { value: '22', label: 'Human agents involved' },
      { value: '3.0k hrs', label: 'Total resolution time' },
      { value: '$28', label: 'Avg cost per ticket' },
      { value: '$56k', label: 'Total cost' },
    ],
    projectedLoaded: [
      { value: '$47k', label: 'Cost saved', highlight: true },
      { value: '2.9k hrs', label: 'Time saved', highlight: false },
      { value: '12 FTE', label: 'FTE saved', highlight: false },
    ],
    commonTopics: buildCommonTopics(7),
    categories: buildCategories(7),
  },
  30: {
    baselineIdle: [
      { value: '10.6k', label: 'Tickets resolved' },
      { value: '45', label: 'Human agents involved' },
      { value: '12.7k', label: 'Total resolution time (hrs)' },
      { value: '$28', label: 'Avg cost per ticket' },
    ],
    baselineLoaded: [
      { value: '10.6k', label: 'Tickets resolved' },
      { value: '45', label: 'Human agents involved' },
      { value: '12.7k hrs', label: 'Total resolution time' },
      { value: '$28', label: 'Avg cost per ticket' },
      { value: '$240k', label: 'Total cost' },
    ],
    projectedLoaded: [
      { value: '$200k', label: 'Cost saved', highlight: true },
      { value: '12.5k hrs', label: 'Time saved', highlight: false },
      { value: '50 FTE', label: 'FTE saved', highlight: false },
    ],
    commonTopics: buildCommonTopics(30),
    categories: buildCategories(30),
  },
  90: {
    baselineIdle: [
      { value: '31.8k', label: 'Tickets resolved' },
      { value: '58', label: 'Human agents involved' },
      { value: '38.1k', label: 'Total resolution time (hrs)' },
      { value: '$28', label: 'Avg cost per ticket' },
    ],
    baselineLoaded: [
      { value: '31.8k', label: 'Tickets resolved' },
      { value: '58', label: 'Human agents involved' },
      { value: '38.1k hrs', label: 'Total resolution time' },
      { value: '$28', label: 'Avg cost per ticket' },
      { value: '$720k', label: 'Total cost' },
    ],
    projectedLoaded: [
      { value: '$600k', label: 'Cost saved', highlight: true },
      { value: '37.5k hrs', label: 'Time saved', highlight: false },
      { value: '150 FTE', label: 'FTE saved', highlight: false },
    ],
    commonTopics: buildCommonTopics(90),
    categories: buildCategories(90),
  },
};

const WORKER_SPRITE_INDICES = [0, 1, 2, 3, 4] as const;

const LOADING_MS = 900;

function WorkerAvatars() {
  return (
    <div className="digits-sim__avatars" aria-hidden>
      {WORKER_SPRITE_INDICES.map((index) => (
        <span
          key={index}
          className="digits-sim__avatar"
          style={{ backgroundPosition: `${index * 20}% 42%` }}
        />
      ))}
    </div>
  );
}

export default function DigitsSimulationStep() {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<PeriodDays>(30);
  const [phase, setPhase] = useState<SimulationPhase>('idle');

  const simulate = useCallback(() => {
    if (phase !== 'idle') return;
    setPhase('loading');
  }, [phase]);

  useEffect(() => {
    if (phase !== 'loading') return;
    const timer = window.setTimeout(() => setPhase('loaded'), LOADING_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const isLoaded = phase === 'loaded';
  const isLoading = phase === 'loading';
  const snapshot = PERIOD_DATA[period];
  const baseline = isLoaded ? snapshot.baselineLoaded : snapshot.baselineIdle;

  return (
    <div className={`digits-sim${isLoaded ? ' digits-sim--loaded' : ''}`}>
      <header className="digits-sim__header">
        <img className="digits-sim__mark" src={studioMark} alt="" width={28} height={28} />
        <p className="digits-sim__wordmark">Freshworks Studio</p>
      </header>

      <main className="digits-sim__main">
        <div className="digits-sim__content">
          <header className="digits-sim__hero">
            <p className="digits-sim__kicker">See the value using DIGIT</p>
            <h1 className="digits-sim__title">Simulate Digits on your past tickets</h1>
            <p className="digits-sim__sub">Based on tickets from past {period} days</p>
          </header>

          <section className="digits-sim__block" aria-label="Current Baseline">
            <div className="digits-sim__block-head">
              <h2 className="digits-sim__section-title">Current Baseline</h2>
              <div className="digits-sim__period" role="group" aria-label="Reporting period">
                {PERIODS.map((days) => (
                  <button
                    key={days}
                    type="button"
                    className={`digits-sim__period-btn${period === days ? ' is-active' : ''}`}
                    onClick={() => setPeriod(days)}
                    disabled={isLoading}
                  >
                    {days} days
                  </button>
                ))}
              </div>
            </div>
            <div
              className={`digits-sim__baseline${isLoaded ? ' digits-sim__baseline--five' : ''}`}
            >
              {baseline.map((item, index) => (
                <article
                  key={item.label}
                  className={`digits-sim__stat${
                    isLoaded && index === baseline.length - 1 ? ' digits-sim__reveal' : ''
                  }`}
                >
                  <p className="digits-sim__stat-value digits-sim__stat-value--period">{item.value}</p>
                  <p className="digits-sim__stat-label">{item.label}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="digits-sim__block" aria-label="Projected with Digits">
            <div className="digits-sim__projected-head">
              <h2 className="digits-sim__section-title">Projected with Digits</h2>
              <WorkerAvatars />
            </div>

            <div
              className={`digits-sim__projected-layout${
                isLoaded ? ' digits-sim__projected-layout--loaded' : ''
              }`}
            >
              {isLoaded ? (
                snapshot.projectedLoaded.map((item, index) => (
                  <article
                    key={item.label}
                    className={`digits-sim__stat digits-sim__stat--projected digits-sim__reveal${
                      item.highlight ? ' digits-sim__stat--highlight' : ''
                    }`}
                    style={{ animationDelay: `${index * 70}ms` }}
                  >
                    <p
                      className={`digits-sim__stat-value digits-sim__stat-value--fade${
                        item.highlight ? ' digits-sim__stat-value--emphasis' : ''
                      }`}
                    >
                      {item.value}
                    </p>
                    <p className="digits-sim__stat-label digits-sim__stat-label--projected">
                      {item.label}
                    </p>
                  </article>
                ))
              ) : (
                <>
                  {PROJECTED_IDLE.map((item) => (
                    <article key={item.key} className="digits-sim__stat digits-sim__stat--projected">
                      {isLoading ? (
                        <span className="digits-sim__skeleton digits-sim__skeleton--value" aria-hidden />
                      ) : (
                        <p className="digits-sim__stat-value digits-sim__stat-value--placeholder">--</p>
                      )}
                      <p className="digits-sim__stat-label digits-sim__stat-label--projected">
                        {item.label}
                      </p>
                    </article>
                  ))}
                  <div className="digits-sim__projected-action">
                    <button
                      type="button"
                      className="digits-sim__simulate"
                      onClick={simulate}
                      disabled={isLoading}
                      aria-busy={isLoading}
                    >
                      {isLoading ? 'Simulating…' : 'Simulate in Sandbox'}
                    </button>
                  </div>
                </>
              )}
            </div>

            {isLoaded ? (
              <div className="digits-sim__loaded digits-sim__reveal">
                <div className="digits-sim__common">
                  <p className="digits-sim__common-label">Most common</p>
                  <div className="digits-sim__chips">
                    {snapshot.commonTopics.map((topic) => (
                      <span key={topic} className="digits-sim__chip">
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="digits-sim__categories">
                  <p className="digits-sim__common-label">Ticket categories handled</p>
                  <div className="digits-sim__category-list">
                    {snapshot.categories.map((row, index) => (
                      <div
                        key={row.title}
                        className="digits-sim__category-row digits-sim__reveal"
                        style={{ animationDelay: `${index * 60}ms` }}
                      >
                        <div className="digits-sim__category-main">
                          <p className="digits-sim__category-title">{row.title}</p>
                          <p className="digits-sim__category-meta">{row.meta}</p>
                        </div>
                        <div className="digits-sim__category-outcome">
                          <p
                            className={
                              row.team
                                ? 'digits-sim__category-team'
                                : 'digits-sim__category-handled'
                            }
                          >
                            {row.outcome}
                          </p>
                          {row.detail ? (
                            <p className="digits-sim__category-detail">{row.detail}</p>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </section>

        </div>
      </main>

      {isLoaded ? (
        <footer className="digits-sim__footer digits-sim__reveal">
          <div className="digits-sim__footer-inner">
            <button
              type="button"
              className="digits-sim__activate"
              onClick={() => navigate('/discover/overview')}
            >
              Go to Digits Studio
            </button>
          </div>
        </footer>
      ) : null}
    </div>
  );
}
