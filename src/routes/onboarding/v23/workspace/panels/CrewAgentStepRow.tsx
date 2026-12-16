import { useEffect, useState, type AnimationEvent } from 'react';
import { Icon } from '@freshworks/dew-components';
import type { CrewStepCta, CrewStepView } from '../useCrewAtWorkSequence';

type CrewAgentStepRowProps = {
  step: CrewStepView;
  showConnector: boolean;
  onCta?: (cta: CrewStepCta) => void;
};

export function CrewAgentStepRow({ step, showConnector, onCta }: CrewAgentStepRowProps) {
  const { status, title, subtitle, progressPercent, muted, cta } = step;
  const [isEntering, setIsEntering] = useState(true);

  useEffect(() => {
    if (!isEntering) return;
    const id = window.setTimeout(() => setIsEntering(false), 700);
    return () => window.clearTimeout(id);
  }, [isEntering]);

  const handleEnterAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.animationName === 'ws-crew-step-enter') {
      setIsEntering(false);
    }
  };

  return (
    <div
      className={`ws-crew-step${isEntering ? ' ws-crew-step--enter' : ''}${muted ? ' ws-crew-step--muted' : ''}${status === 'complete' ? ' ws-crew-step--complete' : ''}`}
      onAnimationEnd={handleEnterAnimationEnd}
    >
      <div className="ws-crew-step__rail">
        <span
          className={`ws-crew-step__indicator ws-crew-step__indicator--${status}`}
          aria-hidden
        >
          {status === 'complete' && <Icon name="CircleCheck" strokeColor="#00795c" />}
          {status === 'loading' && <span className="ws-crew-step__spinner" />}
          {status === 'pending' && <span className="ws-crew-step__dot" />}
        </span>
        {showConnector && <span className="ws-crew-step__connector" aria-hidden />}
      </div>
      <div className="ws-crew-step__body">
        <p className="ws-crew-step__title">{title}</p>
        <p className="ws-crew-step__subtitle">{subtitle}</p>
        {typeof progressPercent === 'number' && status === 'loading' && (
          <div className="ws-crew-step__progress">
            <span className="ws-crew-step__progress-track">
              <span
                className="ws-crew-step__progress-fill"
                style={{ ['--progress-scale' as string]: `${progressPercent / 100}` }}
              />
            </span>
            <span className="ws-crew-step__progress-label">{progressPercent}%</span>
          </div>
        )}
        {cta && status === 'complete' && (
          <button
            type="button"
            className={`ws-crew-step__cta ws-crew-step__cta--${cta.variant}`}
            aria-disabled={!cta.detailPhase}
            title={!cta.detailPhase ? 'Coming soon' : undefined}
            onClick={() => cta.detailPhase && onCta?.(cta)}
          >
            {cta.label}
            <Icon name="ArrowRight" />
          </button>
        )}
      </div>
    </div>
  );
}
