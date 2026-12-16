import { useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { WORKER_SLUG } from '../../../lib/studio';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Tabs } from '../../../components/ui/Tabs';
import { FIXES, OWNERS, STATUSES, fte, fteRange, type Fix, type FixOwner, type FixStatus } from './data';
import './improve-live.css';

const KIND_ICON: Record<Fix['kind'], string> = {
  Workflow: 'M4 6h6M4 12h10M4 18h6M14 4l6 4-6 4V4ZM14 14l6 4-6 4v-8Z',
  Article: 'M6 3h9l4 4v14H6V3ZM14 3v5h5M9 12h7M9 16h7',
  Skill: 'M12 3l2.4 5.2 5.6.7-4.1 3.9 1 5.6L12 15.6 7.1 18.4l1-5.6L4 8.9l5.6-.7L12 3Z',
  Connection: 'M9 15l6-6M8 11l-2 2a3.5 3.5 0 0 0 5 5l2-2M16 13l2-2a3.5 3.5 0 0 0-5-5l-2 2',
};

function Bars({ level }: { level: Fix['confidence'] }) {
  const on = level === 'Very high confidence' ? 4 : 3;
  return (
    <span className="iml-bars" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => <i key={i} className={i < on ? 'is-on' : undefined} style={{ height: 4 + i * 3 }} />)}
    </span>
  );
}

function Card({ fix, open, onToggle, onMove }: { fix: Fix; open: boolean; onToggle: () => void; onMove: (status: FixStatus) => void }) {
  const owner = OWNERS.find((o) => o.id === fix.owner)!;
  return (
    <li className={`iml-card${open ? ' is-open' : ''}`}>
      <div className="iml-row">
        <span className="iml-digit"><WorkerAvatar worker={WORKER_SLUG[fix.owner]} size="md" motion="none" /></span>
        <div className="iml-copy">
          <p className="iml-meta"><span className="iml-kind"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={KIND_ICON[fix.kind]} /></svg>{fix.kind}</span><Bars level={fix.confidence} />{fix.confidence}{fix.note ? <em>{fix.note}</em> : null}</p>
          <p className="iml-by"><b>{owner.name}</b> found this</p>
          <h3>{fix.title}</h3>
          <p className="iml-why">{fix.why}</p>
        </div>
        <div className="iml-save"><strong>{fte(fix)}</strong><small>FTE saved</small><span>{fix.tickets.toLocaleString('en-US')} tickets a month</span></div>
        <TextButton variant="primary" size="mini" type="button" aria-expanded={open} onClick={onToggle}>{open ? 'Close' : 'Open'}</TextButton>
      </div>
      {open ? (
        <div className="iml-detail">
          <p><b>What changes.</b> {fix.change}</p>
          <div className="iml-acts">
            {fix.status === 'new' ? (
              <>
                <TextButton variant="primary" size="mini" type="button" onClick={() => onMove('shadow')}>Run in shadow mode</TextButton>
                <TextButton variant="secondary" size="mini" type="button" onClick={() => onMove('dismissed')}>Dismiss</TextButton>
              </>
            ) : fix.status === 'shadow' ? (
              <>
                <TextButton variant="primary" size="mini" type="button" onClick={() => onMove('live')}>Publish</TextButton>
                <TextButton variant="secondary" size="mini" type="button" onClick={() => onMove('new')}>Stop shadow mode</TextButton>
              </>
            ) : fix.status === 'live' ? (
              <TextButton variant="secondary" size="mini" type="button" onClick={() => onMove('archived')}>Archive</TextButton>
            ) : (
              <TextButton variant="secondary" size="mini" type="button" onClick={() => onMove('new')}>Bring back</TextButton>
            )}
          </div>
        </div>
      ) : null}
    </li>
  );
}

export default function ImproveLive() {
  const [fixes, setFixes] = useState(FIXES);
  const [owner, setOwner] = useState<'all' | FixOwner>('all');
  const [status, setStatus] = useState<FixStatus>('new');
  const [openId, setOpenId] = useState<string | null>(null);

  const mine = fixes.filter((f) => owner === 'all' || f.owner === owner);
  const count = (s: FixStatus) => mine.filter((f) => f.status === s).length;
  const shown = mine.filter((f) => f.status === status);
  const liveSaved = fteRange(fixes.filter((f) => f.status === 'live'));
  const possible = fteRange(fixes.filter((f) => f.status === 'new' || f.status === 'shadow'));
  const nNew = fixes.filter((f) => f.status === 'new').length;
  const nShadow = fixes.filter((f) => f.status === 'shadow').length;
  const nLive = fixes.filter((f) => f.status === 'live').length;
  const nOff = fixes.filter((f) => f.status === 'dismissed' || f.status === 'archived').length;
  const move = (id: string, next: FixStatus) => { setFixes((list) => list.map((f) => (f.id === id ? { ...f, status: next } : f))); setOpenId(null); };

  return (
    <div className="iml ui-page">
      <PageHeader title="Improve" lede="Your Digit Workers found these fixes in your tickets." />
      <Tabs
        label="Show fixes found by"
        value={owner}
        onChange={(id) => setOwner(id as 'all' | FixOwner)}
        items={[
          { id: 'all', label: 'All', badge: { label: String(fixes.length) } },
          ...OWNERS.map((o) => ({ id: o.id, label: o.name, badge: { label: String(fixes.filter((f) => f.owner === o.id).length) } })),
        ]}
      />

      <div className="iml-sum">
        <div className="is-saved"><small>Saved by live fixes</small><strong>{liveSaved.text} FTE</strong><i /><span>{nLive} {nLive === 1 ? 'fix' : 'fixes'} live</span></div>
        <span aria-hidden="true">+</span>
        <div className="is-possible"><small>Still possible</small><strong>{possible.text} FTE</strong><i /><span>{nNew} new to review · {nShadow} in shadow mode · {nOff ? `${nOff} dismissed or archived` : 'Nothing dismissed or expired'}</span></div>
      </div>

      <div className="iml-status" role="group" aria-label="Fix status">
        {STATUSES.map((s) => (
          <button key={s.id} type="button" aria-pressed={status === s.id} onClick={() => { setStatus(s.id); setOpenId(null); }}>{s.label} <b>{count(s.id)}</b></button>
        ))}
      </div>

      {shown.length ? (
        <ul className="iml-list">
          {shown.map((fix) => <Card key={fix.id} fix={fix} open={openId === fix.id} onToggle={() => setOpenId(openId === fix.id ? null : fix.id)} onMove={(next) => move(fix.id, next)} />)}
        </ul>
      ) : (
        <p className="iml-empty">Nothing here right now.</p>
      )}
    </div>
  );
}
