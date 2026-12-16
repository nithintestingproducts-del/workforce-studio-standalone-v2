import { Icon, TextButton } from '@freshworks/dew-components';
import { useNavigate } from 'react-router-dom';
import { stepPath } from '../onboardingNavigation';
import { useOnboardingForm } from '../OnboardingFormContext';
import { normalizeZendeskSubdomain } from '../normalizeZendeskSubdomain';
import { goToStudioWelcome } from '../studioHandoff';

export function ZendeskConnectMain() {
  const navigate = useNavigate();
  const { form, patch } = useOnboardingForm();

  const openZendeskAuth = () => {
    const subdomain = normalizeZendeskSubdomain(form.zendeskSubdomain);
    if (!subdomain) return;
    patch({
      zendeskSubdomain: subdomain,
      zendeskSkipped: false,
      zendeskAuthStarted: true,
    });
    navigate(stepPath('zendesk-auth'));
  };

  return (
    <div className="dw-zendesk-connect-main" data-figma-node="379:52833">
      <h1 className="dw-zendesk-connect-hero__title dw-zendesk-connect-hero__title--standalone">
        Move from <span style={{ color: '#9b43e0' }}>Zendesk</span> to Freshworks Studio in minutes
      </h1>

      <div className="dw-zendesk-connect-card dw-zendesk-connect-card--v2">
        <div className="dw-zendesk-connect-lower dw-zendesk-connect-lower--v2">
          <div className="dw-zendesk-subdomain dw-zendesk-subdomain--inline" data-figma-node="379:52847">
            <div className="dw-zendesk-subdomain__control" data-figma-node="379:52848">
              <input
                id="zendesk-subdomain-input"
                className="dw-zendesk-subdomain__input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                aria-label="Your Zendesk subdomain"
                value={form.zendeskSubdomain}
                onChange={(event) => patch({ zendeskSubdomain: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') openZendeskAuth();
                }}
              />
              <span className="dw-zendesk-subdomain__suffix" aria-hidden>
                .zendesk.com
              </span>
            </div>
          </div>

          <TextButton
            type="button"
            variant="primary"
            suffixIcon="ArrowRight"
            className="onboarding-primary-cta dw-zendesk-connect-card__cta"
            onClick={openZendeskAuth}
          >
            Sign in to Zendesk
          </TextButton>

          <p className="dw-zendesk-connect-card__helper">
            <Icon name="Lock" className="dw-zendesk-connect-card__helper-icon" aria-hidden />
            About 5 minutes. Read-only, nothing in Zendesk is changed.
          </p>
        </div>
      </div>

      <TextButton
        type="button"
        variant="link"
        className="dw-zendesk-connect-manual"
        onClick={() => {
          patch({ zendeskSkipped: true });
          goToStudioWelcome(navigate);
        }}
      >
        I&apos;ll do it manually
      </TextButton>
    </div>
  );
}
