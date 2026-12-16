import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  aggregate, bandIndex, bandName, BAND_INFO, bandSpread, explainTicket, fmt, flowTitle, parseRc, pathRows, PATH_NAMES,
  rcSeed, reasoningSummary, scoreByGroup, sortedTicketsForWhy, spreadScore, ticketById, ticketCategory, ticketsForCategory, topicName, typeName, UNSCORED_SAMPLE,
  whyContent, worstStep, WORKERS, type Ticket, type WorkerId, type WorkType,
} from './model';
import { Avatar, Chip, Pager } from './parts';
import { useMonitor, useSavedCategories } from './store';

/** Portal root that carries the monitor's variables. */
export function Portal({ children }: { children: ReactNode }) {
  if (typeof document === 'undefined') return null;
  return createPortal(<div className="mdt">{children}</div>, document.body);
}

function useDialogFocus(onEscape: () => void, deps: unknown[]) {
  const ref = useRef<HTMLElement | null>(null);
  const esc = useRef(onEscape);
  esc.current = onEscape;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !new URLSearchParams(window.location.search).get('tk')) esc.current();
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/** Ticket drawer: the score by rubric category for one ticket (param tk). */
export function TicketDrawer() {
  const m = useMonitor();
  const { sp, set, visible, kind } = m;
  const t = ticketById(sp.get('tk') ?? '', m.scenario);
  const cats = useSavedCategories(t?.type === 'knowledge' ? 'knowledge' : 'tickets');
  const rc = sp.get('rc');
  const tc = sp.get('tc') ?? undefined;
  const [open, setOpen] = useState<string[]>([]);
  const closeTicket = () => set({ tk: undefined, tc: undefined });
  const closeAll = () => set({ tk: undefined, tc: undefined, rc: undefined });
  const ref = useDialogFocus(() => (rc ? closeTicket() : closeAll()), [t?.id]);
  useEffect(() => setOpen([]), [t?.id]);
  if (!t || !visible(t.chain)) return null;
  const g = explainTicket(cats, t);
  const list = rc ? ticketsForCategory(parseRc(rc, kind), cats, visible, tc, m.scenario).map((j) => j.t) : [];
  const w = list.findIndex((j) => j.id === t.id);
  const step = (j: number) => set({ tk: list[(w + j + list.length) % list.length].id });
  const toggle = (j: string) => setOpen((s) => (s.includes(j) ? s.filter((c) => c !== j) : [...s, j]));
  return (
    <Portal>
      {rc ? null : <div className="mpo-scrim" onMouseDown={closeAll} />}
      <aside ref={ref} tabIndex={-1} className="mpo-drawer is-wide" role="dialog" aria-modal="true" aria-label={`Ticket ${t.id}`}>
        <div className="mpo-dh">
          {rc ? <button type="button" className="mdt-btn" onClick={closeTicket}>{'‹'} Back</button> : null}
          <b className="mpo-sp">{t.id}</b>
          {list.length > 1 && w >= 0 ? (
            <>
              <span className="mpo-note num">{w + 1} of {list.length}</span>
              <button type="button" className="mdt-btn" onClick={() => step(-1)} aria-label="Previous ticket">{'←'}</button>
              <button type="button" className="mdt-btn" onClick={() => step(1)} aria-label="Next ticket">{'→'}</button>
            </>
          ) : null}
          <button type="button" className="mdt-btn" onClick={closeAll} aria-label="Close">{'✕'}</button>
        </div>
        <div className="mpo-db">
          <div className="mpo-col" style={{ gap: 6 }}>
            <p className="mpo-gscore num">
              {t.gate ? <b className="is-bad">Failed</b> : (<><b>{fmt(g.s)}</b><small>/ 5</small><em>{bandName(g.s, t.type)}</em></>)}
            </p>
            <b>{t.topic}</b>
            <span className="mpo-note">{typeName(t.type)} {'·'} {PATH_NAMES[t.chain.p]}{g.lowWhy && !t.gate ? ' · low confidence, worth a check' : ''}</span>
          </div>
          <div className="mpo-col" style={{ gap: 8 }}>
            <h3 className="mpo-cap">Reasoning</h3>
            <p className={`mpo-sumbox${t.gate ? ' is-bad' : ''}`}>{reasoningSummary(g)}</p>
          </div>
          <div className="mpo-col" style={{ gap: 8 }}>
            <h3 className="mpo-cap">Score by category</h3>
            {g.cats.map((c) => {
              const o = open.includes(c.c.id);
              return (
                <section key={c.c.id} className={`mpo-acc${o ? ' is-open' : ''}`}>
                  <button type="button" className="mpo-acc-h" aria-expanded={o} aria-controls={`mpo-tk-${c.c.id}`} onClick={() => toggle(c.c.id)}>
                    <span className="mpo-chev-i" aria-hidden="true">{'›'}</span>
                    <b className="mpo-sp">{c.c.name}</b>
                    <Chip s={c.s} t={t.type} />
                  </button>
                  {o ? (
                    <ul id={`mpo-tk-${c.c.id}`} className="mpo-acc-b mpo-rmin">
                      {c.rs.map((r) => (
                        <li key={r.r.id}>
                          <span className="mpo-row"><b className="mpo-sp">{r.r.name}</b><Chip s={r.s} t={t.type} /></span>
                          <span className="mpo-rwhy"><b>Reasoning</b><span className="mpo-note">{r.why}</span></span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              );
            })}
          </div>
        </div>
      </aside>
    </Portal>
  );
}

/** "Why does it score this" drawer (param why). */
export function WhyDrawer() {
  const m = useMonitor();
  const { sp, set, openTicket, kind, jobs, sc, withHuman } = m;
  const close = () => set({ why: undefined });
  const ref = useDialogFocus(close, [sp.get('why')]);
  const i = whyContent(sp.get('why') ?? '', { jobs, sc, kind, withHuman, scenario: m.scenario });
  if (!i) return null;
  const tickets = sortedTicketsForWhy(i.tickets);
  const gates = tickets.filter((w) => w.gate).length;
  const drivers = i.drivers.length > 1
    ? i.drivers.map((w) => ({ ...w, imp: (w.v / (i.v || 1)) * (w.s - i.s) })).sort((w, b) => Math.abs(b.imp) - Math.abs(w.imp)).slice(0, 6)
    : [];
  const lift = drivers.filter((w) => w.imp > 0).sort((w, b) => b.imp - w.imp)[0];
  const drag = drivers.filter((w) => w.imp < 0).sort((w, b) => w.imp - b.imp)[0];
  const maxImp = Math.max(0.01, ...drivers.map((w) => Math.abs(w.imp)));
  const spread = Number.isNaN(i.s) ? null : bandSpread(i.s, i.v, i.t);
  const unscored = i.conf ? UNSCORED_SAMPLE.filter((w) => (kind === 'knowledge' ? w.t === 'knowledge' : w.t !== 'knowledge')) : [];
  const title = i.conf ? i.title : `Why ${i.title} scores ${fmt(i.s)}`;
  return (
    <Portal>
      <div className="mpo-scrim" onMouseDown={close} />
      <aside ref={ref} tabIndex={-1} className="mpo-drawer is-wide" role="dialog" aria-modal="true" aria-label={title}>
        <div className="mpo-dh">
          <b className="mpo-sp">{title}</b>
          <button type="button" className="mdt-btn" onClick={close} aria-label="Close">{'✕'}</button>
        </div>
        <div className="mpo-db">
          {i.conf ? (
            <p className="mpo-why">Low-confidence items are scored but flagged for a person to check. Items that could not be scored are left out of every score until the scorer runs again.</p>
          ) : (
            <>
              <div className="mpo-why-hd">
                <span className="mpo-why-s num">{fmt(i.s)}<small>/ 5</small></span>
                <div className="mpo-col" style={{ gap: 4 }}>
                  <span className={`mpo-chip is-${BAND_INFO[bandIndex(i.s, i.t)].k}`}>{BAND_INFO[bandIndex(i.s, i.t)].g} {BAND_INFO[bandIndex(i.s, i.t)].n}</span>
                  <span className="mpo-note">
                    {i.v.toLocaleString()} items {'·'} {i.t === 'incident' || i.t === 'request' || i.t === 'knowledge' ? `your ${typeName(i.t).toLowerCase()} bands` : 'average of your incident and request bands'}
                  </span>
                </div>
              </div>
              <p className="mpo-why">
                {fmt(i.s)} is the average of {i.v.toLocaleString()} scored items. Each item is scored on its own against the rubric, then the scores are averaged.
                {lift ? ` ${lift.n} lifts it most (${fmt(lift.s)}).` : ''}
                {drag ? ` ${drag.n} pulls it down most (${fmt(drag.s)}).` : ''}
                {gates ? ` ${gates} ${gates === 1 ? 'item broke' : 'items broke'} a rule and scored 1.` : ''}
                {spread ? ` ${spread[2]} of ${spread[0] + spread[1] + spread[2]} are ${BAND_INFO[2].n.toLowerCase()} and ${spread[0]} ${spread[0] === 1 ? 'needs' : 'need'} improvement.` : ''}
              </p>
              {spread ? (
                <section>
                  <h3 className="mpo-h3">How the items spread across your bands</h3>
                  <div className="mpo-bsplit" role="img" aria-label={BAND_INFO.map((w, b) => `${w.n} ${spread[b]}`).join(', ')}>
                    {spread.map((w, b) => (w ? <i key={b} className={`is-${BAND_INFO[b].k}`} style={{ flexGrow: w }}>{w}</i> : null))}
                  </div>
                  <ul className="mpo-keys is-row">
                    {BAND_INFO.map((w, b) => <li key={w.n}><i className={`is-${w.k}`} />{w.g} {w.n} {spread[b]}</li>)}
                  </ul>
                </section>
              ) : null}
              {drivers.length ? (
                <section>
                  <h3 className="mpo-h3">What moves the score</h3>
                  <p className="mpo-note">Each category&apos;s effect is its share of the items times how far it sits from {fmt(i.s)}.</p>
                  <ul className="mpo-drv">
                    {drivers.map((w) => (
                      <li key={w.id + w.t}>
                        <span>{w.n}<span className="mpo-note"> {'·'} {typeName(w.t)} {'·'} {w.v} items</span></span>
                        <span className="mpo-drv-bar"><i className={w.imp >= 0 ? 'is-up' : 'is-down'} style={{ width: `${(Math.abs(w.imp) / maxImp) * 50}%` }} /></span>
                        <b className="num">{w.imp >= 0 ? '+' : '−'}{Math.abs(w.imp).toFixed(2)}</b>
                        <Chip s={w.s} t={w.t} />
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </>
          )}
          <section>
            <h3 className="mpo-h3">{i.conf ? 'Scored with low confidence' : 'Tickets behind the score'}</h3>
            <p className="mpo-note">{i.conf ? 'Check these and confirm or correct the score.' : `A sample of ${tickets.length} items, rule breaches and lowest scores first. Open one for every step.`}</p>
            <ul className="mpo-whyl">
              {tickets.slice(0, 12).map((w) => {
                const b = worstStep(w);
                const k = w.steps.indexOf(b);
                return (
                  <li key={w.id}>
                    <button type="button" className={`mpo-whyt${w.gate ? ' is-bad' : ''}`} onClick={() => openTicket(w.id, k)}>
                      <span className="mpo-whyt-h">
                        <b>{w.id}</b>
                        <span className="mpo-tk-topic">{w.topic}</span>
                        {w.low ? <span className="mpo-chip is-warn">Low confidence</span> : null}
                        <Chip s={w.s} gate={w.gate} t={w.type} />
                      </span>
                      <span className="mpo-note">{topicName(ticketCategory(w))} {'·'} {PATH_NAMES[w.chain.p]} {'·'} {w.steps.map((j) => WORKERS[j.a].short).join(' → ')}</span>
                      <span className="mpo-whyt-r"><Avatar a={b.a} /><span>{b.why}</span></span>
                    </button>
                  </li>
                );
              })}
              {!tickets.length && !unscored.length ? <li className="mpo-muted">No sample tickets for this selection.</li> : null}
            </ul>
          </section>
          {unscored.length ? (
            <section>
              <h3 className="mpo-h3">Could not be scored</h3>
              <ul className="mpo-whyl">
                {unscored.map((w) => (
                  <li key={w.id}>
                    <div className="mpo-whyt is-fail">
                      <span className="mpo-whyt-h"><b>{w.id}</b><span className="mpo-tk-topic">{w.topic}</span><span className="mpo-chip">Not scored</span></span>
                      <span className="mpo-note">{typeName(w.t)}</span>
                      <span className="mpo-whyt-r"><span>{w.why}</span></span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </aside>
    </Portal>
  );
}

/** Score by rubric category for a slice of work (param rc). */
export function CategoryDrawer() {
  const m = useMonitor();
  const { sp, set, jobs, sc, kind, withHuman, visible } = m;
  const rc = sp.get('rc') ?? '';
  const cats = useSavedCategories(kind);
  const p = parseRc(rc, kind);
  const { fl, wt, w, types } = p;
  const b = w ? jobs.filter((l) => l.w === w) : jobs;
  const k = fl === null ? aggregate(b.filter((l) => types.includes(l.t)), sc) : pathRows(b, sc, withHuman, kind, wt === 'all' ? undefined : (wt as WorkType), m.scenario).find((l) => l.i === fl);
  const seed = rcSeed(fl, wt, kind, w);
  const j = useMemo(() => (k ? spreadScore(cats, k.s, seed) : []), [k, cats, seed]);
  const lowest = [...j].sort((l, q) => l.s - q.s)[0]?.c.id;
  const [open, setOpen] = useState<string[]>([p.cat ?? lowest ?? '']);
  const [byGroup, setByGroup] = useState(false);
  const lists = useMemo(
    () => Object.fromEntries(j.map((l) => [l.c.id, ticketsForCategory(p, cats, visible, l.c.id, m.scenario)])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rc, cats, m.scenario],
  );
  const close = () => set({ rc: undefined });
  const ref = useDialogFocus(close, [rc]);
  if (!k || Number.isNaN(k.s)) return null;
  const toggle = (id: string) => setOpen((s) => (s.includes(id) ? s.filter((c) => c !== id) : [...s, id]));
  const area = kind === 'knowledge' ? 'Knowledge' : ({ all: 'All requester work', incident: 'Incidents', request: 'Service requests', conversation: 'Conversations' } as Record<string, string>)[wt];
  const head = `${w ? `${WORKERS[w as WorkerId].name} · ` : ''}${flowTitle(fl)}`;
  const areaName = kind === 'knowledge' ? 'Knowledge' : 'Tickets';
  return (
    <Portal>
      <div className="mpo-scrim" onMouseDown={close} />
      <aside ref={ref} tabIndex={-1} className="mpo-drawer is-wide" role="dialog" aria-modal="true" aria-label={`${head}: score by rubric category`}>
        <div className="mpo-dh">
          <span className="mpo-sp mpo-col" style={{ gap: 0 }}><b>{head}</b><span className="mpo-note">{area}</span></span>
          <button type="button" className="mdt-btn" onClick={close} aria-label="Close">{'✕'}</button>
        </div>
        <div className="mpo-db">
          <div className="mpo-rsum">
            <p className="mpo-gscore num"><b>{fmt(k.s)}</b><small>/ 5</small><em>{bandName(k.s)}</em></p>
            <p className="mpo-note">{k.v.toLocaleString()} items, scored with your {areaName} rubric.</p>
          </div>
          <label className="mpo-gtoggle">
            <input type="checkbox" checked={byGroup} onChange={(e) => setByGroup(e.target.checked)} />
            Show score by group
          </label>
          {j.map((l) => {
            const o = open.includes(l.c.id);
            const q = lists[l.c.id] ?? [];
            return (
              <section key={l.c.id} className={`mpo-acc${o ? ' is-open' : ''}`}>
                <button type="button" className="mpo-acc-h" aria-expanded={o} aria-controls={`mpo-acc-${l.c.id}`} onClick={() => toggle(l.c.id)}>
                  <span className="mpo-chev-i" aria-hidden="true">{'›'}</span>
                  <b className="mpo-sp">{l.c.name}</b>
                  <em className="mpo-muted num">{l.w}%</em>
                  <Chip s={l.s} />
                </button>
                {o ? (
                  <div id={`mpo-acc-${l.c.id}`} className="mpo-acc-b">
                    <ul className="mpo-rlist">
                      {l.rs.map((z) => (
                        <li key={z.r.id}>
                          <b>{z.r.name}</b>
                          <em className="mpo-muted num">{z.r.weight}%</em>
                          <span className="mpo-track is-thin"><i style={{ width: `${((z.s - 1) / 4) * 100}%` }} className={`is-${BAND_INFO[bandIndex(z.s)].k}`} /></span>
                          <Chip s={z.s} />
                        </li>
                      ))}
                    </ul>
                    <h4 className="mpo-cap">Tickets, lowest first</h4>
                    {q.length ? (
                      <Pager
                        rows={q}
                        rowKey={(z) => z.t.id}
                        label={`${l.c.name} tickets`}
                        render={({ t: z, s: h }) => <TicketRow key={z.id} t={z} s={h} onOpen={() => set({ tk: z.id, tc: l.c.id })} />}
                      />
                    ) : <p className="mpo-muted">No sample tickets for this selection.</p>}
                  </div>
                ) : null}
              </section>
            );
          })}
          {byGroup ? <GroupSplit groups={scoreByGroup(cats, k.s, k.v, seed)} lists={lists} first={j[0]?.c.id} cats={j} /> : null}
        </div>
      </aside>
    </Portal>
  );
}

function TicketRow({ t, s, onOpen }: { t: Ticket; s: number; onOpen: () => void }) {
  return (
    <button type="button" className="mpo-tkm" onClick={onOpen} aria-label={`${t.id}, ${t.topic}, ${t.gate ? 'failed' : fmt(s)}. Open ticket`}>
      <span className="mpo-tkm-nm"><b>{t.topic}</b><span>{t.id}</span></span>
      {t.gate ? <span className="mpo-chip is-bad">Failed</span> : <span className={`mpo-tkm-s num is-${BAND_INFO[bandIndex(s, t.type)].k}`}>{fmt(s)}</span>}
      <span aria-hidden="true" className="mpo-muted">{'›'}</span>
    </button>
  );
}

function GroupSplit({ groups, lists, first, cats }: { groups: ReturnType<typeof scoreByGroup>; lists: Record<string, unknown[]>; first?: string; cats: { c: { id: string; name: string } }[] }) {
  const r = groups.reduce((o, i) => o + i.v, 0) || 1;
  return (
    <section className="mpo-gsplit" aria-label="Score by group">
      <h4 className="mpo-cap">Score by group</h4>
      <div className="mpo-gscroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Group</th><th scope="col" className="num">Tickets</th><th scope="col">Overall</th>
              {cats.map((o) => <th key={o.c.id} scope="col">{o.c.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {groups.map((o) => {
              const n = Math.round(((first ? lists[first]?.length : 0) ?? 0) * (o.v / r));
              return (
                <tr key={o.n}>
                  <th scope="row">{o.n}</th>
                  <td className="num">{n.toLocaleString()}</td>
                  <td><Chip s={o.s} /></td>
                  {o.cats.map((d) => <td key={d.c.id}><Chip s={d.s} /></td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mpo-note">Groups are the teams in this workspace. Each group&apos;s categories average back to its overall score.</p>
    </section>
  );
}

/** All the drawers the URL asks for. */
export function MonitorDrawers() {
  const { sp } = useMonitor();
  return (
    <>
      {sp.get('why') ? <WhyDrawer /> : null}
      {sp.get('rc') ? <CategoryDrawer key={sp.get('rc')} /> : null}
      {sp.get('tk') ? <TicketDrawer /> : null}
    </>
  );
}
