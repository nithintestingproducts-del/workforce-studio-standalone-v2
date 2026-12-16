import { OnboardingLayout } from '../OnboardingLayout';
import { ZendeskConnectMain } from './ZendeskConnectMain';

export default function ZendeskConnectStep() {
  return (
    <OnboardingLayout maxWidth={620} showLogo={false} centerOnPage>
      <ZendeskConnectMain />
    </OnboardingLayout>
  );
}
