import { EmptyState } from '../../../components/ui/StateViews';

/** Which rollout phase builds each page. Only the pages the SPEC describes have one. */
const BUILT_IN: Record<string, string> = { overview: 'phase 3', jobs: 'phase 4', tools: 'phase 5', knowledge: 'phase 6', deploy: 'phase 3' };

/** Stands in for a page the rollout has not built yet, so the new navigation can be reviewed end to end. */
export default function PhasePlaceholder({ title, page }: { title: string; page: string }) {
  const phase = BUILT_IN[page];
  return (
    <EmptyState
      title={`${title} is not built yet`}
      body={phase ? `This page is built in rollout ${phase}.` : 'The spec does not describe this page yet. It stays as a placeholder.'}
    />
  );
}
