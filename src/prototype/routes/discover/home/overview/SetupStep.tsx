import { Icon, TextButton } from '@freshworks/dew-components';
import { Badge } from '../../../../components/ui';
import type { WorkerAvatarId } from '../../../../components/WorkerAvatar';
import WorkerLabel from '../../../../components/WorkerLabel';
import './before.css';

export type SetupStepProps = {
  /** Zero-based position; shown as index + 1 until the step is done. */
  index: number;
  title: string;
  /** One line on why the step matters. */
  why: string;
  done: boolean;
  /** The next step to do: primary "Start". Other open steps show "Open". */
  current: boolean;
  onAction: () => void;
  /** A built worker's step shows that worker's icon before the title. */
  worker?: WorkerAvatarId;
};

/** One checklist row: number or check, copy, and Start / Open / Done. */
export function SetupStep({ index, title, why, done, current, onAction, worker }: SetupStepProps) {
  return (
    <li className={`ovw-step${done ? ' is-done' : ''}${current ? ' is-current' : ''}`}>
      <span className="ovw-step-num" aria-hidden="true">
        {done ? <Icon name="Check" size="sm" /> : index + 1}
      </span>
      <div className="ovw-row-copy">
        <b>{worker ? <WorkerLabel worker={worker}>{title}</WorkerLabel> : title}</b>
        <span>{why}</span>
      </div>
      {done ? (
        <Badge tone="success">
          <Icon name="Check" size="sm" />
          Done
        </Badge>
      ) : (
        <TextButton
          variant={current ? 'primary' : 'secondary'}
          size="mini"
          type="button"
          aria-label={`${current ? 'Start' : 'Open'}: ${title}`}
          onClick={onAction}
        >
          {current ? 'Start' : 'Open'}
        </TextButton>
      )}
    </li>
  );
}
