import { Badge } from '../../../../components/ui/Badge';
import type { WorkflowInsight } from './data';
import { useImproveVersion } from './version';
import type { executions, Record_, Stage } from './store';

/** One insight with everything a view needs to draw it. */
export type Item = {
  insight: WorkflowInsight;
  record: Record_;
  stage: Stage;
  unread: boolean;
  run: ReturnType<typeof executions>;
};

const STAGE_BADGE: Record<Stage, { tone: 'neutral' | 'success' | 'warning' | 'info' | 'highlight'; label: string }> = {
  open: { tone: 'info', label: 'Open' },
  drafting: { tone: 'highlight', label: 'Drafting' },
  drafted: { tone: 'warning', label: 'Draft ready' },
  published: { tone: 'success', label: 'Published' },
  dismissed: { tone: 'neutral', label: 'Dismissed' },
};

export function Pill({ stage, unread = false }: { stage: Stage; unread?: boolean }) {
  const [version] = useImproveVersion();
  if (version === 'v1' && stage === 'published')
    return (
      <Badge tone="success" dot>
        Connected
      </Badge>
    );
  if (stage === 'open' && unread)
    return (
      <Badge tone="info" dot>
        New
      </Badge>
    );
  return (
    <Badge tone={STAGE_BADGE[stage].tone} dot>
      {STAGE_BADGE[stage].label}
    </Badge>
  );
}

export function Check() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}
