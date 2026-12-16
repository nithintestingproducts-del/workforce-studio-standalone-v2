import './setup-problem.css';
import type { SetupCopy } from './types';

export interface AskBarProps {
  /** COPY.ask */
  copy: SetupCopy['ask'];
  /** actions.startSetup */
  onStart: () => void;
}

/** The soft blue bar under the replay: one question, one button. */
export function AskBar({ copy, onStart }: AskBarProps) {
  return (
    <div className="ps-ask">
      <div>
        <p className="ps-ask__title">{copy.title}</p>
        <p className="ps-ask__body">{copy.body}</p>
      </div>
      <button type="button" className="ps-btn ps-btn--primary ps-btn--lg" onClick={onStart}>
        {copy.action}
      </button>
    </div>
  );
}
