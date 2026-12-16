import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import { BASE, fmt, type RubricCategory } from './model';
import {
  AREAS, catWeight, clampPct, conflicting, datesOk, FALL_SHORT_CAP, FILTER_FIELDS, FREQUENCY, HANDLING, newId, PLAN_TICKETS, planUsedBase, PLAN_YEAR,
  PREVIEW_SAMPLES, previewScore, rubricCount, runway, SAMPLE_PCTS, scaleWeights, scopeSentence, ticketsPerRun, TICKET_CAPS, totalWeight,
  type Area, type PreviewResult, type Runway, type Scope,
} from './rubricModel';
import { useMonitor, useMonitorUi, useRubricStore, type RubricApi } from './store';

const Icon = ({ d, cls = '', fill }: { d: string; cls?: string; fill?: boolean }) => (
  <svg className={`mqa-ic ${cls}`} viewBox="0 0 16 16" aria-hidden="true">
    <path d={d} {...(fill ? { fill: 'currentColor', stroke: 'none' } : {})} />
  </svg>
);
const ICONS = {
  chev: <Icon d="M6 4l4 4-4 4" cls="mqa-chev" />,
  x: <Icon d="M4 4l8 8M12 4l-8 8" />,
  play: (
    <svg className="mqa-ic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M7 5.8v4.4L10.2 8z" fill="currentColor" stroke="none" /></svg>
  ),
  reset: <Icon d="M3 8a5 5 0 1 0 1.5-3.5M3 3v2.5h2.5" />,
  eye: (
    <svg className="mqa-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" /><circle cx="8" cy="8" r="2" /></svg>
  ),
  info: (
    <svg className="mqa-ic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M8 7.2V11M8 5v.01" /></svg>
  ),
  ticket: <Icon d="M2 5h12v2a1 1 0 0 0 0 2v2H2V9a1 1 0 0 0 0-2z" />,
};
const CAT_COLORS = ['1', '2', '3', '4', '0', 'rest'].map((e) => `var(--ch-${e})`);
const catColor = (all: RubricCategory[], c: RubricCategory): string => CAT_COLORS[Math.max(0, all.findIndex((x) => x.id === c.id)) % CAT_COLORS.length];
const plural = (e: number, t: string, s = t + 's'): string => `${e} ${e === 1 ? t : s}`;
const longDate = (e: Date): string => e.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const isoDaysAgo = (e: number): string => {
  const t = new Date();
  t.setDate(t.getDate() - e);
  return t.toISOString().slice(0, 10);
};

function Token<V extends string | number>({ label, value, opts, onChange, disabled, sm }: { label: string; value: V; opts: [V, string][]; onChange: (v: V) => void; disabled?: boolean; sm?: boolean }) {
  return (
    <span className={`mqa-tok${sm ? ' is-sm' : ''}`}>
      <select aria-label={label} value={String(value)} disabled={disabled} onChange={(a) => onChange(opts.find(([l]) => String(l) === a.target.value)![0])}>
        {opts.map(([a, l]) => <option key={String(a)} value={String(a)}>{l}</option>)}
      </select>
    </span>
  );
}

function Info({ text }: { text: ReactNode }) {
  return (
    <span className="mqa-info" tabIndex={0} role="note" aria-label={typeof text === 'string' ? text : undefined}>
      {ICONS.info}
      <span className="mqa-tip">{text}</span>
    </span>
  );
}

