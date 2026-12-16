import type { ReactNode } from 'react';
import { useImproveLayout } from '../../../../routes/discover/improve/improveLayout';
import { ImproveV1 } from './ImproveV1';
import { ImproveV2 } from './ImproveV2';

/** Improve: V1 is the designer's page as built; V2, chosen on the demo card, is the compact list with To do and dismiss on every row. */
export default function ImprovePage({ banner }: { banner?: ReactNode }) {
  const [layout] = useImproveLayout();
  return layout === 'v2' ? <ImproveV2 banner={banner} /> : <ImproveV1 banner={banner} />;
}
