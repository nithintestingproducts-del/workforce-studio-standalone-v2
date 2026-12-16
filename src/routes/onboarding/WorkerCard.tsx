import { Checkbox, TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../components/WorkerAvatar';
import type { Worker } from './data';
import './onboarding.css';

export default function WorkerCard({
  worker,
  selected,
  pulsing,
  onSelect,
  onHowItWorks,
  onUncheck,
  onPulseEnd,
}: {
  worker: Worker;
  selected: boolean;
  pulsing: boolean;
  onSelect: () => void;
  onHowItWorks: () => void;
  onUncheck: () => void;
  onPulseEnd: () => void;
}) {
  return (
    <article
      role="listitem"
      className={`onb-card${selected ? ' is-selected' : ''}${pulsing ? ' is-pulse' : ''}`}
      onAnimationEnd={() => {
        if (pulsing) onPulseEnd();
      }}
    >
      <button type="button" className="onb-card-main" aria-pressed={selected} onClick={onSelect}>
        <div className="onb-card-art">
          <WorkerAvatar worker={worker.id} size="hero" />
        </div>
        <div className="onb-card-copy">
          <span className="onb-card-name">{worker.name}</span>
          <p className="onb-card-desc">{worker.description}</p>
        </div>
      </button>
      <div className="onb-card-foot">
        <TextButton variant="secondary" size="mini" type="button" onClick={onHowItWorks}>
          How it works
        </TextButton>
        {selected && (
          <span className="onb-check">
            <Checkbox
              checked
              aria-label={`${worker.name} selected`}
              onChange={(checked) => {
                if (!checked) onUncheck();
              }}
            />
          </span>
        )}
      </div>
    </article>
  );
}
