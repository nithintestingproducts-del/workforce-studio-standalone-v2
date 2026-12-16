import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export type Step = {
  id: string;
  title: string;
  /** Shown when the step is open, and (with `showHint`) when it is not. */
  hint?: string;
  showHint?: boolean;
  done: boolean;
  /** The buttons that go with the step while it is open. */
  actions?: ReactNode;
  /** Anything extra under the hint, such as app chips. */
  extra?: ReactNode;
  /** Where a done step's Edit link goes. Omit for no Edit. */
  editTo?: string;
};

/** One list of steps. Only the current one (the first not done) is open with its buttons; done ones show a tick and Edit. */
export function StepList({ steps, label }: { steps: Step[]; label: string }) {
  const current = steps.find((step) => !step.done)?.id;
  return (
    <ol className="ro-steps" aria-label={label}>
      {steps.map((step, index) => {
        const open = step.id === current;
        return (
          <li key={step.id} className={`ro-step${step.done ? ' is-done' : ''}${open ? ' is-current' : ''}`} aria-current={open ? 'step' : undefined}>
            <span className="ro-step-mark" aria-hidden="true">{step.done ? '✓' : index + 1}</span>
            <div className="ro-step-body">
              <b>{step.title}</b>
              {open || (step.showHint && !step.done) ? <small>{step.hint}</small> : null}
              {open && step.extra ? step.extra : null}
              {open && step.actions ? <div className="ro-step-actions">{step.actions}</div> : null}
            </div>
            {!open && step.done && step.editTo ? <Link to={step.editTo} className="ro-edit">Edit<span className="ro-sr"> {step.title}</span></Link> : null}
          </li>
        );
      })}
    </ol>
  );
}
