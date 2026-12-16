import { useNavigate } from 'react-router-dom';
import { OnboardingLayout } from '../OnboardingLayout';
import { useOnboardingForm } from '../OnboardingFormContext';
import { zendeskHostFromSubdomain } from '../normalizeZendeskSubdomain';
import { goToStudioWelcome } from '../studioHandoff';
import { ZendeskConnectMain } from './ZendeskConnectMain';
import { ZendeskAuthBrowserModal } from './ZendeskAuthBrowserModal';

export default function ZendeskAuthStep() {
  const navigate = useNavigate();
  const { form, patch } = useOnboardingForm();

  const email = form.workEmail.trim() || 'horacegladstone@modemax.inc';
  const loginUrl = `${zendeskHostFromSubdomain(form.zendeskSubdomain)}/access/login`;

  const continueDemo = () => {
    patch({ zendeskAuthStarted: true });
    goToStudioWelcome(navigate);
  };

  return (
    <div className="dw-zendesk-auth-scene" data-figma-node="292:27645">
      <div className="dw-zendesk-auth-scene__backdrop" aria-hidden>
        <OnboardingLayout maxWidth={620} showLogo={false} centerOnPage>
          <ZendeskConnectMain />
        </OnboardingLayout>
      </div>

      <div className="dw-zendesk-auth-scene__veil" aria-hidden />

      <div
        className="dw-zendesk-auth-scene__modal-layer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="zendesk-auth-modal-title"
      >
        <ZendeskAuthBrowserModal email={email} loginUrl={loginUrl} onSignIn={continueDemo} />
      </div>
    </div>
  );
}
