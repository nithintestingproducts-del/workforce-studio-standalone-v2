import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  aggregate, avgPathDelta, bandGlyph, bandKey, bandName, BAND_INFO, byGateThenScore, fmt, flowScore, flowsFor, itemsOf, groupByWorker,
  LIGHT_AVATARS, needsImprovementCount, notScored, pathRows, scoreState, shareText, typeName, WORK_TYPES, WORKERS,
  type Flow, type Job, type WorkerId, type WorkType, type Agg,
} from './model';
import { DEFAULT_BAR, barScore } from './model';
import { usePeriod } from './period';
import { usePerfValue, useMonitor } from './store';
import { liveStatusFor } from './live';

export const useBar = (): number => {
  const [b] = usePerfValue('bar', { ...DEFAULT_BAR });
  return barScore(b.level, b.plus);
};

/** The coloured chip: glyph and score, or Gate failed. */
export function Chip({ s, gate, label, t }: { s: number; gate?: boolean; label?: string; t?: WorkType }) {
  if (gate) return <span className="mpo-chip is-bad">{'⛔'} {label ?? 'Gate failed'}</span>;
  if (Number.isNaN(s)) return <span className="mpo-chip">{'–'}</span>;
  return (
    <span className={`mpo-chip is-${bandKey(s, t)}`} title={bandName(s, t)}>
      {bandGlyph(s, t)} {label ? `${label} ` : ''}{fmt(s)}
    </span>
  );
}

/** Up, down or flat against the last period. */
export function Change({ c }: { c: number | null }) {
  const rounded = c === null ? null : Math.round(c * 10) / 10;
  if (rounded === null || Number.isNaN(rounded)) return <span className="mpo-chg is-none" title="No prior period to compare">{'–'} no prior data</span>;
  const up = rounded > 0.04;
  const down = rounded < -0.04;
  return (
    <span className={`mpo-chg ${up ? 'is-up' : down ? 'is-down' : ''}`} aria-label={`${up ? 'Up' : down ? 'Down' : 'Flat'} ${Math.abs(rounded).toFixed(1)} versus prior period`}>
      <span aria-hidden="true">{up ? '↑' : down ? '↓' : '→'}</span>
      {rounded > 0 ? '+' : ''}{rounded.toFixed(1)}
    </span>
  );
}

export function Avatar({ a }: { a: WorkerId }) {
  return (
    <span className={`mpo-av${LIGHT_AVATARS.includes(a) ? ' is-light' : ''}`} style={{ background: WORKERS[a].c }} aria-hidden="true">
      {WORKERS[a].short}
    </span>
  );
}

export function LiveDot({ id }: { id: string }) {
  const { scenario } = useMonitor();
  const s = liveStatusFor(scenario)[id];
  if (!s) return null;
  return <span className={`mdt-lv is-${s.tone}`} title={`Live: ${s.label}`} aria-label={`Live: ${s.label}`}>{s.glyph}</span>;
}

