import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Tag, TextButton } from '@freshworks/dew-components';
import { PageHeader } from '../../components/ui';
import { ShareBar } from '../ui/BarChart';
import { ZENDESK_HOST } from './ConnectHelpdesk';
import '../analytics/analytics.css';
import '../decoded.css';

/* Screen 2 of the story, "Your helpdesk, decoded". Example data, consistent with screen 1:
   12,847 tickets and 214 Help Center articles read from the last 90 days, 3 knowledge gaps. */
const TICKETS = 12847;
const ARTICLES = 214;
const TYPES = [
  { name: 'Password and sign-in', count: 3214, share: 71 },
  { name: 'VPN and network', count: 2180, share: 46 },
  { name: 'Software access', count: 1896, share: 58 },
  { name: 'Hardware requests', count: 1542, share: 22 },
  { name: 'Email and calendar', count: 1203, share: 49 },
  { name: 'Onboarding', count: 987, share: 35 },
];
const RESOLVE = 4882; // 38%
const APPROVE = 2698; // 21%
const pct = (n: number) => Math.round((n / TICKETS) * 100);
const fmt = (n: number) => n.toLocaleString('en-US');

type Gap = { title: string; tickets: number; draft: string };
const GAPS: Gap[] = [
  { title: 'VPN setup on macOS', tickets: 412, draft: 'Set up the VPN on macOS' },
  { title: 'MFA reset after a new phone', tickets: 287, draft: 'Reset MFA on a new phone' },
  { title: 'Shared drive access', tickets: 196, draft: 'Request access to a shared drive' },
];

const Arrow = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;
const Spark = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5l1.6 4.3 4.4 1.6-4.4 1.6L8 13.3 6.4 9 2 7.4 6.4 5.8z" /></svg>;

export default function Decoded() {
  const [reviewed, setReviewed] = useState<string[]>([]);
  return (
    <div className="an-page s2">
      <PageHeader
        title="Your helpdesk, decoded"
        meta={<div className="an-meta"><span><b>{ZENDESK_HOST}</b></span><i /><span>Last 90 days</span><i /><span><b>{fmt(TICKETS)}</b> tickets</span><i /><span><b>{ARTICLES}</b> Help Center articles</span></div>}
      />

      <section className="an-card s2-hero" aria-labelledby="s2-hero-h">
        <p className="s2-kicker"><Spark />What Digits can take on</p>
        <h2 id="s2-hero-h" className="s2-hero-h">Digits could resolve <b>{fmt(RESOLVE)}</b> of your {fmt(TICKETS)} tickets on their own, and handle <b>{fmt(APPROVE)}</b> more with your approval.</h2>
        <div className="s2-split" role="img" aria-label={pct(RESOLVE) + '% resolved on their own, ' + pct(APPROVE) + '% with approval'}>
          <span className="is-auto" style={{ width: pct(RESOLVE) + '%' }} />
          <span className="is-ask" style={{ width: pct(APPROVE) + '%' }} />
        </div>
        <ul className="s2-legend">
          <li><i className="is-auto" />Resolved on their own <b>{pct(RESOLVE)}%</b></li>
          <li><i className="is-ask" />Handled, sent for approval <b>{pct(APPROVE)}%</b></li>
          <li><i className="is-rest" />Stay with your team <b>{100 - pct(RESOLVE) - pct(APPROVE)}%</b></li>
        </ul>
      </section>

      <div className="s2-cols">
      <section className="an-card" aria-labelledby="s2-types-h">
        <div className="an-card-head"><h2 id="s2-types-h">Top ticket types</h2><p>Last 90 days</p></div>
        <table className="an-table s2-types">
          <thead><tr><th>Ticket type</th><th className="is-num">Tickets</th><th>Digits could resolve</th></tr></thead>
          <tbody>
            {TYPES.map((t) => (
              <tr key={t.name}><td>{t.name}</td><td className="is-num">{fmt(t.count)}</td><td><ShareBar pct={t.share} /></td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="an-card" aria-labelledby="s2-gaps-h">
        <div className="an-card-head"><h2 id="s2-gaps-h">Knowledge gaps</h2><p>{GAPS.length} topics with tickets but no article</p></div>
        <ul className="s2-gaps">
          {GAPS.map((g) => {
            const done = reviewed.includes(g.title);
            return (
              <li key={g.title} className="s2-gap">
                <div className="s2-gap-copy">
                  <p className="s2-gap-t"><b>{g.title}</b></p>
                  <p className="s2-gap-n">{fmt(g.tickets)} tickets, no article</p>
                  <p className="s2-gap-d">{done ? 'Draft approved. Knowledge Curator publishes it when you hire it.' : 'I drafted "' + g.draft + '". Review?'}</p>
                </div>
                {done ? <Tag variant="green">Approved</Tag> : <TextButton variant="secondary" size="mini" type="button" onClick={() => setReviewed((r) => [...r, g.title])}>Review draft</TextButton>}
              </li>
            );
          })}
        </ul>
      </section>

      </div>

      <div className="s2-foot">
        {/* Screen 3, the recommended workforce, is a stub until it is designed. */}
        <Link to="/standalone/story/workforce" className="sa-cta s2-next">Build my workforce <Arrow /></Link>
      </div>
    </div>
  );
}
