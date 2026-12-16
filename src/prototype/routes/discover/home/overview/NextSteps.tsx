import { TextButton } from '@freshworks/dew-components';
import { Card, EmptyState } from '../../../../components/ui';
import { NudgeCard } from './NudgeCard';
import type { NudgeView } from './derive';
import type { NudgeId } from './types';
import './after.css';

export type NextStepsProps = {
  /** Open nudges, ranked by hours (see `openNudges`). */
  nudges: NudgeView[];
  /** Hours a month all of them would add. */
  totalHours: number;
  onAct: (id: NudgeId) => void;
  /** Opens the Improve page. */
  onSeeAll: () => void;
};

/** "What would help next": up to four ranked suggestions, each with evidence and one button. */
export function NextSteps({ nudges, totalHours, onAct, onSeeAll }: NextStepsProps) {
  return (
    <section className="ovw-section">
      <div className="ovw-section-head">
        <div>
          <h3>What would help next</h3>
          {nudges.length > 0 ? (
            <p>
              Ranked by hours. Do all {nudges.length} and get about {totalHours} more hours a month.
            </p>
          ) : null}
        </div>
        <TextButton variant="link" size="default" type="button" onClick={onSeeAll}>
          See all in Improve
        </TextButton>
      </div>
      {nudges.length > 0 ? (
        <div className="ovw-nudges">
          {nudges.map((nudge) => (
            <NudgeCard
              key={nudge.id}
              rank={nudge.rank}
              eyebrow={nudge.area}
              title={nudge.title}
              evidence={nudge.why}
              hours={nudge.hours}
              dollars={nudge.dollars}
              cta={nudge.cta}
              onAct={() => onAct(nudge.id)}
            />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState compact title="You’ve done everything we suggest right now." />
        </Card>
      )}
    </section>
  );
}