/** Score ring. */
export function Ring({ score, size = 120, sw = 10, label = true, fail = false, declining = false }: { score: number; size?: number; sw?: number; label?: boolean; fail?: boolean; declining?: boolean }) {
  const l = (size - sw) / 2;
  const d = 2 * Math.PI * l;
  const u = Math.max(0, Math.min(1, (score - 1) / 4));
  // A clear decline reads as needing attention, not as on track.
  const f = declining && score < 4 ? 'Needs attention' : scoreState(score);
  const color = fail ? 'var(--status-danger-fg)' : f === 'Strong' ? 'var(--status-success-fg)' : f === 'On track' ? 'var(--pf-brand)' : 'var(--status-warning-fg)';
  const glyph = f === 'Strong' ? '★' : f === 'On track' ? '●' : '▲';
  const g = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={fail ? 'Score failed by a gate' : `Score ${score.toFixed(1)}, ${f}`} className="mpf-ring">
      <circle cx={g} cy={g} r={l} fill="none" stroke="var(--surface-sunken)" strokeWidth={sw} />
      <circle cx={g} cy={g} r={l} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${fail ? d : d * u} ${d}`} transform={`rotate(-90 ${g} ${g})`} />
      <text x="50%" y={label ? '47%' : '54%'} textAnchor="middle" dominantBaseline="middle" fontSize={size * 0.3} fontWeight={700} fill="var(--text-strong)" className="num">
        {fail ? '!' : Number.isNaN(score) ? '–' : score.toFixed(1)}
      </text>
      {label ? (
        <text x="50%" y={size * 0.69} textAnchor="middle" fontSize={Math.max(10, size * 0.1)} fontWeight={600} fill={color}>
          {fail ? '⛔ Gate failed' : `${glyph} ${f}`}
        </text>
      ) : null}
    </svg>
  );
}

/** Page frame: breadcrumb, title, the work and period toggles. */
export function PageShell({ crumbs, title, sub, actions, bare, children }: { crumbs: { label: string; to?: string }[]; title: string; sub: ReactNode; actions?: ReactNode; /** Content only: no breadcrumb, title or controls, for a page that already has its own header. */ bare?: boolean; children: ReactNode }) {
  const m = useMonitor();
  if (bare) return <div className="mpo-page">{children}</div>;
  return (
    <div className="mpo-page">
      <nav aria-label="Breadcrumb" className="mpo-crumb">
        <Link to={m.to('')}>Performance</Link>
        {crumbs.map((c, i) => (
          <span key={i}>
            <span aria-hidden="true">{'›'}</span>
            {c.to ? <Link to={c.to}>{c.label}</Link> : <b>{c.label}</b>}
          </span>
        ))}
      </nav>
      <div className="mpo-hd">
        <div className="mpo-sp">
          <h1 className="mpo-h1">{title}</h1>
          <p className="mpo-muted" style={{ marginTop: 2 }}>{sub}</p>
        </div>
        <div className="mpo-hd-ctl">
          <div className="mpf-seg" role="group" aria-label="Work type">
            <button type="button" aria-pressed={m.kind === 'tickets'} onClick={() => m.set({ kind: undefined })}>Requester work</button>
            <button type="button" aria-pressed={m.kind === 'knowledge'} onClick={() => m.set({ kind: 'knowledge' })}>Knowledge</button>
          </div>
          <div className="mpf-seg" role="group" aria-label="Period">
            {[['7', '7 days'], ['30', '30 days'], ['90', '90 days']].map(([f, p]) => (
              <button type="button" key={f} aria-pressed={m.range === `${f}d`} onClick={() => m.set({ period: f, range: undefined, from: undefined, to: undefined })}>{p}</button>
            ))}
          </div>
          {actions}
        </div>
      </div>
      {children}
    </div>
  );
}

export function Card({ title, note, aside, children }: { title: string; note?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mpo-card">
      <div className="mpo-row mpo-wrap">
        <div className="mpo-sp">
          <h2 className="mpo-h3">{title}</h2>
          {note ? <p className="mpo-note">{note}</p> : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Kpi({ tone = 'plain', label, children, go, span2 }: { tone?: string; label: string; children: ReactNode; go?: { to: string; text: string }; span2?: boolean }) {
  return (
    <article className={`mpo-kpi is-${tone}${span2 ? ' mpo-span2' : ''}`}>
      <div className="mpo-kpi-top">
        <span className="mpo-kpi-lbl">{label}</span>
        {go ? <Link className="mpo-go" to={go.to}>{go.text} {'›'}</Link> : null}
      </div>
      {children}
    </article>
  );
}

/** "Manage rubric" or "View rubric" link, to the builder, for a worker or job. */
export function RubricLink({ w, job, label }: { w: string; job?: string; label?: string }) {
  const m = useMonitor();
  const canEdit = w !== 'kc';
  const base = m.to('/rubrics');
  const to = `${base}${base.includes('?') ? '&' : '?'}worker=${w}${job ? `&job=${job}` : ''}&back=worker`;
  return (
    <Link className="mdt-btn" to={to} title={canEdit ? 'Change the jobs and criteria this worker is scored on' : 'See the jobs and criteria this worker is scored on'}>
      {label ?? (canEdit ? 'Manage rubric' : 'View rubric')}
    </Link>
  );
}

/** Score strip at the top of a page: score, items, needs improvement, not scored. */
export function KpiStrip({ jobs, label = 'Overall performance', w }: { jobs: Job[]; label?: string; w?: string }) {
  const m = useMonitor();
  const per = usePeriod();
  const { sc, kind } = m;
  const l = aggregate(jobs, sc);
  const d = notScored(jobs, sc, m.scenario);
  const u = needsImprovementCount(jobs, sc);
  const f = w ? `@${w}` : '';
  const p = d.low + d.failed;
  const delta = avgPathDelta(pathRows(jobs, sc, false, kind, undefined, m.scenario));
  // Issue: the change follows the jobs themselves, so a slipping worker shows a drop.
  const issueChange = m.scenario === 'issue' && l.c !== null ? l.c : null;
  const g = issueChange !== null ? Math.round(issueChange * 10) / 10 : delta === null ? null : Math.round(delta * 10) / 10;
  const y = WORK_TYPES.map((j) => ({ ...j, v: jobs.filter((x) => x.t === j.id).reduce((s, c) => s + itemsOf(c, sc), 0) })).filter((j) => j.v > 0);
  const w2 = u / (l.v || 1);
  const b = y.map((j) => (j.v / (l.v || 1)) * 100);
  const k = b.map(Math.floor);
  b.map((j, S) => ({ i: S, f: j - k[S] })).sort((j, S) => S.f - j.f).slice(0, Math.max(0, 100 - k.reduce((j, S) => j + S, 0))).forEach(({ i: j }) => k[j]++);
  const prev = per.prevLabel.replace(/^P/, 'p');
  return (
    <div className="mpo-kstrip">
      <article className="mpo-ks is-hero">
        <span className="mpo-ks-lbl">{label}</span>
        <p className="mpo-ks-score num">
          <b>{fmt(l.s)}</b>
          <small>/ 5</small>
          <em>{Number.isNaN(l.s) ? '' : bandName(l.s)}</em>
        </p>
        {g === null ? null : (
          <span className={`mpo-chip mpo-self ${g > 0 ? 'is-ok' : g < 0 ? 'is-bad' : ''}`} title={`vs ${prev}`}>
            {g > 0 ? '▲' : g < 0 ? '▼' : '→'} {g > 0 ? '+' : ''}{g.toFixed(1)}
            <span className="sr-only"> vs {prev}</span>
          </span>
        )}
      </article>
      <article className="mpo-ks">
        <span className="mpo-ks-lbl">Items scored</span>
        <p className="mpo-ks-val num">{l.v.toLocaleString()}</p>
        <span className="mpo-ks-bar is-mix" role="img" aria-label={y.map((j, S) => `${j.name} ${j.v.toLocaleString()}, ${k[S]}%`).join('; ')}>
          {y.map((j) => <i key={j.id} style={{ flexGrow: j.v, background: j.c }} title={`${j.name}: ${j.v.toLocaleString()}`} />)}
        </span>
        <ul className="mpo-ks-keys" aria-hidden="true">
          {y.map((j, S) => <li key={j.id}><i style={{ background: j.c }} />{j.name}<b className="num">{k[S]}%</b></li>)}
        </ul>
      </article>
      <article className="mpo-ks">
        <span className="mpo-ks-lbl">{BAND_INFO[0].n}</span>
        <p className="mpo-ks-val num">{u.toLocaleString()}<small>{shareText(w2)}</small></p>
        <span className="mpo-ks-bar" aria-hidden="true"><i className="is-warn" style={{ width: `${Math.min(100, w2 * 100)}%` }} /></span>
        <button type="button" className="mpo-go mpo-ks-go" onClick={() => m.set({ rc: `a.all${f}` })}>See them {'›'}</button>
      </article>
      <article className="mpo-ks">
        <span className="mpo-ks-lbl">Not scored</span>
        <p className="mpo-ks-val num">{p.toLocaleString()}</p>
        <p className="mpo-ks-note">{d.low.toLocaleString()} to check, {d.failed.toLocaleString()} not scored</p>
        <button type="button" className="mpo-go mpo-ks-go" onClick={() => m.set({ why: `conf${f}` })}>Review {'›'}</button>
      </article>
    </div>
  );
}

/** A flow box in the "from request to closed" picture. */
export function Funnel() {
  const m = useMonitor();
  const { sc, scope, visible, to } = m;
  const o = flowsFor(m.scenario).filter((f) => f.kind === 't' && visible(f));
  const has = (f: Flow, p: string) => f.w.some(([x]) => x === p);
  const wc = (f: Flow) => has(f, 'wc');
  const items = (fn: (f: Flow) => boolean) => o.filter(fn).reduce((p, x) => p + Math.round(x.items * sc), 0);
  const score = (fn: (f: Flow) => boolean) => {
    const p = o.filter(fn);
    const x = p.reduce((g, y) => g + y.items, 0);
    return x ? p.reduce((g, y) => g + flowScore(y) * y.items, 0) / x : NaN;
  };
  const Node = ({ label, sub, f, href, cls = '' }: { label: string; sub: string; f: (f: Flow) => boolean; href: string; cls?: string }) => (
    <Link className={`mpo-fnode ${cls}`} to={href}>
      <span className="mpo-note">{label}</span>
      <span className="mpo-row"><span className="mpo-fn num">{items(f).toLocaleString()}</span><Chip s={score(f)} /></span>
      <span className="mpo-note">{sub}</span>
    </Link>
  );
  return (
    <div className="mpo-funnel">
      <div className="mpo-fcol">
        <span className="mpo-cap">1 {'·'} Comes in</span>
        <Node label="Through the Concierge" sub="Slack, portal, email" f={wc} href={to('/worker/wc')} cls="is-hi" />
        <Node label="Outside the Concierge" sub="Phone, walk-up" f={(f) => !wc(f)} href={to('/path/2')} cls="is-out" />
      </div>
      <div className="mpo-fcol">
        <span className="mpo-cap">2 {'·'} Concierge</span>
        <Node label="Resolved in conversation" sub="No ticket created" f={(f) => !!f.defl} href={to('/job/wc-conv')} />
        <Node label="Ticket created" sub="Captured and handed over" f={(f) => wc(f) && !f.defl} href={to('/job/wc-inc')} />
      </div>
      <div className="mpo-fcol">
        <span className="mpo-cap">3 {'·'} Picked up by</span>
        {(['tr', 'sh', 'hh'] as WorkerId[]).filter((f) => scope.includes(f)).map((f) => (
          <Node key={f} label={WORKERS[f].name} sub="Next actor after the Concierge" f={(p) => has(p, f)} href={to(`/worker/${f}`)} />
        ))}
      </div>
      <div className="mpo-fcol">
        <span className="mpo-cap">4 {'·'} Closed by</span>
        <Node label="Digital Workers" sub="Autonomous" f={(f) => wc(f) && !f.defl && f.p === 0} href={to('/path/0')} />
        <Node label="A person, with copilot" sub="Human handover" f={(f) => f.p === 1} href={to('/path/1')} />
      </div>
    </div>
  );
}

/** Paged list: a few rows at a time with page buttons. */
export function Pager<T>({ rows, per = 3, label, rowKey, render }: { rows: T[]; per?: number; label: string; rowKey: (r: T) => string; render: (r: T) => ReactNode }) {
  const [page, setPage] = useState(0);
  const signature = rows.map(rowKey).join();
  const [seen, setSeen] = useState(signature);
  if (seen !== signature) {
    setSeen(signature);
    setPage(0);
  }
  const pages = Math.ceil(rows.length / per);
  const d = Math.min(page, Math.max(0, pages - 1));
  const shown = [...new Set([0, d - 1, d, d + 1, pages - 1])].filter((g) => g >= 0 && g < pages).sort((a, b) => a - b);
  return (
    <>
      <div className="mpo-col" style={{ gap: 6 }}>{rows.slice(d * per, d * per + per).map(render)}</div>
      {pages > 1 ? (
        <nav className="mpo-pager" aria-label={`${label} pages`}>
          <span className="mpo-note num">{d * per + 1} to {Math.min(rows.length, d * per + per)} of {rows.length}</span>
          <button type="button" className="mpo-pg" onClick={() => setPage(d - 1)} disabled={d === 0} aria-label="Previous page">{'‹'}</button>
          {shown.map((g, y) => (
            <span key={g} className="mpo-pg-w">
              {y && g - shown[y - 1] > 1 ? <span className="mpo-muted" aria-hidden="true">{'…'}</span> : null}
              <button type="button" className="mpo-pg num" aria-current={g === d ? 'page' : undefined} onClick={() => setPage(g)} aria-label={`Page ${g + 1}`}>{g + 1}</button>
            </span>
          ))}
          <button type="button" className="mpo-pg" onClick={() => setPage(d + 1)} disabled={d === pages - 1} aria-label="Next page">{'›'}</button>
        </nav>
      ) : null}
    </>
  );
}

/** Tickets to look at: one button per ticket that opens the ticket drawer. */
export function TicketList({ rows }: { rows: { id: string; topic: string; s: number; gate?: boolean; low?: boolean; step?: number }[] }) {
  const { openTicket } = useMonitor();
  const list = Array.from(new Map(rows.map((r) => [r.id, r])).values()).sort(byGateThenScore);
  if (!list.length) return <p className="mpo-muted">No tickets in this selection.</p>;
  return (
    <div className="mpo-col" style={{ gap: 8 }}>
      {list.map((r) => (
        <button type="button" key={r.id} className={`mpo-tk${r.gate ? ' is-bad' : ''}`} onClick={() => openTicket(r.id, r.step)}>
          <b>{r.id}</b>
          <span className="mpo-tk-topic">{r.topic}</span>
          {r.low ? <span className="mpo-chip is-warn">Review recommended</span> : null}
          <Chip s={r.s} gate={r.gate} />
          <span aria-hidden="true" className="mpo-muted">{'›'}</span>
        </button>
      ))}
    </div>
  );
}

/** Ranked rows with a bar for item volume. */
export function RankList({ rows, sc, note }: { rows: [string, number, number][]; sc: number; note?: string }) {
  const r = Math.max(...rows.map((o) => o[1]));
  return (
    <>
      {note ? <p className="mpo-note">{note}</p> : null}
      <ul className="mpo-rank">
        {[...rows].sort((o, i) => o[2] - i[2]).map(([o, i, a]) => (
          <li key={o}>
            <b>{o}</b>
            <span className="mpo-track is-thin"><i style={{ width: `${(i / r) * 100}%` }} className="is-neutral" /></span>
            <span className="mpo-muted num">{Math.round(i * sc)}</span>
            <Chip s={a} />
          </li>
        ))}
      </ul>
      <p className="mpo-legend">Lowest score first. The bar is item volume.</p>
    </>
  );
}

/** Workers on a path, each opening to its jobs. */
export function WorkerBars({ jobs }: { jobs: Job[] }) {
  const m = useMonitor();
  const { sc, to } = m;
  const bar = useBar();
  const [open, setOpen] = useState<string[]>([]);
  const toggle = (e: string) => setOpen((t) => (t.includes(e) ? t.filter((y) => y !== e) : [...t, e]));
  if (!jobs.length) return <p className="mpo-muted" style={{ marginTop: 14 }}>No Digital Worker work for this selection. Human is the baseline.</p>;
  const groups = groupByWorker(jobs);
  const list = Object.keys(groups).map((id) => ({ id: id as WorkerId, a: aggregate(groups[id], sc), jobs: [...groups[id]].sort((g, y) => y.v - g.v) })).sort((a, g) => g.a.s - a.a.s);
  const mark = (s: number, gate: number) => (gate ? '⛔' : s >= bar ? '✓' : '▼');
  const track = (s: number, gate: number, thin = false) => (
    <span className={`mpo-track${thin ? ' is-thin' : ''}`}>
      <i style={{ width: `${((s - 1) / 4) * 100}%` }} className={gate ? 'is-bad' : `is-${bandKey(s)}`} />
      <u style={{ left: `${((bar - 1) / 4) * 100}%` }} title={`Your bar ${fmt(bar)}`} />
    </span>
  );
  return (
    <>
      <ul className="mpo-bars">
        {list.map((mm) => {
          const total = mm.jobs.reduce((k, j) => k + itemsOf(j, sc), 0) || 1;
          const many = mm.jobs.length > 1;
          const isOpen = many && open.includes(mm.id);
          const panel = `mpo-jobs-${mm.id}`;
          return (
            <li key={mm.id} className="mpo-wk">
              <div className="mpo-wk-row">
                {many ? (
                  <button type="button" className="mpo-chev" aria-expanded={isOpen} aria-controls={panel} aria-label={`${isOpen ? 'Hide' : 'Show'} ${WORKERS[mm.id].name} split by job`} title={isOpen ? 'Hide split by job' : `Show split by job (${mm.jobs.length})`} onClick={() => toggle(mm.id)}>
                    <span aria-hidden="true">{'›'}</span>
                  </button>
                ) : <span className="mpo-chev is-none" aria-hidden="true" />}
                <Link className="mpo-bar" to={to(`/worker/${mm.id}`)} aria-label={`${WORKERS[mm.id].name} ${fmt(mm.a.s)}, ${bandName(mm.a.s)}. Open Worker`}>
                  <span className="mpo-bar-nm">
                    <Avatar a={mm.id} />
                    <span>{WORKERS[mm.id].name}</span>
                    <LiveDot id={mm.id} />
                    {many && !isOpen ? <em className="mpo-wk-n">{mm.jobs.length} jobs</em> : null}
                  </span>
                  {track(mm.a.s, mm.a.g)}
                  <b className="num">{mark(mm.a.s, mm.a.g)} {fmt(mm.a.s)}</b>
                </Link>
              </div>
              {isOpen ? (
                <ul id={panel} className="mpo-jobs" aria-label={`${WORKERS[mm.id].name} jobs`}>
                  {mm.jobs.map((k) => (
                    <li key={k.id}>
                      <Link className="mpo-bar is-job" to={to(`/job/${k.id}`)} aria-label={`${k.n}, ${fmt(k.s)}. Open job`}>
                        <span className="mpo-bar-nm">
                          <span>{mm.jobs.filter((j) => j.n === k.n).length > 1 ? `${k.n} · ${typeName(k.t).toLowerCase().replace('service requests', 'requests')}` : k.n}</span>
                          <em>{Math.round((itemsOf(k, sc) / total) * 100)}%</em>
                        </span>
                        {track(k.s, k.g ?? 0, true)}
                        <b className="num">{mark(k.s, k.g ?? 0)} {fmt(k.s)}</b>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className="mpo-legend">{'▎'} Your bar {fmt(bar)} {'·'} {'✓'} At or above your bar {'·'} {'▼'} Below your bar {'·'} {'⛔'} Gate breached {'·'} {'›'} shows a Worker&apos;s split by job; % is the job&apos;s share of that Worker&apos;s items</p>
    </>
  );
}

export type { Agg };
