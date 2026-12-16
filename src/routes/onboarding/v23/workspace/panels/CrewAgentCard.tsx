import { useEffect, useState, type AnimationEvent } from 'react';
import { CrewWorkerAvatar, type CrewWorkerRole } from '../CrewWorkerAvatar';
import { CrewCardGradient } from '../CrewCardGradient';
import type { CrewStepCta, CrewStepView } from '../useCrewAtWorkSequence';
import { CrewAgentStepRow } from './CrewAgentStepRow';

export type CrewSummaryMetric = {
  value: string;
  label: string;
};

type CrewAgentCardProps = {
  role: CrewWorkerRole | 'insights';
  title: string;
  subtitle: string;
  savedLabel: string;
  showSaved?: boolean;
  steps: CrewStepView[];
  gradientVariant: 'sys-admin' | 'knowledge-manager' | 'insights';
  onCta?: (cta: CrewStepCta) => void;
  summary?: {
    completedLabel: string;
    metrics: CrewSummaryMetric[];
  } | null;
  showSummary?: boolean;
};

export function CrewAgentCard({
  role,
  title,
  subtitle,
  savedLabel,
  showSaved = true,
  steps,
  gradientVariant,
  onCta,
  summary = null,
  showSummary = false,
}: CrewAgentCardProps) {
  const avatarRole = role === 'insights' ? 'insights-tracker' : role;
  const avatarLoading = steps.some((step) => step.status === 'loading');
  const [isEntering, setIsEntering] = useState(true);

  useEffect(() => {
    if (!isEntering) return;
    const id = window.setTimeout(() => setIsEntering(false), 700);
    return () => window.clearTimeout(id);
  }, [isEntering]);

  const handleEnterAnimationEnd = (event: AnimationEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.animationName === 'ws-crew-card-enter') {
      setIsEntering(false);
    }
  };

  return (
    <article
      className={`ws-crew-card${isEntering ? ' ws-crew-card--enter' : ''}${showSummary ? ' ws-crew-card--summary' : ''}`}
      onAnimationEnd={handleEnterAnimationEnd}
    >
      <CrewCardGradient variant={gradientVariant} />
      <header className="ws-crew-card__header">
        <CrewWorkerAvatar
          role={avatarRole}
          loading={avatarLoading}
          className="ws-crew-card__avatar"
        />
        <div className="ws-crew-card__titles">
          <h2 className="ws-crew-card__title">{title}</h2>
          <p className="ws-crew-card__subtitle-swap" aria-live="polite">
            <span className={showSummary ? 'is-out' : 'is-in'}>{subtitle}</span>
            {summary ? (
              <span className={showSummary ? 'is-in' : 'is-out'}>{summary.completedLabel}</span>
            ) : null}
          </p>
        </div>
      </header>
      {showSaved ? (
        <p className="ws-crew-card__saved">
          <strong>{savedLabel.replace(' saved so far', '')}</strong>
          {' saved so far'}
        </p>
      ) : null}
      <div className={`ws-crew-card__swap${showSummary ? ' is-summary' : ''}`}>
        <div className="ws-crew-card__steps" aria-hidden={showSummary}>
          {steps.map((step, index) => (
            <CrewAgentStepRow
              key={step.id}
              step={step}
              showConnector={index < steps.length - 1}
              onCta={onCta}
            />
          ))}
        </div>
        {summary ? (
          <div className="ws-crew-card__metrics" aria-hidden={!showSummary}>
            {summary.metrics.map((metric, index) => (
              <div key={`${metric.label}-${index}`} className="ws-crew-card__metric">
                <p className="ws-crew-card__metric-value">{metric.value}</p>
                <p className="ws-crew-card__metric-label">{metric.label}</p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}
