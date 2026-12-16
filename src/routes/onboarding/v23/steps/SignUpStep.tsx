import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { getNextStepId, stepPath } from '../onboardingNavigation';
import { useOnboardingForm } from '../OnboardingFormContext';
import productUiScreenshot from '@/assets/v23/signup-208-26071/product-ui-screenshot.png';
import logoFreshworks from '@/assets/v23/signup-208-26071/logo-freshworks.png';
import iconBulletCheck from '@/assets/v23/signup-208-26071/icon-bullet-check.svg';
import iconArrow from '@/assets/v23/signup-208-26071/icon-arrow.svg';
import iconCheckboxCheck from '@/assets/v23/signup-208-26071/icon-checkbox-check.svg';
import logoMultichoice from '@/assets/v23/signup-208-26071/logo-multichoice.png';
import logoTravix from '@/assets/v23/signup-208-26071/logo-travix.png';
import logoBelUsa from '@/assets/v23/signup-208-26071/logo-bel-usa.png';
import logoPhonePe from '@/assets/v23/signup-208-26071/logo-phonepe.png';
import logoBlueNile from '@/assets/v23/signup-208-26071/logo-blue-nile.png';
import '@/styles/v23/signup-208-26071.css';

const trialBullets = [
  'Try the omnichannel solution when you sign up',
  'Access trial of email-only support from the same account',
  'Bring all channels, interactions, context together',
  'Use AI that resolves up to 80% queries, alerts on issues, and improves productivity by 60%',
];

const DATA_CENTER_OPTIONS = ['United States', 'European Union', 'India', 'Australia'] as const;

const FOOTER_LINKS = [
  { label: 'Legal', href: 'https://www.freshworks.com/legal/' },
  { label: 'Privacy Notice', href: 'https://www.freshworks.com/privacy/' },
  { label: 'Site Terms', href: 'https://www.freshworks.com/site-terms/' },
  { label: 'Cookie Policy', href: 'https://www.freshworks.com/list-of-cookies/' },
  { label: 'Do Not Share My Personal Information', href: 'https://www.freshworks.com/privacy/ccpa-requests/' },
  { label: 'Security', href: 'https://www.freshworks.com/security/' },
  { label: 'Accessibility', href: 'https://www.freshworks.com/accessibility/' },
  { label: 'Unsubscribe', href: 'https://www.freshworks.com/privacy/gdpr/unsubscribe/' },
  { label: 'Sitemap', href: 'https://www.freshworks.com/sitemap/' },
] as const;

const TRUST_LOGOS = [
  { src: logoMultichoice, alt: 'Multichoice' },
  { src: logoTravix, alt: 'Travix' },
  { src: logoBelUsa, alt: 'BEL USA' },
  { src: logoPhonePe, alt: 'PhonePe' },
  { src: logoBlueNile, alt: 'Blue Nile' },
] as const;

function SignupCheckbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="fw-signup-checkbox-row">
      <input
        type="checkbox"
        className="fw-signup-checkbox-input"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="fw-signup-checkbox-box" aria-hidden={checked}>
        {checked && <img src={iconCheckboxCheck} alt="" width={16} height={16} />}
      </span>
      <span className="fw-signup-checkbox-copy">{children}</span>
    </label>
  );
}

