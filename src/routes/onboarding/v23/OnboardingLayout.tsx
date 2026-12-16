import type { ReactNode } from 'react';
import freshdeskLogo from '@/assets/v23/onboarding/freshdesk-logo.svg';

type OnboardingLayoutProps = {
  children: ReactNode;
  /** Max content width — 510 questionnaire, 620 Zendesk step */
  maxWidth?: number;
  showLogo?: boolean;
  /** Vertically center the content column in the viewport */
  centerOnPage?: boolean;
};

export function OnboardingLayout({
  children,
  maxWidth = 510,
  showLogo = true,
  centerOnPage = false,
}: OnboardingLayoutProps) {
  return (
    <div
      style={{
        minHeight: '100%',
        width: '100%',
        background: 'var(--color-fill-surface)',
        fontFamily: 'var(--base-font-family)',
        color: 'var(--color-text-primary)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: centerOnPage ? 'center' : 'flex-start',
        padding: 'var(--spacing-500) var(--spacing-300)',
        boxSizing: 'border-box',
      }}
    >
      <div
        className="onboarding-step"
        style={{
          width: '100%',
          maxWidth,
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-500)',
        }}
      >
        {showLogo && (
          <img src={freshdeskLogo} alt="Freshdesk" width={177} height={31} style={{ display: 'block' }} />
        )}
        {children}
      </div>
    </div>
  );
}
