import type { KeyboardEvent } from 'react';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { WORKER_SLUG } from '../../../lib/studio';
import { SIM_WORKERS, mttrFor, fmtAge, fmtInt, fmtMttr, oldestSince, type Scenario, type Snapshot, type StreamItem } from './pulse';
import { Info, Tick } from './liveParts';
import { WORKER_META, type WorkerKey } from './shared';

const ORDER: WorkerKey[] = ['wc', 'tr', 'sh', 'hh', 'kc'];
const NOUN: Record<string, [string, string]> = {
  wc: ['conversation', 'conversations'], tr: ['ticket', 'tickets'], sh: ['ticket', 'tickets'], hh: ['ticket', 'tickets'], kc: ['article', 'articles'],
};

/** Digital Workers: what each handled in the range, what it passed to a Human, and how fast it resolves against a Human. */
export function WorkersTable({ items, scope, running, open, scenario = 'live' }: { scenario?: Scenario; items: StreamItem[]; scope: WorkerKey[]; running: Record<string, boolean>; open: (key: string) => void }) {
  const rows = ORDER.filter((w) => scope.includes(w)).map((w) => {
    const mine = items.filter((item) => item.w === w);
    const hands = (SIM_WORKERS as string[]).includes(w);
    return { w, n: mine.length, moved: hands ? mine.filter((item) => item.end === 'human').length : null, mttr: mttrFor(scenario)[w] };
  });
  const handled = rows.reduce((s, r) => s + r.n, 0);
  const passed = rows.reduce((s, r) => s + (r.moved ?? 0), 0);
  const onKey = (w: string) => (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(`w:${w}`); }
  };
  return (
    <div className="mon-card val-table-card">
      <div className="val-scroll">
        <table className="val-table lp-wtable">
          <caption className="sr-only">Digital Workers</caption>
          <thead>
            <tr>
              <th scope="col" className="lp-wt-w">Worker</th>
              <th scope="col" className="n"><span className="lp-th">Work handled</span></th>
              <th scope="col" className="n"><span className="lp-th">Passed to a Human<Info label="Passed to a Human">Work items this Digital Worker could not resolve, so a Human resolved them. They count as Human only.</Info></span></th>
              <th scope="col" className="n"><span className="lp-th">MTTR<Info label="MTTR">Mean time to resolve for this Worker, against the same work resolved by a Human.</Info></span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.w} className="val-link-row" tabIndex={0} aria-label={`${WORKER_META[r.w].name}: ${r.n} ${NOUN[r.w]![1]}. Show them`} onClick={() => open(`w:${r.w}`)} onKeyDown={onKey(r.w)}>
                <td>
                  <span className="lp-wt-name">
                    <WorkerAvatar worker={WORKER_SLUG[r.w as keyof typeof WORKER_SLUG]} size="sm" motion="none" />
                    <span className="lp-fn-t">
                      <b>{WORKER_META[r.w].name}</b>
                      <span className={`lp-st${running[r.w] ? ' is-on' : ''}`}><i aria-hidden="true" />{running[r.w] ? 'Running' : 'Idle'}</span>
                    </span>
                  </span>
                </td>
                <td className="n">{fmtInt(r.n)} <span className="val-muted">{NOUN[r.w]![r.n === 1 ? 0 : 1]}</span></td>
                <td className="n">{r.moved === null ? '–' : fmtInt(r.moved)}</td>
                <td className="n">{r.mttr ? <>{fmtMttr(r.mttr.worker)} <span className="val-muted">vs {fmtMttr(r.mttr.human)}</span></> : '–'}</td>
              </tr>
            ))}
            <tr className="val-total">
              <th scope="row">Crew</th>
              <td className="n"><b>{fmtInt(handled)}</b></td>
              <td className="n"><b>{fmtInt(passed)}</b></td>
              <td className="n" />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** The Knowledge Curator's drafts: how many articles exist, where the drafts are in review, and each folder's split. */
export function KnowledgeCurator({ snap }: { snap: Snapshot }) {
  const drafts = snap.cur.length;
  const articles = snap.kb.pub + drafts;
  const old = oldestSince(snap.cur);
  return (
    <div className="mon-card lv3-kb1 lp-kc-card">
      <div className="lv3-ch">
        <h4>Solution articles</h4>
        <span className="po-note"><b className="lp-strong num">{fmtInt(articles)}</b> articles {'·'} {fmtInt(snap.kb.pub)} published {'·'} {drafts} drafts</span>
      </div>
      <div className="lv3-pipe">
        <div>In SME review<Tick v={snap.kb.review} /></div>
        <div>Ready to publish<Tick v={snap.kb.ready} /></div>
        <div>Oldest draft<Tick v={old >= 86400 ? `${Math.floor(old / 86400)} d` : fmtAge(old)} /></div>
      </div>
      {snap.kb.folders.map((f) => (
        <div key={f.f} className="lv3-fr">
          <span>{f.f}</span>
          <span className="lv3-s"><i style={{ flexGrow: f.pub, background: 'var(--ch-1)' }} /><i style={{ flexGrow: f.un, background: 'var(--ch-3)' }} /></span>
          <span className="po-note"><b className="lp-strong">{f.pub}</b> {'·'} {f.un} drafts</span>
        </div>
      ))}
    </div>
  );
}
