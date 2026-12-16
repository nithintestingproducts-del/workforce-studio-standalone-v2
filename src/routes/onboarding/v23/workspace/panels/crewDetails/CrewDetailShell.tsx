import type { ReactNode } from 'react';
import { Icon } from '@freshworks/dew-components';
import { useOnboardingForm } from '../../../OnboardingFormContext';
import { CrewWorkerAvatar, type CrewWorkerRole } from '../../CrewWorkerAvatar';

type CrewDetailShellProps = {
  figmaNode: string;
  completedBy: string;
  role: CrewWorkerRole;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

export function CrewDetailShell({
  figmaNode,
  completedBy,
  role,
  title,
  description,
  children,
  footer,
}: CrewDetailShellProps) {
  const { patch } = useOnboardingForm();

  return (
    <div className="ws-crew-detail onboarding-step-enter" data-figma-node={figmaNode}>
      <button
        type="button"
        className="ws-crew-detail__back"
        onClick={() => patch({ workspacePhase: 'crewAtWork' })}
      >
        <Icon name="ArrowLeft" />
        Back to your crew
      </button>

      <div className="ws-crew-detail__status">
        <CrewWorkerAvatar role={role} className="ws-crew-detail__status-avatar" />
        <span className="ws-crew-detail__status-label">Completed by {completedBy}</span>
        <span className="ws-crew-detail__status-badge">Done</span>
      </div>

      <h1 className="ws-crew-detail__title">{title}</h1>
      {description && <div className="ws-crew-detail__description">{description}</div>}

      <div className="ws-crew-detail__content">{children}</div>

      {footer && <div className="ws-crew-detail__footer">{footer}</div>}
    </div>
  );
}
