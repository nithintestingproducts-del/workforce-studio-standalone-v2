import { useNavigate } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import { useOnboardingForm } from '../OnboardingFormContext';
import { normalizeZendeskSubdomain } from '../normalizeZendeskSubdomain';
import { stepPath } from '../onboardingNavigation';
import { CrewSetupProgressProvider, useCrewSetupProgress } from '../workspace/CrewSetupProgressContext';
import { CrewAgentCard } from '../workspace/panels/CrewAgentCard';
import { StudioWhileYouWait } from '../workspace/panels/StudioWhileYouWait';
import {
  KNOWLEDGE_SCAN_SUMMARY,
  SYS_ADMIN_SCAN_SUMMARY,
  useScanSummaryReveal,
} from '../workspace/scanSummary';
import type { CrewStepCta } from '../workspace/useCrewAtWorkSequence';
import type { WorkspacePhase } from '../workspace/workspaceState';
import studioMark from '@/assets/v23/studio-welcome/studio-mark.svg';
import '@/styles/v23/workspace-crew-at-work.css';
import '@/styles/v23/studio-welcome.css';

function StudioWelcome() {
  const navigate = useNavigate();
  const { form, patch } = useOnboardingForm();
  const crew = useCrewSetupProgress();
  const showSummary = useScanSummaryReveal(crew.crewSetupComplete);
  const subdomain = normalizeZendeskSubdomain(form.zendeskSubdomain) || 'modemax';

  const handleCta = (cta: CrewStepCta) => {
    if (!cta.detailPhase) return;
    patch({ workspacePhase: cta.detailPhase as WorkspacePhase });
    navigate(stepPath('workspace'));
  };

  return (
    <div
      className={`studio-welcome studio-welcome--migration${
        crew.crewSetupComplete ? ' studio-welcome--with-footer' : ''
      }`}
    >
      <header className="studio-welcome__header">
        <img className="studio-welcome__mark" src={studioMark} alt="" width={28} height={28} />
        <p className="studio-welcome__wordmark">Freshworks Studio</p>
      </header>

      <main className="studio-welcome__main">
        <div className="studio-welcome__copy">
          <p className="studio-welcome__kicker">Welcome to Freshworks Studio</p>
          <h1 className="studio-welcome__title">
            Migrating from <span>Zendesk</span> to Digits
          </h1>
          <p className="studio-welcome__lede">
            Meanwhile, you can connect your applications to help Digits with relevant knowledge
          </p>
        </div>

        <div className="studio-welcome__cards ws-crew-at-work__cards">
          <CrewAgentCard
            role="sys-admin"
            title="Sys Admin"
            subtitle={`Scanning ${subdomain}.zendesk.com`}
            savedLabel={crew.sysAdminSavedLabel}
            showSaved={false}
            steps={crew.sysAdminSteps}
            gradientVariant="sys-admin"
            onCta={handleCta}
            summary={SYS_ADMIN_SCAN_SUMMARY}
            showSummary={showSummary}
          />
          <CrewAgentCard
            role="knowledge-manager"
            title="Knowledge manager"
            subtitle="Creates your knowledge base"
            savedLabel={crew.kmSavedLabel}
            showSaved={false}
            steps={crew.knowledgeSteps}
            gradientVariant="knowledge-manager"
            onCta={handleCta}
            summary={KNOWLEDGE_SCAN_SUMMARY}
            showSummary={showSummary}
          />
        </div>

        <StudioWhileYouWait />
      </main>

      {crew.crewSetupComplete ? (
        <footer className="studio-welcome__footer">
          <div className="studio-welcome__footer-inner">
            <p className="studio-welcome__footer-help">Once you&apos;re ready proceed further</p>
            <TextButton
              type="button"
              variant="primary"
              onClick={() => navigate('/onboarding/meet-digits')}
            >
              Meet your Digits
            </TextButton>
          </div>
        </footer>
      ) : null}
    </div>
  );
}

export default function StudioWelcomeStep() {
  return (
    <CrewSetupProgressProvider pace="studio">
      <StudioWelcome />
    </CrewSetupProgressProvider>
  );
}
