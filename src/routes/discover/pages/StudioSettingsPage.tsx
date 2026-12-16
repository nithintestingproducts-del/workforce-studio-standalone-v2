import { Page, PageHeader } from '../../../components/ui/PageHeader';
import { ActivityLogButton, AiPreferences } from '../settings/AiPreferences';
import '../settings/settings.css';

/**
 * Settings for the whole Studio, laid out like a worker's Settings page. It holds AI preferences: Workforce Studio on or off for the account,
 * AI training and synthetic data. They apply right away (turning one off asks first), so there is no Save bar here.
 */
export default function StudioSettingsPage() {
  return (
    <Page header={<PageHeader title="Settings" lede="Choices that apply across the Studio." actions={<ActivityLogButton />} />}>
      <div className="st">
        <div className="st-tabpanel">
          <AiPreferences />
        </div>
      </div>
    </Page>
  );
}
