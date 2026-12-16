import { AppMark } from '../../../jobs/AppMark';
import sourceKb from '../../../../../assets/kc/source-kb.svg';
import type { RecSource } from './kcRecs';
import '../../../jobs/jobs.css';

const NAME: Record<RecSource, string> = { Freshservice: 'Freshservice knowledge base', Confluence: 'Confluence', 'Google Drive': 'Google Drive', SharePoint: 'Microsoft SharePoint' };

/** Where an article lives, as the icon alone: no name beside it, no frame around it. The name is in the tooltip and for screen readers. */
export function SourceIcon({ source, className = '' }: { source: RecSource; className?: string }) {
  return source === 'Freshservice'
    ? <img className={`kr-src ${className}`} src={sourceKb} alt={NAME[source]} title={NAME[source]} width={20} height={20} />
    : <span className={`kr-src is-app ${className}`} title={NAME[source]}><AppMark app={source} /></span>;
}
