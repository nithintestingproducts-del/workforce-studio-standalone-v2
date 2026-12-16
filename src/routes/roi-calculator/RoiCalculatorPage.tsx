import { useNavigate } from 'react-router-dom';
import { RoiCalculator } from '../../components/roi-calculator';
import { OnboardingHeader } from '../onboarding/shell/pieces';
import './roi-calculator-page.css';

/** Public page (no login, outside the Discover shell). Estimate mode only. */
export function RoiCalculatorPage() {
  const navigate = useNavigate();
  return (
    <main className="onb-shell rc-page">
      <div className="onb-shell-scroll">
        <div className="onb-shell-column">
          <OnboardingHeader
            eyebrow="ROI calculator"
            title="See what a digital crew could give back"
            description="Type in your numbers, or let Studio use last month’s real requests. Change anything and every result updates."
          />
          <div className="rc-page-body">
            <RoiCalculator mode="estimate" layout="page" onUseOwnData={() => navigate('/studio')} />
          </div>
        </div>
      </div>
    </main>
  );
}

export default RoiCalculatorPage;