/** A side sheet for the preview. */
function Sheet({ title, onClose, children, foot, head }: { title: string; onClose: () => void; children: ReactNode; foot?: ReactNode; head?: ReactNode }) {
  const ref = useRef<HTMLElement | null>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    (ref.current?.querySelector('[data-autofocus]') as HTMLElement | null ?? ref.current?.querySelector('input,textarea,select,button') as HTMLElement | null)?.focus();
    const key = (g: KeyboardEvent) => {
      if (g.key === 'Escape' && !document.querySelector('.mqa-modal-open')) close.current();
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      prev?.focus?.();
    };
  }, []);
  return createPortal(
    <div className="mdt">
      <div className="mqa-scrim" onMouseDown={onClose} />
      <aside ref={ref} className="mqa-sheet is-wide" role="dialog" aria-modal="true" aria-label={title}>
        <div className="mqa-sh">
          <h2>{title}</h2>
          {head}
          <button type="button" className="mqa-iconbtn" onClick={onClose} aria-label="Close">{ICONS.x}</button>
        </div>
        <div className="mqa-sb">{children}</div>
        {foot ? <div className="mqa-sf">{foot}</div> : null}
      </aside>
    </div>,
    document.body,
  );
}
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (d: KeyboardEvent) => d.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      prev?.focus?.();
    };
  }, [onClose]);
  return createPortal(
    <div className="mdt">
      <div className="mdt-modal-wrap" onMouseDown={(i) => i.target === i.currentTarget && onClose()}>
        <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="mdt-modal">
          <div className="mdt-modal-h"><h2>{title}</h2><button type="button" className="mqa-iconbtn" aria-label="Close" onClick={onClose}>{ICONS.x}</button></div>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ---- categories and rubrics ---------------------------------------------------------------------------
function WeightInput({ name, value, onChange }: { name: string; value: number; onChange: (n: number) => void }) {
  const [raw, setRaw] = useState<string | null>(null);
  return (
    <label className="mqa-wedit">
      <input className="mdt-input" type="number" inputMode="numeric" min={0} max={100} step={1} aria-label={`${name} weightage`} value={raw ?? String(value)}
        onChange={(i) => { setRaw(i.target.value); if (i.target.value !== '') onChange(clampPct(i.target.value)); }} onBlur={() => setRaw(null)} />
      <span aria-hidden="true">%</span>
    </label>
  );
}

function Category({ cats, c, open, editable, onToggle, onWeight }: { cats: RubricCategory[]; c: RubricCategory; open: boolean; editable: boolean; onToggle: () => void; onWeight: (id: string, n: number) => void }) {
  const [openRub, setOpenRub] = useState<Record<string, boolean>>({});
  const d = catWeight(c);
  return (
    <section className="mqa-card mqa-cat">
      <div className="mqa-cathead">
        <button type="button" className="mqa-catbtn" aria-expanded={open} onClick={onToggle}>
          {ICONS.chev}
          <span className="mqa-min">
            <b>{c.name}</b>
            <span className="mqa-cnt">{plural(c.rubrics.length, 'rubric')}</span>
            {c.q ? <span className="mqa-catq">{c.q}</span> : null}
          </span>
        </button>
        <span className="mqa-wpill" title="The sum of its rubric weights">
          <i style={{ ['--w' as string]: `${Math.min(100, d)}%`, ['--c' as string]: catColor(cats, c) }} />
          {d}%
        </span>
      </div>
      {open ? (
        <div className="mqa-catbody">
          {c.rubrics.length ? <div className="mqa-rubhd"><span>Rubric</span><span>Weightage</span></div> : <p className="mqa-none">No rubrics in this category.</p>}
          {c.rubrics.map((u) => (
            <div className="mqa-rub" key={u.id}>
              <div className="mqa-rubrow">
                <button type="button" className="mqa-rubbtn" aria-expanded={!!openRub[u.id]} onClick={() => setOpenRub((f) => ({ ...f, [u.id]: !f[u.id] }))}>
                  {ICONS.chev}
                  <span className="mqa-min"><span className="mqa-nm">{u.name}</span>{u.def ? <span className="mqa-df">{u.def}</span> : null}</span>
                </button>
                {editable ? <WeightInput name={u.name} value={u.weight} onChange={(f) => onWeight(u.id, f)} /> : (
                  <span className={`mqa-w${u.weight ? '' : ' is-zero'}`} title={u.weight ? 'Score weightage' : 'Weight 0%: shown, but not counted'}>{u.weight}%</span>
                )}
              </div>
              {openRub[u.id] ? (
                <div className="mqa-crit2">
                  <div>
                    <h4>Looks good when</h4>
                    <ul>{u.meet.length ? u.meet.map((f, p) => <li key={p}><span className="mqa-m">{'✓'}</span>{f}</li>) : <li className="mqa-muted">None</li>}</ul>
                  </div>
                  <div>
                    <h4>Falls short when</h4>
                    <ul>{u.fail.length ? u.fail.map((f, p) => <li key={p}><span className="mqa-f">{'✕'}</span>{f}</li>) : <li className="mqa-muted">None</li>}</ul>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function ScoringMap({ onHide }: { onHide: () => void }) {
  return (
    <div className="mqa-map" role="note">
      <span className="mqa-mapk">How scoring works</span>
      <span className="mqa-mapc"><i className="mqa-mapdot" />Category</span>
      <span aria-hidden="true">{'›'}</span>
      <span className="mqa-mapc">Rubric</span>
      <span aria-hidden="true">{'›'}</span>
      <span className="mqa-mapc"><span className="mqa-m">{'✓'}</span>Looks good / <span className="mqa-f">{'✕'}</span>Falls short</span>
      <span className="mqa-tipw">
        <button type="button" className="mqa-iconbtn" aria-describedby="mqa-maptip" aria-label="More about scoring">{ICONS.info}</button>
        <span className="mqa-tip" id="mqa-maptip" role="tooltip">
          A <b>category</b> groups related rubrics, like Resolution quality. A <b>rubric</b> is one thing checked on every ticket, like Correct resolution, and scores 1 to 5. Each line under <b>Looks good when</b> found in the ticket raises its score; any line under <b>Falls short when</b> found caps it at {FALL_SHORT_CAP}. Weightage sets how much each rubric counts toward the score out of 5.
        </span>
      </span>
      <button type="button" className="mqa-iconbtn mqa-push" onClick={onHide} aria-label="Hide how scoring works">{ICONS.x}</button>
    </div>
  );
}

// ---- data scope --------------------------------------------------------------------------------------
function RunwayLine({ r, period }: { r: Runway; period: string }) {
  const end = longDate(PLAN_YEAR.to);
  if (!r.per) return <span className="mqa-small mqa-errtxt">No tickets match, so nothing would be scored.</span>;
  if (period === 'custom') {
    return (
      <span className="mqa-small">
        {r.short ? <span className="mqa-errtxt">This run needs {r.per.toLocaleString()} tickets, more than the {(r.rest + r.use).toLocaleString()} left.</span> : <>One run uses <b>{r.use.toLocaleString()}</b>, leaving <b>{r.rest.toLocaleString()}</b> until {end}.</>}
      </span>
    );
  }
  return r.short ? (
    <span className="mqa-small"><span className="mqa-errtxt">Runs out early.</span> Enough for <b>{r.runs}</b> of {r.planned} runs, the last on <b>{r.lastRun ? longDate(r.lastRun) : 'none'}</b>. The {r.missed} runs from {r.outOn ? longDate(r.outOn) : ''} to {end} would be skipped.</span>
  ) : (
    <span className="mqa-small"><b>{r.runs}</b> runs until {end} use <b>{r.use.toLocaleString()}</b> tickets, leaving <b>{r.rest.toLocaleString()}</b> unused on {end}.</span>
  );
}
const signed = (e: number): string => `${e > 0 ? '+' : e < 0 ? '−' : ''}${Math.abs(e).toLocaleString()}`;
const cadenceText = (e: string): string => (e === 'custom' ? 'once, for the chosen dates' : FREQUENCY[e].at);

function Meter({ saved, savedPeriod, calc, left }: { saved: number; savedPeriod: string; calc: { per: number; period: string; cap: number; stale: boolean; same: boolean } | null; left: number }) {
  const used = PLAN_TICKETS - left;
  const now = new Date();
  const days = Math.max(0, Math.round((+PLAN_YEAR.to - +new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5));
  const l = runway(savedPeriod, saved, left);
  const d = calc && !calc.stale && !calc.same ? runway(calc.period, calc.per, left) : null;
  const u = d ?? l;
  const w = (m: number) => `${(Math.max(0, m) / PLAN_TICKETS) * 100}%`;
  const tag = (m: Runway) => (m.short ? <span className="mqa-tag is-warn">Runs out early</span> : <span className="mqa-tag is-ok">Lasts to {longDate(PLAN_YEAR.to)}</span>);
  return (
    <aside className="mqa-card mqa-pad mqa-meter" aria-label="Ticket consumption" aria-live="polite">
      <span className="mqa-cap">Ticket consumption</span>
      <span><span className="mqa-big">{left.toLocaleString()}</span> <span className="mqa-muted">of {PLAN_TICKETS.toLocaleString()} left</span></span>
      <div className="mqa-mbar" aria-hidden="true"><i style={{ width: w(used) }} /><i className="is-est" style={{ width: w(Math.min(u.use, left)) }} /></div>
      <div className="mqa-mline">
        <span className="mqa-cap">{d ? 'With your changes' : 'Saved scope'}</span>
        <span><b className="num">{(d ? calc!.per : saved).toLocaleString()}</b> <span className="mqa-muted">per run, {cadenceText(d ? calc!.period : savedPeriod)}</span></span>
        <span className="mqa-mtags">
          {u.per ? tag(u) : <span className="mqa-tag is-warn">No tickets match</span>}
          {d ? <span className={`mqa-tag${calc!.per > saved ? ' is-warn' : ' is-ok'}`}>{signed(calc!.per - saved)} per run vs saved</span> : null}
        </span>
      </div>
      {calc?.stale ? <span className="mqa-small mqa-errtxt">The scope changed. Calculate again to update this.</span> : calc?.same ? <span className="mqa-small mqa-muted">Same as the saved scope.</span> : calc ? null : <span className="mqa-small mqa-muted">Change the scope and select Calculate to compare.</span>}
      <details className="mqa-mmore">
        <summary>{ICONS.chev}Details</summary>
        <div className="mqa-mkeys">
          <span><i className="is-used" />Used so far<b className="num">{used.toLocaleString()}</b></span>
          <span><i className="is-est" />{d ? 'This change' : 'Saved scope'} to {longDate(PLAN_YEAR.to)}<b className="num">{u.use.toLocaleString()}</b></span>
          <span><i />Left on {longDate(PLAN_YEAR.to)}<b className="num">{u.rest.toLocaleString()}</b></span>
        </div>
        <RunwayLine r={u} period={d ? calc!.period : savedPeriod} />
        {d && calc!.per ? <span className="mqa-small">{d.rest === l.rest ? 'The same tickets left at the end as the saved scope.' : <><b>{Math.abs(d.rest - l.rest).toLocaleString()} {d.rest > l.rest ? 'more' : 'fewer'}</b> left on {longDate(PLAN_YEAR.to)} than the saved scope.</>}</span> : null}
        {d && calc!.per && calc!.per === calc!.cap ? <span className="mqa-small mqa-muted">Limited by the {calc!.cap.toLocaleString()} ticket cap.</span> : null}
        <span className="mqa-small mqa-muted">Plan year {longDate(PLAN_YEAR.from)} to {longDate(PLAN_YEAR.to)}, {days} days to go. Tickets left at the end do not carry over.</span>
      </details>
    </aside>
  );
}

function ScopeEditor({ api, editable }: { api: RubricApi; editable: boolean }) {
  const s = api.draft.scope;
  const fields = Object.keys(FILTER_FIELDS);
  const edit = (fn: (sc: Scope) => void) => api.edit((g) => fn(g.scope));
  const [calc, setCalc] = useState<{ key: string; est: number } | null>(null);
  const key = JSON.stringify(s);
  const stale = !!calc && calc.key !== key;
  const bad = !s.handling.length || (s.period === 'custom' && !datesOk(s)) || conflicting(s);
  const per = calc?.est ?? 0;
  return (
    <div className="mqa-scope">
      <section className="mqa-card mqa-pad mqa-stack">
        <div className="mqa-step">
          <b className="mqa-fhead">1. Handled by <Info text="Who worked the ticket. Tick several to include any of them." /></b>
          <div className="mqa-hbychips" role="group" aria-label="Handled by">
            {Object.keys(HANDLING).map((m) => (
              <label key={m} className={`mqa-hchip${s.handling.includes(m) ? ' is-on' : ''}`}>
                <input type="checkbox" checked={s.handling.includes(m)} disabled={!editable} onChange={() => edit((g) => { g.handling = g.handling.includes(m) ? g.handling.filter((y) => y !== m) : [...g.handling, m]; })} />
                <span><b>{HANDLING[m].n}</b><span className="mqa-small mqa-muted">{HANDLING[m].hint}</span></span>
              </label>
            ))}
          </div>
          {s.handling.length ? null : <p className="mqa-err">Pick at least one.</p>}
        </div>
        <div className="mqa-step">
          <div className="mqa-stephd">
            <b className="mqa-fhead">2. Which tickets</b>
            <p className="mqa-note">{ICONS.info}<span>Only <b>Resolved</b> and <b>Closed</b> tickets are considered.</span></p>
          </div>
          <div className="mqa-radios" role="radiogroup" aria-label="Tickets to score">
            {(['all', 'custom'] as const).map((m) => (
              <label key={m} className="mqa-radio">
                <input type="radio" name="mqa-mode" checked={s.mode === m} disabled={!editable} onChange={() => edit((g) => { g.mode = m; if (m === 'custom' && !g.filters.length) g.filters.push({ id: newId('f'), field: 'urgency', op: 'is', value: 'High' }); })} />
                {m === 'all' ? 'All tickets' : 'Custom selection'}
              </label>
            ))}
          </div>
          {s.mode === 'custom' ? (
            <div className="mqa-filters">
              <div className="mqa-fjoin">
                <b className="mqa-fhead">Match</b>
                <Token sm label="Match filters" value={s.join ?? 'and'} disabled={!editable} opts={[['and', 'All'], ['or', 'Any']]} onChange={(m) => edit((g) => { g.join = m as 'and' | 'or'; })} />
                <b className="mqa-fhead">of these filters <Info text={s.join === 'or' ? 'OR: a ticket is scored if it meets at least one row below.' : 'AND: a ticket must meet every row below to be scored.'} /></b>
              </div>
              {s.filters.map((m, g) => (
                <div className="mqa-frow" key={m.id}>
                  {g ? (
                    <button type="button" className="mqa-fw mqa-fwbtn" disabled={!editable} aria-label={`Rows joined with ${s.join === 'or' ? 'or' : 'and'}. Switch to ${s.join === 'or' ? 'and' : 'or'}`} onClick={() => edit((y) => { y.join = y.join === 'or' ? 'and' : 'or'; })}>{s.join === 'or' ? 'or' : 'and'}</button>
                  ) : <span className="mqa-fw">Where</span>}
                  <select className="mdt-input" aria-label="Field" value={m.field} disabled={!editable} onChange={(y) => edit((w) => { const b = w.filters[g]; b.field = y.target.value; b.value = FILTER_FIELDS[b.field].v[0]; })}>
                    {fields.map((y) => <option key={y} value={y}>{FILTER_FIELDS[y].n}</option>)}
                  </select>
                  <select className="mdt-input mqa-fop" aria-label="Condition" value={m.op} disabled={!editable} onChange={(y) => edit((w) => { w.filters[g].op = y.target.value as 'is' | 'is not'; })}>
                    <option value="is">is</option><option value="is not">is not</option>
                  </select>
                  <select className="mdt-input" aria-label="Value" value={m.value} disabled={!editable} onChange={(y) => edit((w) => { w.filters[g].value = y.target.value; })}>
                    {FILTER_FIELDS[m.field].v.map((y) => <option key={y}>{y}</option>)}
                  </select>
                  {editable ? (
                    <button type="button" className="mqa-iconbtn" aria-label="Remove filter" disabled={s.filters.length < 2} title={s.filters.length < 2 ? 'Custom selection needs at least one filter' : undefined} onClick={() => edit((y) => { y.filters.splice(g, 1); })}>{ICONS.x}</button>
                  ) : <span />}
                </div>
              ))}
              {editable ? (
                <button type="button" className="mqa-link mqa-self" disabled={s.filters.length >= 6} onClick={() => edit((m) => { const g = new Set(m.filters.map((w) => w.field)); const y = fields.find((w) => !g.has(w)) ?? 'type'; m.filters.push({ id: newId('f'), field: y, op: 'is', value: FILTER_FIELDS[y].v[0] }); })}>+ Add filter</button>
              ) : null}
              {conflicting(s) ? <p className="mqa-err">Two filters ask for different values of the same field, so no ticket can match. Change one to {'“'}is not{'”'}, or remove it.</p> : null}
            </div>
          ) : null}
        </div>
        <div className="mqa-step">
          <b className="mqa-fhead">3. How often, and how many <Info text="These apply to both All tickets and Custom selection." /></b>
          <div className="mqa-sgrid">
            <div className="mqa-sf">
              <span className="mqa-cap">Frequency <Info text="How often scoring repeats. Pick Custom dates for one exact range." /></span>
              <Token label="Frequency" value={s.period} disabled={!editable} opts={[...Object.keys(FREQUENCY).map((m) => [m, FREQUENCY[m].n] as [string, string]), ['custom', 'Custom dates']]} onChange={(m) => edit((g) => { g.period = m; if (m === 'custom' && !g.from) { g.from = isoDaysAgo(29); g.to = isoDaysAgo(0); } })} />
              {s.period === '1d' ? <p className="mqa-note is-warn">{ICONS.info}<span>Topics are not generated for daily runs. Topics by score stays available on Performance with a weekly or monthly view.</span></p> : null}
            </div>
            <div className="mqa-sf">
              <span className="mqa-cap">Sample size <Info text="Score a random share of the matching tickets. 100% scores every one." /></span>
              <Token label="Sampling" value={s.pct} disabled={!editable} opts={SAMPLE_PCTS.map((m) => [m, m === 100 ? '100% (every ticket)' : `${m}% (random)`] as [number, string])} onChange={(m) => edit((g) => { g.pct = m; })} />
            </div>
            <div className="mqa-sf">
              <span className="mqa-cap">Max tickets per run <Info text="A hard stop: never score more than this many tickets in one run, even if more match." /></span>
              <Token label="Ticket limit" value={s.cap} disabled={!editable} opts={TICKET_CAPS.map((m) => [m, m.toLocaleString()] as [number, string])} onChange={(m) => edit((g) => { g.cap = m; })} />
            </div>
            {s.period === 'custom' ? (
              <div className="mqa-sf mqa-dates">
                <span className="mqa-cap">Dates</span>
                <span className="mqa-drow">
                  <input type="date" className="mdt-input" aria-label="From date" value={s.from} max={s.to || isoDaysAgo(0)} disabled={!editable} onChange={(m) => edit((g) => { g.from = m.target.value; })} />
                  <span className="mqa-muted">to</span>
                  <input type="date" className="mdt-input" aria-label="To date" value={s.to} min={s.from} max={isoDaysAgo(0)} disabled={!editable} onChange={(m) => edit((g) => { g.to = m.target.value; })} />
                </span>
              </div>
            ) : null}
          </div>
          {s.period === 'custom' && !datesOk(s) ? <p className="mqa-err">Choose a start date that is on or before the end date.</p> : null}
        </div>
        <p className="mqa-say"><span className="mqa-cap">In plain words</span>{scopeSentence(s)}</p>
        <div className="mqa-acts mqa-scopeacts">
          <button type="button" className="mdt-btn" disabled={bad} onClick={() => setCalc({ key, est: ticketsPerRun(s) })}>{calc && !stale ? 'Calculate again' : 'Calculate ticket consumption'}</button>
          {editable ? <button type="button" className="mdt-btn is-primary" disabled={!api.dirty || bad} onClick={() => api.save()}>Save</button> : null}
        </div>
        {editable && api.dirty ? <p className="mqa-help">Not saved yet. Performance keeps using the saved scope until you save.</p> : null}
      </section>
      <Meter saved={ticketsPerRun(api.st.saved.scope)} savedPeriod={api.st.saved.scope.period} calc={calc && !bad ? { per, period: s.period, cap: s.cap, stale, same: !api.dirty } : null} left={api.left} />
    </div>
  );
}

// ---- preview ---------------------------------------------------------------------------------------
function PreviewResultView({ res }: { res: PreviewResult }) {
  const [open, setOpen] = useState<Record<string, boolean>>({ [res.cats[0]?.c.id ?? '']: true });
  const [rOpen, setROpen] = useState<Record<string, boolean>>({});
  return (
    <div className="mqa-res">
      <div className="mqa-tot">
        <div>
          <span className="mqa-cap">Total score</span>
          <div><span className={`mqa-tag ${res.pass ? 'is-ok' : 'is-bad'}`}>{res.pass ? 'Passed' : 'Failed'}</span></div>
        </div>
        <span className="mqa-big mqa-bigger">{fmt(res.score)}<span className="mqa-of">/5</span></span>
      </div>
      {res.cats.map((i) => (
        <div className="mqa-pcat" key={i.c.id}>
          <button type="button" aria-expanded={!!open[i.c.id]} onClick={() => setOpen((a) => ({ ...a, [i.c.id]: !a[i.c.id] }))}>
            {ICONS.chev}<b>{i.c.name}</b><span className="mqa-sc">{i.score == null ? 'No rubrics' : `${fmt(i.score)}/5`}</span>
          </button>
          {open[i.c.id] ? (
            <div className="mqa-prubs">
              {i.rs.map((a) => (
                <div className="mqa-prub" key={a.r.id}>
                  <button type="button" aria-expanded={!!rOpen[a.r.id]} onClick={() => setROpen((l) => ({ ...l, [a.r.id]: !l[a.r.id] }))}>
                    {ICONS.chev}<span>{a.r.name}{a.r.weight ? '' : <span className="mqa-muted"> {'·'} not counted</span>}</span><span className="mqa-sc">{fmt(a.score)}/5</span>
                  </button>
                  {rOpen[a.r.id] ? (
                    <div className="mqa-pcrit">
                      {a.meet.length ? <h5>{'✓'} Looks good {'·'} {a.meet.filter((l) => l.ok).length} of {a.meet.length} found</h5> : null}
                      {a.meet.map((l, d) => <div key={'m' + d}><span className={l.ok ? 'mqa-m' : 'mqa-muted'}>{l.ok ? '✓' : '○'}</span><span><span className="mqa-visually">{l.ok ? 'Found: ' : 'Not found: '}</span>{l.t}</span></div>)}
                      {a.fail.length ? <h5>{'✕'} Falls short {'·'} {a.fail.some((l) => l.hit) ? `found, capped at ${FALL_SHORT_CAP}` : 'none found'}</h5> : null}
                      {a.fail.map((l, d) => <div key={'f' + d}><span className={l.hit ? 'mqa-f' : 'mqa-muted'}>{l.hit ? '✕' : '·'}</span><span><span className="mqa-visually">{l.hit ? 'Found: ' : 'Not found: '}</span>{l.t}</span></div>)}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ))}
      {res.why ? <div className="mqa-why"><b>Why this score</b><br />{res.why}</div> : null}
    </div>
  );
}

function PreviewSheet({ api, area, onClose, onSave }: { api: RubricApi; area: Area; onClose: () => void; onSave: () => void }) {
  const samples = PREVIEW_SAMPLES[area];
  const item = AREAS.find((w) => w.id === area)!.item;
  const [id, setId] = useState(samples[0].id);
  const [res, setRes] = useState<PreviewResult | null>(null);
  const cats = api.draft.areas[area];
  const p = samples.find((w) => w.id === id)!;
  const total = totalWeight(cats);
  useEffect(() => setRes(null), [id, area]);
  const run = () => {
    if (api.spendRun()) setRes(previewScore(cats, id, api.draft.pass));
  };
  const usage = (
    <div className="mqa-usage">
      {ICONS.ticket}
      <span className="mqa-mbar" aria-hidden="true"><i style={{ width: `${((planUsedBase(api.scenario) + api.st.used) / PLAN_TICKETS) * 100}%` }} /></span>
      <span>Each run uses 1 ticket {'·'} <b>{api.left.toLocaleString()}</b> left</span>
    </div>
  );
  return (
    <Sheet title="Preview" head={usage} onClose={onClose} foot={(<><button type="button" className="mdt-btn" onClick={onClose}>Keep editing</button><button type="button" className="mdt-btn is-primary" disabled={!api.dirty} onClick={onSave}>Save</button></>)}>
      <div className="mqa-pv">
        <div className="mqa-stack">
          <label className="mqa-field">
            <span>Pick a past {item}</span>
            <select className="mdt-input" value={id} onChange={(w) => setId(w.target.value)}>
              {samples.map((w) => <option key={w.id} value={w.id}>{w.id}: {w.title}</option>)}
            </select>
          </label>
          <div className="mqa-tk">
            <div className="mqa-tkh"><b>{p.title}</b><span className={`mqa-tag${p.by.startsWith('AI') ? ' is-brand' : ''}`}>{p.by}</span></div>
            {p.body}
          </div>
          <div className="mqa-runrow">
            <button type="button" className="mdt-btn" disabled={!res} onClick={() => setRes(null)}>{ICONS.reset}Reset</button>
            <button type="button" className="mdt-btn is-primary" disabled={api.left <= 0 || !rubricCount(cats)} onClick={run}>{ICONS.play}Run</button>
          </div>
          {api.left <= 0 ? <p className="mqa-errtxt mqa-small">No tickets left in your balance, so previews are paused.</p> : null}
          {rubricCount(cats) && total !== 100 ? <p className="mqa-help">Weights add up to {total}%, so the preview scales them to 100.</p> : null}
        </div>
        <div>
          {res ? <PreviewResultView res={res} /> : (
            <div className="mqa-emptyres">{ICONS.play}<span>{rubricCount(cats) ? `Pick a ${item} and select Run to see how your rubric scores it.` : 'Add a rubric to preview a score.'}</span></div>
          )}
        </div>
      </div>
    </Sheet>
  );
}

// ---- the builder ---------------------------------------------------------------------------------------
function RubricBuilder({ canEdit }: { canEdit: (area: Area) => boolean }) {
  const { scenario } = useMonitor();
  const api = useRubricStore(scenario);
  const { toast } = useMonitorUi();
  const { draft, edit, dirty, st } = api;
  const [sp, setSp] = useSearchParams();
  const area: Area = sp.get('area') === 'knowledge' ? 'knowledge' : 'tickets';
  const sub = area === 'tickets' && sp.get('tab') === 'scope' ? 'scope' : 'rubrics';
  const patch = (o: Record<string, string | null>) => setSp((g) => {
    const m = new URLSearchParams(g);
    Object.entries(o).forEach(([f, l]) => (l == null ? m.delete(f) : m.set(f, l)));
    return m;
  }, { replace: true });
  const cats = draft.areas[area];
  const editable = canEdit(area);
  const anyEdit = AREAS.some((o) => canEdit(o.id));
  const first = (list: RubricCategory[]) => (list[0] ? { [list[0].id]: true } : {});
  const [open, setOpen] = useState<Record<string, boolean>>(() => first(cats));
  const setWeight = (id: string, n: number) => edit((M) => {
    M.areas[area].forEach((F) => F.rubrics.forEach((L) => { if (L.id === id) L.weight = n; }));
  });
  const [ask, setAsk] = useState(false);
  const [preview, setPreview] = useState(false);
  const total = totalWeight(cats);
  const hasRubrics = AREAS.some((o) => rubricCount(draft.areas[o.id]) > 0);
  const doSave = () => {
    if (api.save()) {
      setAsk(false);
      setPreview(false);
    }
  };
  const areaName = AREAS.find((o) => o.id === area)!;
  return (
    <div className="mqa">
      <div className="mqa-hd">
        <h2 className="mpo-h1">Rubric builder</h2>
        {editable ? null : <span className="mqa-tag" title="Ask your functional manager or a Director to edit rubrics.">View only</span>}
        {anyEdit && dirty ? <span className="mqa-tag is-warn">Unsaved changes</span> : null}
        {anyEdit ? (
          <>
            <button type="button" className="mdt-btn" onClick={() => setAsk(true)} disabled={!hasRubrics || !editable} title={hasRubrics ? undefined : 'No rubrics to preview'}>{ICONS.eye}Preview before saving</button>
            <button type="button" className="mdt-btn is-primary" disabled={!dirty} onClick={doSave}>Save</button>
          </>
        ) : null}
      </div>
      <div className="mqa-tabs" role="tablist" aria-label="What is scored">
        {AREAS.map((o) => (
          <button type="button" key={o.id} role="tab" aria-selected={area === o.id} onClick={() => { patch({ area: o.id === 'tickets' ? null : o.id, tab: null }); setOpen(first(draft.areas[o.id])); }}>{o.n}</button>
        ))}
      </div>
      <div className="mqa-subbar">
        {area === 'tickets' ? (
          <div className="mqa-subtabs" role="tablist" aria-label="Section">
            {(['rubrics', 'scope'] as const).map((o) => (
              <button type="button" key={o} role="tab" aria-selected={sub === o} onClick={() => patch({ tab: o === 'scope' ? 'scope' : null })}>{o === 'scope' ? 'Data scope' : 'Rubrics'}</button>
            ))}
          </div>
        ) : null}
        <span className="mqa-grow" />
        {sub === 'rubrics' ? (
          <span className="mqa-hint">
            <span>Scored out of 5</span>
            {rubricCount(cats) ? (
              total === 100 ? <span className="mqa-tag is-ok">Weights total 100%</span> : (
                <span className="mqa-tag is-warn">Weights total {total}%{editable ? <button type="button" className="mqa-taglink" onClick={() => { edit((O) => scaleWeights(O.areas[area])); toast('Weights scaled to add up to 100%'); }}>Make 100%</button> : null}</span>
              )
            ) : null}
          </span>
        ) : null}
      </div>
      {editable ? null : (
        <p className="mqa-viewonly">{areaName.n} rubrics are view only for you. {area === 'knowledge' ? 'Ask a Director to change them.' : 'Ask your functional manager or a Director to edit rubrics.'}</p>
      )}
      {sub === 'scope' ? <ScopeEditor api={api} editable={editable} /> : (
        <>
          {st.mapHidden ? null : <ScoringMap onHide={api.hideMap} />}
          {cats.length ? (
            <div className="mqa-cats">
              {cats.map((o) => <Category key={o.id} cats={cats} c={o} open={!!open[o.id]} editable={editable} onToggle={() => setOpen((g) => ({ ...g, [o.id]: !g[o.id] }))} onWeight={setWeight} />)}
            </div>
          ) : <div className="mqa-empty mqa-card"><b>No categories</b></div>}
        </>
      )}
      {ask ? (
        <Modal title="Preview before saving?" onClose={() => setAsk(false)}>
          <div className="mqa-modal-open mqa-dlg">
            <p className="mqa-muted">Score a past {areaName.item} with your changes to check them. Each run uses 1 ticket from your balance.</p>
            <div className="mqa-acts">
              {dirty ? <button type="button" className="mdt-btn" onClick={doSave}>Save without preview</button> : <button type="button" className="mdt-btn" onClick={() => setAsk(false)}>Cancel</button>}
              <button type="button" className="mdt-btn is-primary" onClick={() => { setAsk(false); setPreview(true); }}>Preview</button>
            </div>
          </div>
        </Modal>
      ) : null}
      {preview ? <PreviewSheet api={api} area={area} onClose={() => setPreview(false)} onSave={doSave} /> : null}
    </div>
  );
}

const ROSTER: Record<string, { actor: string; name: string }> = {
  wc: { actor: 'wc', name: 'Employee Concierge' },
  tr: { actor: 'tr', name: 'Ticket Resolver' },
  sh: { actor: 'sh', name: 'Software Handler' },
  hh: { actor: 'hh', name: 'Hardware Handler' },
  kc: { actor: 'kc', name: 'Knowledge Curator' },
  'hu-tr': { actor: 'hu', name: 'Human with Ticket Resolver' },
  'hu-hh': { actor: 'hu', name: 'Human with Hardware Handler' },
};

/** The Performance tab's rubric builder. `embedded` drops the breadcrumb. */
export default function Rubrics({ embedded = false }: { embedded?: boolean }) {
  const [sp] = useSearchParams();
  const r = ROSTER[sp.get('worker') ?? ''] ?? ROSTER.wc;
  const back = sp.get('back') === 'worker' && r.actor !== 'hu';
  return (
    <div className="mpo-page mrb-page">
      {embedded ? null : (
        <nav aria-label="Breadcrumb" className="mpo-crumb">
          <Link to={BASE}>Performance</Link>
          {back ? <span><span aria-hidden="true">{'›'}</span><Link to={`${BASE}/worker/${r.actor}`}>{r.name}</Link></span> : null}
          <span><span aria-hidden="true">{'›'}</span><b>Rubric builder</b></span>
        </nav>
      )}
      <RubricBuilder canEdit={(area) => area !== 'knowledge'} />
    </div>
  );
}
