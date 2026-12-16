import { TextButton } from '@freshworks/dew-components'
import { Link, useNavigate } from 'react-router-dom';
import WorkerAvatar from '../../../../../components/WorkerAvatar';
import { fte } from './data';
import { FixIcon } from './FixIcon';
import { FIX_LABEL, SOON_DAYS, archivesIn, confidenceLabel, dateLabel, opportunity, shadowRun, type Acted, type Meta } from './prd';

/** The Digit Worker that supplied each insight, where it is not the Automation Architect that logged it. Other fixes go to Software Handler. */
/** The Digit Worker an insight is shown under, by the short ids other pages already use. */
export type Supplier = 'conc' | 'tr' | 'software' | 'hardware' | 'kc';
const SUPPLIED_BY: Record<string, Supplier> = { ssp: 'software', figma: 'software', mfa: 'tr', leave: 'conc', kb: 'kc', fac: 'kc', prn: 'kc' };
export const suppliedBy = (id: string): Supplier => SUPPLIED_BY[id] ?? 'software';

/** The same icon and name as the Digits group in the left nav. */
const DW: Record<Supplier, { icon: string; name: string }> = {
  conc: { icon: 'concierge', name: 'Employee Concierge' },
  tr: { icon: 'resolver', name: 'Ticket Resolver' },
  software: { icon: 'software', name: 'Software Handler' },
  hardware: { icon: 'hardware', name: 'Hardware Handler' },
  kc: { icon: 'curator', name: 'Knowledge Curator' },
};

/**
 * One insight as a quiet card: a soft tile with the fix-type icon, a single meta line with the fix type and confidence, the fix
 * and its reason, and on the right the FTE it saves and the tickets it covers. A card in shadow
 * mode says how often it matched the agents, and its button is Review: publishing puts it
 * live at once, so it only happens on the detail page.
 */
/** `compact` is the short row a worker's Overview shows: the icon, the fix, and what it saves. The rest stays on the Improve page. */
export function InsightRow({ meta, acted, onRestore, compact = false }: { meta: Meta; acted: Acted; onRestore: () => void; compact?: boolean }) {
  const navigate = useNavigate();
  const { insight } = meta;
  const dw = suppliedBy(insight.id);
  const status = acted.status;
  const left = archivesIn(meta);
  const gain = opportunity(insight);
  const href = `/discover/improve/${insight.id}`;
  const run = status === 'shadow' ? shadowRun(insight, acted.shadowAt ?? acted.at ?? Date.now()) : null;

  return (
    <li className={`dsc-im4-card is-${status}${compact ? ' is-compact' : ''}`}>
      <div className="dsc-im4-main">
        <span className="dsc-im4-tile" title={FIX_LABEL[meta.fixType]}>
          <FixIcon type={meta.fixType} />
        </span>
        <div className="dsc-im4-copy">
          {compact ? null : <p className="dsc-im4-meta">
            <span className="dsc-im4-dw"><WorkerAvatar worker={DW[dw].icon} size="xs" motion="none" /><b>{DW[dw].name}</b></span>
            <span>{FIX_LABEL[meta.fixType]}</span>
            <Confidence score={meta.factors.confidence} />
            {status === 'new' && left <= SOON_DAYS ? (
              <span className="is-soon">
                Archives in {left} {left === 1 ? 'day' : 'days'}
              </span>
            ) : null}
          </p>}
          <h3>
            <Link to={href} className="dsc-prd-title">
              {insight.fix}
            </Link>
          </h3>
          {compact ? null : <p className="dsc-im4-why">{insight.line}</p>}
          {compact ? null : run ? (
            <p className="dsc-im4-who">
              In shadow mode for {run.days} {run.days === 1 ? 'day' : 'days'} · matched your agents on {Math.round(run.share * 100)}% of {run.seen} requests
            </p>
          ) : null}
          {compact ? null : status === 'approved' || status === 'dismissed' ? (
            <p className="dsc-im4-who">
              {status === 'approved' ? 'Published' : 'Dismissed'} by {acted.by}
              {acted.at ? `, ${dateLabel(acted.at)}` : ''}
              {acted.reason ? ` · “${acted.reason}”` : ''}
            </p>
          ) : null}
          {compact || status !== 'archived' ? null : <p className="dsc-im4-who">Auto-archived, no action taken for 30 days.</p>}
        </div>

        <div className="dsc-im4-value">
          <p className="dsc-im4-fte num">
            {fte(gain.fte)}
            <small>FTE saved</small>
          </p>
          <p className="dsc-im4-sub num">{compact ? `${gain.agentHours.toLocaleString('en-US')} hrs a month` : `${gain.tickets.toLocaleString()} tickets a month`}</p>
        </div>

        {compact ? null : <div className="dsc-im4-act">
          <TextButton variant="primary" size="default" type="button" onClick={() => navigate(href)}>
            {run ? 'Review' : 'Open'}
          </TextButton>
          {status === 'dismissed' ? (
            <TextButton variant="secondary" type="button" onClick={onRestore}>
              Restore
            </TextButton>
          ) : null}
        </div>}
      </div>
    </li>
  );
}

const STEPS = ['Low', 'Medium', 'High', 'Very high'];

/** Confidence as a four-step signal meter and its word: Low fills one bar, Very high all four. */
function Confidence({ score }: { score: number }) {
  const label = confidenceLabel(score);
  const filled = STEPS.indexOf(label) + 1;
  return (
    <span className={`dsc-im4-conf is-${filled}`} title={`Confidence ${score} out of 10`}>
      <span className="dsc-im4-signal" aria-hidden="true">
        {STEPS.map((step, at) => (
          <i key={step} className={at < filled ? 'is-on' : undefined} />
        ))}
      </span>
      {label} confidence
    </span>
  );
}
