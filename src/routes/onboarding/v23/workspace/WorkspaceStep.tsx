import { useNavigate } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import { useOnboardingForm } from '../OnboardingFormContext';
import studioMark from '@/assets/v23/studio-welcome/studio-mark.svg';
import { CrewSetupProgressProvider } from './CrewSetupProgressContext';
import { WorkspaceChrome } from './WorkspaceChrome';
import { CrewAtWorkPanel } from './panels/CrewAtWorkPanel';
import { HelpCenterDetail } from './panels/crewDetails/HelpCenterDetail';
import { PreviewWidgetDetail } from './panels/crewDetails/PreviewWidgetDetail';
import { SlaBreachesDetail } from './panels/crewDetails/SlaBreachesDetail';
import { ZendeskScanDetail } from './panels/crewDetails/ZendeskScanDetail';
import { normalizeWorkspacePhase, type WorkspacePhase } from './workspaceState';
import '@/styles/v23/workspace-crew-at-work.css';
import '@/styles/v23/workspace-crew-details.css';
import '@/styles/v23/studio-welcome.css';

function CrewDetailRouter({ phase }: { phase: WorkspacePhase }) {
  switch (phase) {
    case 'crewDetailPreviewWidget':
      return <PreviewWidgetDetail />;
    case 'crewDetailSla':
      return <SlaBreachesDetail />;
    case 'crewDetailZendeskScan':
      return <ZendeskScanDetail />;
    case 'crewDetailHelpCenter':
      return <HelpCenterDetail />;
    default:
      return null;
  }
}

export default function WorkspaceStep() {
  const navigate = useNavigate();
  const { form } = useOnboardingForm();
  const phase = normalizeWorkspacePhase(form.workspacePhase);
  const isDetail = phase.startsWith('crewDetail');
  const canvasClassName = isDetail ? 'ws-intro-canvas--crew-detail' : 'ws-intro-canvas--crew-at-work';

  if (!isDetail) {
    return (
      <CrewSetupProgressProvider>
        <div className="studio-welcome">
          <header className="studio-welcome__header">
            <img className="studio-welcome__mark" src={studioMark} alt="" width={28} height={28} />
            <p className="studio-welcome__wordmark">Freshworks Studio</p>
          </header>
          <main className="studio-welcome__main">
            <CrewAtWorkPanel />
          </main>
          <footer className="studio-welcome__footer">
            <TextButton
              type="button"
              variant="secondary"
              onClick={() => navigate('/onboarding/meet-digits')}
            >
              Go to digits simulation
            </TextButton>
          </footer>
        </div>
      </CrewSetupProgressProvider>
    );
  }

  return (
    <CrewSetupProgressProvider>
      <WorkspaceChrome canvasClassName={canvasClassName}>
        <CrewDetailRouter phase={phase} />
      </WorkspaceChrome>
    </CrewSetupProgressProvider>
  );
}