export default function SignUpStep() {
  const navigate = useNavigate();
  const { form, patch } = useOnboardingForm();

  const canSubmit = form.termsAccepted && form.workEmail.trim().length > 0;

  return (
    <div className="fw-signup" data-figma-node="208:26071">
      <div className="fw-signup-announcement">
        <a
          className="fw-signup-announcement-link"
          href="https://www.freshworks.com/resources/customer-service-benchmark-report-2026/"
          target="_blank"
          rel="noreferrer"
        >
          <span>The Customer Service Benchmark Report 2026 is now live.</span>
          <strong>Download the report here</strong>
          <img src={iconArrow} alt="" width={16} height={16} />
        </a>
      </div>

      <header className="fw-signup-site-header">
        <a href="https://www.freshworks.com/" target="_blank" rel="noreferrer">
          <img src={logoFreshworks} alt="Freshworks" className="fw-signup-freshworks-logo" width={170} height={28} />
        </a>
      </header>

      <main className="fw-signup-main">
        <div className="fw-signup-columns">
          <div className="fw-signup-marketing">
            <h2 className="fw-signup-trial-headline">Sign up for a 14-day all-access free trial</h2>
            <ul className="fw-signup-trial-list">
              {trialBullets.map((text) => (
                <li key={text}>
                  <img src={iconBulletCheck} alt="" width={16} height={16} />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
            <div className="fw-signup-product-shot">
              <img src={productUiScreenshot} alt="" width={600} height={360} />
            </div>
          </div>

          <div className="fw-signup-form-panel">
            <h1 className="fw-signup-form-title">
              <span className="fw-signup-form-title-light">Try </span>
              <span className="fw-signup-form-title-bold">the Freshdesk solution</span>
            </h1>
            <p className="fw-signup-form-subtitle">No credit card required. No strings attached.</p>

            <div className="fw-signup-fields">
              <label className="fw-signup-field">
                <span className="fw-signup-field-label">
                  Work email <span className="fw-signup-required">*</span>
                </span>
                <input
                  type="email"
                  className="fw-signup-input"
                  value={form.workEmail}
                  onChange={(e) => patch({ workEmail: e.target.value })}
                  autoComplete="email"
                />
              </label>

              <label className="fw-signup-field">
                <span className="fw-signup-field-label">Phone</span>
                <input
                  type="tel"
                  className="fw-signup-input fw-signup-input--placeholder"
                  value={form.phone}
                  placeholder="Enter your phone number"
                  onChange={(e) => patch({ phone: e.target.value })}
                  autoComplete="tel"
                />
              </label>

              <SignupCheckbox checked={form.termsAccepted} onChange={(checked) => patch({ termsAccepted: checked })}>
                By checking this box you agree to Freshworks{' '}
                <a href="https://www.freshworks.com/terms/" target="_blank" rel="noreferrer">
                  Terms &amp; Conditions
                </a>{' '}
                and{' '}
                <a href="https://www.freshworks.com/privacy/" target="_blank" rel="noreferrer">
                  Privacy Policy
                </a>{' '}
                which govern the terms of this Free Trial.
              </SignupCheckbox>

              <SignupCheckbox
                checked={form.marketingAccepted}
                onChange={(checked) => patch({ marketingAccepted: checked })}
              >
                By checking this box, you agree to receive personalized marketing communications from Freshworks. You
                can opt out at any time by clicking the unsubscribe link in our communications.
              </SignupCheckbox>
            </div>

            <button
              type="button"
              className="fw-signup-cta"
              disabled={!canSubmit}
              onClick={() => navigate(stepPath(getNextStepId('sign-up', form)))}
            >
              Try it free
            </button>

            <div className="fw-signup-datacenter">
              <span>Data center location:</span>
              <select
                aria-label="Data center location"
                value={form.dataCenter}
                onChange={(e) => patch({ dataCenter: e.target.value })}
              >
                {DATA_CENTER_OPTIONS.map((dc) => (
                  <option key={dc} value={dc}>
                    {dc}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <section className="fw-signup-trust" aria-label="Trusted by">
          <p className="fw-signup-trust-title">Trusted by 50,000+ Businesses Worldwide</p>
          <div className="fw-signup-trust-logos">
            {[...TRUST_LOGOS, ...TRUST_LOGOS].map((logo, i) => (
              <img key={`${logo.alt}-${i}`} src={logo.src} alt={logo.alt} height={46} />
            ))}
          </div>
        </section>
      </main>

      <footer className="fw-signup-footer">
        <ul className="fw-signup-footer-links">
          {FOOTER_LINKS.map((link) => (
            <li key={link.label}>
              <a href={link.href} target="_blank" rel="noreferrer">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="fw-signup-copyright">© 2026 Freshworks Inc. All Rights Reserved</p>
      </footer>
    </div>
  );
}
