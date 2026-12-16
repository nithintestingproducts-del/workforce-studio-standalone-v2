import { RadioGroup, Select, TextButton } from '@freshworks/dew-components';
import { useNavigate } from 'react-router-dom';
import { getNextStepId, stepPath } from '../onboardingNavigation';
import { OnboardingLayout } from '../OnboardingLayout';
import { brandNameFromWorkEmail } from '../brandNameFromWorkEmail';
import { useOnboardingForm, type ExperienceOption } from '../OnboardingFormContext';

const INDUSTRY_OPTIONS = ['Travel', 'Retail ecommerce', 'Technology', 'Healthcare', 'Other'].map((v) => ({
  value: v,
  label: v,
}));

const TEAM_SIZE_OPTIONS = ['1-10', '11-50', '51-100', '101-250', '250+'].map((v) => ({
  value: v,
  label: v,
}));

const HELPDESK_OPTIONS = ['Zendesk', 'Intercom', 'Salesforce', 'None', 'Other'].map((v) => ({
  value: v,
  label: v,
}));

const labelStyle = {
  margin: 0,
  fontSize: '16px',
  lineHeight: '24px',
  fontWeight: 'var(--font-weight-semi-bold)' as const,
  color: 'var(--color-text-primary)',
};

const fieldGap = { display: 'flex', flexDirection: 'column' as const, gap: 'var(--spacing-100)' };

export default function QuestionnaireStep() {
  const navigate = useNavigate();
  const { form, patch } = useOnboardingForm();
  const setupBrandName =
    brandNameFromWorkEmail(form.workEmail) || form.companyDisplayName.trim() || 'your company';

  return (
    <OnboardingLayout maxWidth={510}>
      <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-150)' }}>
        <p style={{ ...labelStyle, fontSize: '16px' }}>Welcome, {form.firstName}!</p>
        <h1
          style={{
            margin: 0,
            fontSize: '32px',
            lineHeight: '40px',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--color-text-primary)',
          }}
        >
          Let&apos;s set up Freshdesk for{' '}
          <span className="dw-gradient-brand-text">{setupBrandName}.</span>
        </h1>
      </header>

      <p className="dw-prefill-callout">
        ✦ Pre-filled with public info about modemax.inc. Take a look and review your information
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-300)' }}>
        <div style={fieldGap}>
          <p style={labelStyle}>Your industry</p>
          <Select
            aria-label="Your industry"
            options={INDUSTRY_OPTIONS}
            value={INDUSTRY_OPTIONS.find((o) => o.value === form.industry) ?? null}
            onValueChange={(next) => next && patch({ industry: String(next.value) })}
          />
        </div>

        <div style={fieldGap}>
          <p style={labelStyle}>Your support team size</p>
          <Select
            aria-label="Your support team size"
            options={TEAM_SIZE_OPTIONS}
            value={TEAM_SIZE_OPTIONS.find((o) => o.value === form.teamSize) ?? null}
            onValueChange={(next) => next && patch({ teamSize: String(next.value) })}
          />
        </div>

        <RadioGroup
          name="experience"
          label="Your experience with customer service software"
          value={form.experience}
          onChange={(_e, value) => patch({ experience: value as ExperienceOption })}
          options={[
            { value: 'used-before', label: "I've used it in the past" },
            { value: 'first-time', label: "I'm trying it out for the first time" },
          ]}
        />

        <div style={fieldGap}>
          <p style={labelStyle}>Your current helpdesk</p>
          <Select
            aria-label="Your current helpdesk"
            options={HELPDESK_OPTIONS}
            value={HELPDESK_OPTIONS.find((o) => o.value === form.currentHelpdesk) ?? null}
            onValueChange={(next) => next && patch({ currentHelpdesk: String(next.value) })}
          />
        </div>
      </div>

      <TextButton
        type="button"
        variant="primary"
        className="onboarding-primary-cta"
        style={{ width: '100%', justifyContent: 'center', minHeight: 52 }}
        onClick={() => {
          const next = getNextStepId('questionnaire', form);
          if (next === 'workspace') patch({ workspacePhase: 'crewAtWork' });
          navigate(stepPath(next));
        }}
      >
        Next
      </TextButton>
    </OnboardingLayout>
  );
}
