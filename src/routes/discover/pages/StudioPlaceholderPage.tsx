import { PageHeader } from '../../../components/ui/PageHeader';
import PhasePlaceholder from './PhasePlaceholder';

/** A Studio-level page the rollout has not built yet (Tools, Deploy, Settings). */
export default function StudioPlaceholderPage({ title, page }: { title: string; page: string }) {
  return (
    <div className="ui-page">
      <PageHeader title={title} />
      <PhasePlaceholder title={title} page={page} />
    </div>
  );
}
