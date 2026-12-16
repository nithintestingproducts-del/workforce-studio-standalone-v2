import type { ReactNode } from 'react';
import { Badge } from '../../../../../components/ui/Badge';

/** The heading block the Jobs, Logs and Simulations tabs share: h2, lead, and the labels beside it. */
export function KcOpsHead({ title, lead, example, period }: { title: string; lead: ReactNode; example: string; period?: string }) {
  return (
    <header className="kco-head">
      <div className="kco-title">
        <h2>{title}</h2>
        <span className="kco-meta">
          {period ? <Badge tone="neutral" variant="outline">{period}</Badge> : null}
          <Badge tone="highlight">{example}</Badge>
        </span>
      </div>
      <p className="kco-lead">{lead}</p>
    </header>
  );
}
