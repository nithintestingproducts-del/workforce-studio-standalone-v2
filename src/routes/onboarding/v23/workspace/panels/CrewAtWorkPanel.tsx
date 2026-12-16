import { useOnboardingForm } from '../../OnboardingFormContext';
import { zendeskHostFromSubdomain } from '../../normalizeZendeskSubdomain';
import { useCrewSetupProgress } from '../CrewSetupProgressContext';
import {
  KNOWLEDGE_SCAN_SUMMARY,
  SYS_ADMIN_SCAN_SUMMARY,
  useScanSummaryReveal,
} from '../scanSummary';
import type { CrewStepCta } from '../useCrewAtWorkSequence';
import type { WorkspacePhase } from '../workspaceState';
import { CrewAgentCard } from './CrewAgentCard';
import { StudioWhileYouWait } from './StudioWhileYouWait';
import '@/styles/v23/studio-welcome.css';

export function CrewAtWorkPanel() {
  const { form, patch } = useOnboardingForm();
  const crew = useCrewSetupProgress();
  const showSummary = useScanSummaryReveal(crew.crewSetupComplete);
  const zendeskHost = zendeskHostFromSubdomain(form.zendeskSubdomain);

  const handleCta = (cta: CrewStepCta) => {
    if (!cta.detailPhase) return;
    patch({ workspacePhase: cta.detailPhase as WorkspacePhase });
  };

  return (
    <div className="ws-crew-at-work" data-figma-node="2:189">
      <header className="studio-welcome__copy">
        <p className="studio-welcome__kicker">Welcome to Freshworks Studio</p>
        <h1 className="studio-welcome__title">
          Migrating from <span>Zendesk</span> to Digits
        </h1>
        <p className="studio-welcome__lede">
          Meanwhile, you can connect your applications to help Digits with relevant knowledge
        </p>
      </header>

      <div className="ws-crew-at-work__cards">
        <CrewAgentCard
          role="sys-admin"
          title="Sys Admin"
          subtitle={`Scanning ${zendeskHost}`}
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
    </div>
  );
}
