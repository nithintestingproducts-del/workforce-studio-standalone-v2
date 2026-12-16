import { Banner } from '@freshworks/dew-components';
import { PageHeader } from './PageHeader';

/** What every post-live data page says for now: this SKU does not include it, and the conversation is still going. */
export const SKU_BANNER_TEXT = 'Removed for this SKU: discussions in progress.';

/** The one banner that stands in for post-live data. Nothing else is shown with it. */
export function SkuBanner() {
  return <Banner message={{ variant: 'info', content: SKU_BANNER_TEXT }} />;
}

/** A whole page of post-live data, replaced by its title and the banner. */
export function RemovedPage({ title }: { title: string }) {
  return (
    <div className="ui-sku-page">
      <PageHeader title={title} />
      <SkuBanner />
    </div>
  );
}
