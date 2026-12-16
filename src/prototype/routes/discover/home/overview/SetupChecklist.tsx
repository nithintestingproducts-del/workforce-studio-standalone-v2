import { TextButton } from '@freshworks/dew-components';
import { Card } from '../../../../components/ui';
import { stepCta, type StepView } from './derive';
import { ProgressRing } from './ProgressRing';
import { isBuiltWorker } from '../../../../components/WorkerAvatar';
import { SetupStep } from './SetupStep';
import type { SetupStepDef, StepId } from './types';
import './before.css';

export type SetupChecklistProps = {
  steps: StepView[];
  /** Share of steps done, 0 to 100. */
  progressPct: number;
  /** First step not done, or null when all are. */
  nextStep: SetupStepDef | null;
  /** Start or open a step. */
  onStep: (id: StepId) => void;
  /** All six done: opens the "Start your crew" summary. */
  onLaunch: () => void;
};

/** The main task before launch: a ring, "Set up your crew", and six steps in order. */
export function SetupChecklist({ steps, progressPct, nextStep, onStep, onLaunch }: SetupChecklistProps) {
  return (
    <Card as="section" pad="none" className="ovw-check" aria-labelledby="ovw-check-title">
      <div className="ovw-check-head">
        <div className="ovw-check-lead">
          <ProgressRing pct={progressPct} />
          <div className="ovw-check-copy">
            <h2 id="ovw-check-title">Set up your crew</h2>
            <p>
              {nextStep
                ? `Next: ${nextStep.title}. Each step takes a few minutes, and you can come back any time.`
                : 'Everything is set up. Start your crew when you’re ready.'}
            </p>
          </div>
        </div>
        {nextStep ? (
          <TextButton variant="primary" type="button" onClick={() => onStep(nextStep.id)}>
            {stepCta(nextStep)}
          </TextButton>
        ) : (
          <TextButton variant="primary" type="button" onClick={onLaunch}>
            Start your crew
          </TextButton>
        )}
      </div>
      <ol className="ovw-steps">
        {steps.map((step) => (
          <SetupStep
            key={step.id}
            index={step.index}
            title={step.title}
            why={step.why}
            done={step.done}
            current={nextStep?.id === step.id}
            onAction={() => onStep(step.id)}
            worker={isBuiltWorker(step.id) ? step.id : undefined}
          />
        ))}
      </ol>
    </Card>
  );
}
