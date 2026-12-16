import { useMemo, useRef, useState } from 'react';
import { WORKER_META } from '../shared';
import { useBands, saveBands, type Bands } from './bands';
import { Pager, PerfPortal, ScoreChip, TicketRow, WorkerChip, useDrawerFocus } from './bits';
import { BAND_INFO, BAND_ROWS, DEFAULT_BANDS, FLOW_NAMES, WORK_TABS } from './data';
import { usePerf, useRubricStore } from './hooks';
import {
  bandIndex,
  bandKey,
  bandName,
  bandSplit,
  categoriesFor,
  categoryName,
  categoryScores,
  flowTitle,
  flows,
  ft,
  groupScores,
  keyStep,
  parseRc,
  rcTickets,
  seedKey,
  ticketById,
  ticketBreakdown,
  ticketSummary,
  topicIdOf,
  totals,
  typeName,
  unscoredSamples,
  whyData,
  rcTickets as rcTicketList,
  type WorkerId,
} from './logic';

/* ---- Score bands (`Hke`, `Bke`) ------------------------------------------------------------------------------------- */

const round1 = (e: number) => Math.round(e * 10) / 10;
const pctOf = (e: number) => ((e - 1) / 4) * 100;

function NeedleRow({ name, v, edit, onChange }: { name: string; v: [number, number]; edit: boolean; onChange: (v: [number, number]) => void }) {
  const bar = useRef<HTMLDivElement>(null);
  const [lo, hi] = v;
  const move = (which: 0 | 1, to: number) => onChange(which === 0 ? [round1(Math.max(1, Math.min(to, hi - 0.1))), hi] : [lo, round1(Math.min(5, Math.max(to, lo + 0.1)))]);
  const valueAt = (clientX: number) => {
    const b = bar.current!.getBoundingClientRect();
    return round1(1 + Math.max(0, Math.min(1, (clientX - b.left) / b.width)) * 4);
  };
  const down = (ev: React.PointerEvent<HTMLSpanElement>) => {
    if (!edit) return;
    ev.preventDefault();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    ev.currentTarget.focus();
  };
  const moveEv = (which: 0 | 1) => (ev: React.PointerEvent<HTMLSpanElement>) => {
    if (ev.currentTarget.hasPointerCapture(ev.pointerId)) move(which, valueAt(ev.clientX));
  };
  const key = (which: 0 | 1) => (ev: React.KeyboardEvent<HTMLSpanElement>) => {
    const step = ({ ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1, PageDown: -0.5, PageUp: 0.5 } as Record<string, number>)[ev.key];
    if (!edit || (step === undefined && ev.key !== 'Home' && ev.key !== 'End')) return;
    ev.preventDefault();
    move(which, ev.key === 'Home' ? 1 : ev.key === 'End' ? 5 : v[which] + step);
  };
  const barDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (!edit || ev.target !== ev.currentTarget) return;
    const w = valueAt(ev.clientX);
    move(Math.abs(w - lo) <= Math.abs(w - hi) ? 0 : 1, w);
  };
  const needle = (which: 0 | 1) => (
    <span
      role="slider"
      tabIndex={edit ? 0 : -1}
      className="po-needle"
      style={{ left: `${pctOf(v[which])}%` }}
      aria-disabled={!edit || undefined}
      aria-label={`${name}: ${which ? `${BAND_INFO[2].n} from` : `${BAND_INFO[0].n} below`}`}
      aria-valuemin={1}
      aria-valuemax={5}
      aria-valuenow={v[which]}
      aria-valuetext={ft(v[which])}
      onPointerDown={down}
      onPointerMove={moveEv(which)}
      onKeyDown={key(which)}
    >
      <b className="num">{ft(v[which])}</b>
    </span>
  );
  return (
    <section className="po-brow">
      <div className="po-row">
        <b className="po-sp">{name}</b>
        {edit ? null : <span className="po-note">View only</span>}
      </div>
      <div ref={bar} className={`po-bbar${edit ? ' is-edit' : ''}`} onPointerDown={barDown}>
        <i className="is-warn" style={{ width: `${pctOf(lo)}%` }} />
        <i className="is-brand" style={{ left: `${pctOf(lo)}%`, width: `${pctOf(hi) - pctOf(lo)}%` }} />
        <i className="is-ok" style={{ left: `${pctOf(hi)}%`, right: 0 }} />
        {needle(0)}
        {needle(1)}
      </div>
      <div className="po-row po-note num" style={{ justifyContent: 'space-between' }}>
        <span>1</span>
        <span>5</span>
      </div>
    </section>
  );
}

export function BandsDrawer({ onClose }: { onClose: () => void }) {
  const current = useBands();
  const [draft, setDraft] = useState<Bands>(current);
  const ref = useDrawerFocus(onClose, []);
  return (
    <PerfPortal>
      <div className="po-scrim" onMouseDown={onClose} />
      <aside ref={ref as React.RefObject<HTMLElement>} tabIndex={-1} className="po-drawer" role="dialog" aria-modal="true" aria-label="Score bands">
        <div className="po-dh">
          <b className="po-sp">Score bands</b>
          <button type="button" className="perf-btn" onClick={onClose} aria-label="Close">
            {'✕'}
          </button>
        </div>
        <div className="po-db">
          <p className="po-note">Drag the two needles to set what each score means. Scores stay the same; only their colour changes.</p>
          <ul className="po-keys is-row">
            {BAND_INFO.map((l) => (
              <li key={l.n}>
                <i className={`is-${l.k}`} />
                {l.n}
              </li>
            ))}
          </ul>
          {BAND_ROWS.map((l) => (
            <NeedleRow key={l.id} name={l.name} v={draft[l.id]} edit onChange={(v) => setDraft({ ...draft, [l.id]: v })} />
          ))}
          <div className="po-row po-wrap">
            <button
              type="button"
              className="perf-btn is-primary"
              onClick={() => {
                saveBands(draft);
                onClose();
              }}
            >
              Save bands
            </button>
            <button type="button" className="perf-btn" onClick={() => setDraft({ ...DEFAULT_BANDS } as Bands)}>
              Reset
            </button>
          </div>
        </div>
      </aside>
    </PerfPortal>
  );
}

/* ---- "Why this score" (`Y1e`) ----------------------------------------------------------------------------------------- */

export function WhyDrawer() {
  const { sp, set, openTicket, kind, jobs, sc, withHuman } = usePerf();
  useBands();
  const param = sp.get('why') ?? '';
  const close = () => set({ why: undefined });
  const ref = useDrawerFocus(() => {
    if (!sp.get('tk')) close();
  }, [param]);
  const i = whyData(param, { jobs, sc, kind, withHuman });
  if (!i) return null;
  const list = [...i.tickets].sort((w, b) => Number(b.gate) - Number(w.gate) || Number(b.low) - Number(w.low) || w.s - b.s);
  const gates = list.filter((w) => w.gate).length;
  const drv = i.drivers.length > 1 ? i.drivers.map((w) => ({ ...w, imp: (w.v / (i.v || 1)) * (w.s - i.s) })).sort((w, b) => Math.abs(b.imp) - Math.abs(w.imp)).slice(0, 6) : [];
  const lift = drv.filter((w) => w.imp > 0).sort((w, b) => b.imp - w.imp)[0];
  const drag = drv.filter((w) => w.imp < 0).sort((w, b) => w.imp - b.imp)[0];
  const max = Math.max(0.01, ...drv.map((w) => Math.abs(w.imp)));
  const split = isNaN(i.s) ? null : bandSplit(i.s, i.v, i.t as string);
  const unscored = i.conf ? unscoredSamples(kind) : [];
  const bi = isNaN(i.s) ? 0 : bandIndex(i.s, i.t);
  const heading = i.conf ? i.title : `Why ${i.title} scores ${ft(i.s)}`;
  return (
    <PerfPortal>
      <div className="po-scrim" onMouseDown={close} />
      <aside ref={ref as React.RefObject<HTMLElement>} tabIndex={-1} className="po-drawer is-wide" role="dialog" aria-modal="true" aria-label={heading}>
        <div className="po-dh">
          <b className="po-sp">{heading}</b>
          <button type="button" className="perf-btn" onClick={close} aria-label="Close">
            {'✕'}
          </button>
        </div>
        <div className="po-db">
          {i.conf ? (
            <p className="po-why">Low-confidence items are scored but flagged for a person to check. Items that could not be scored are left out of every score until the scorer runs again.</p>
          ) : (
            <>
              <div className="po-why-hd">
                <span className="po-why-s num">
                  {ft(i.s)}
                  <small>/ 5</small>
                </span>
                <div className="po-col" style={{ gap: 4 }}>
                  <span className={`po-chip is-${BAND_INFO[bi].k}`}>
                    {BAND_INFO[bi].g} {BAND_INFO[bi].n}
                  </span>
                  <span className="po-note">
                    {i.v.toLocaleString()} items {'\xB7'} {i.t === 'incident' || i.t === 'request' || i.t === 'knowledge' ? `your ${typeName(i.t).toLowerCase()} bands` : 'average of your incident and request bands'}
                  </span>
                </div>
              </div>
              <p className="po-why">
                {ft(i.s)} is the average of {i.v.toLocaleString()} scored items. Each item is scored on its own against the rubric, then the scores are averaged.
                {lift ? ` ${lift.n} lifts it most (${ft(lift.s)}).` : ''}
                {drag ? ` ${drag.n} pulls it down most (${ft(drag.s)}).` : ''}
                {gates ? ` ${gates} ${gates === 1 ? 'item broke' : 'items broke'} a rule and scored 1.` : ''}
                {split ? ` ${split[2]} of ${split[0] + split[1] + split[2]} are ${BAND_INFO[2].n.toLowerCase()} and ${split[0]} ${split[0] === 1 ? 'needs' : 'need'} improvement.` : ''}
              </p>
              {split ? (
                <section>
                  <h3 className="po-h3">How the items spread across your bands</h3>
                  <div className="po-bsplit" role="img" aria-label={BAND_INFO.map((w, b) => `${w.n} ${split[b]}`).join(', ')}>
                    {split.map((w, b) =>
                      w ? (
                        <i key={b} className={`is-${BAND_INFO[b].k}`} style={{ flexGrow: w }}>
                          {w}
                        </i>
                      ) : null,
                    )}
                  </div>
                  <ul className="po-keys is-row">
                    {BAND_INFO.map((w, b) => (
                      <li key={w.n}>
                        <i className={`is-${w.k}`} />
                        {w.g} {w.n} {split[b]}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              {drv.length ? (
                <section>
                  <h3 className="po-h3">What moves the score</h3>
                  <p className="po-note">Each category&apos;s effect is its share of the items times how far it sits from {ft(i.s)}.</p>
                  <ul className="po-drv">
                    {drv.map((w) => (
                      <li key={w.id + w.t}>
                        <span>
                          {w.n}
                          <span className="po-note">
                            {' \xB7 '}
                            {typeName(w.t)}
                            {' \xB7 '}
                            {w.v} items
                          </span>
                        </span>
                        <span className="po-drv-bar">
                          <i className={w.imp >= 0 ? 'is-up' : 'is-down'} style={{ width: `${(Math.abs(w.imp) / max) * 50}%` }} />
                        </span>
                        <b className="num">
                          {w.imp >= 0 ? '+' : '−'}
                          {Math.abs(w.imp).toFixed(2)}
                        </b>
                        <ScoreChip s={w.s} t={w.t} />
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </>
          )}
          <section>
            <h3 className="po-h3">{i.conf ? 'Scored with low confidence' : 'Tickets behind the score'}</h3>
            <p className="po-note">{i.conf ? 'Check these and confirm or correct the score.' : `A sample of ${list.length} items, rule breaches and lowest scores first. Open one for every step.`}</p>
            <ul className="po-whyl">
              {list.slice(0, 12).map((w) => {
                const b = keyStep(w);
                const k = w.steps.indexOf(b);
                return (
                  <li key={w.id}>
                    <button type="button" className={`po-whyt${w.gate ? ' is-bad' : ''}`} onClick={() => openTicket(w.id, k)}>
                      <span className="po-whyt-h">
                        <b>{w.id}</b>
                        <span className="po-tk-topic">{w.topic}</span>
                        {w.low ? <span className="po-chip is-warn">Low confidence</span> : null}
                        <ScoreChip s={w.s} gate={w.gate} t={w.type} />
                      </span>
                      <span className="po-note">
                        {categoryName(topicIdOf(w))} {'\xB7'} {FLOW_NAMES[w.chain.p]} {'\xB7'} {w.steps.map((j) => WORKER_META[j.a as WorkerId].short).join(' → ')}
                      </span>
                      <span className="po-whyt-r">
                        <WorkerChip a={b.a} />
                        <span>{b.why}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
              {!list.length && !unscored.length ? <li className="po-muted">No sample tickets for this selection.</li> : null}
            </ul>
          </section>
          {unscored.length ? (
            <section>
              <h3 className="po-h3">Could not be scored</h3>
              <ul className="po-whyl">
                {unscored.map((w) => (
                  <li key={w.id}>
                    <div className="po-whyt is-fail">
                      <span className="po-whyt-h">
                        <b>{w.id}</b>
                        <span className="po-tk-topic">{w.topic}</span>
                        <span className="po-chip">Not scored</span>
                      </span>
                      <span className="po-note">{typeName(w.t)}</span>
                      <span className="po-whyt-r">
                        <span>{w.why}</span>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </aside>
    </PerfPortal>
  );
}

/* ---- Score by rubric category (`J1e`, `X1e`) ------------------------------------------------------------------------ */

function GroupTable({ groups, lists, cs }: { groups: ReturnType<typeof groupScores>; lists: Record<string, unknown[]>; cs: ReturnType<typeof categoryScores> }) {
  const total = groups.reduce((o, i) => o + i.v, 0) || 1;
  return (
    <section className="po-gsplit" aria-label="Score by group">
      <h4 className="po-cap">Score by group</h4>
      <div className="po-gscroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Group</th>
              <th scope="col" className="num">
                Tickets
              </th>
              <th scope="col">Overall</th>
              {cs.map((o) => (
                <th scope="col" key={o.c.id}>
                  {o.c.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((o) => {
              const n = Math.round((lists[cs[0]?.c.id]?.length ?? 0) * (o.v / total));
              return (
                <tr key={o.n}>
                  <th scope="row">{o.n}</th>
                  <td className="num">{n.toLocaleString()}</td>
                  <td>
                    <ScoreChip s={o.s} />
                  </td>
                  {o.cats.map((d) => (
                    <td key={d.c.id}>
                      <ScoreChip s={d.s} />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="po-note">Groups are the teams in this workspace. Each group&apos;s categories average back to its overall score.</p>
    </section>
  );
}

export function RubricDrawer() {
  const { sp, set, jobs, sc, kind, withHuman, visible } = usePerf();
  const raw = useRubricStore();
  const { cats, area } = categoriesFor(raw, kind);
  useBands();
  const rc = sp.get('rc') ?? '';
  const spec = parseRc(rc, kind);
  const { fl, wt, w, types } = spec;
  const scoped = w ? jobs.filter((L) => L.w === w) : jobs;
  const k = fl === null ? totals(scoped.filter((L) => types.includes(L.t)), sc) : flows(scoped, sc, withHuman, kind, wt === 'all' ? undefined : wt).find((L) => L.i === fl);
  const rows = k ? categoryScores(cats, k.s, seedKey(fl, wt, kind, w)) : [];
  const lowest = [...rows].sort((L, B) => L.s - B.s)[0]?.c.id;
  const [open, setOpen] = useState<string[]>([spec.cat ?? lowest ?? '']);
  const [byGroup, setByGroup] = useState(false);
  const lists = useMemo(
    () => Object.fromEntries(rows.map((L) => [L.c.id, rcTicketList(spec, cats, visible, L.c.id)])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rc, raw, kind],
  );
  const close = () => set({ rc: undefined });
  const ref = useDrawerFocus(() => {
    if (!sp.get('tk')) close();
  }, [rc]);
  if (!k || isNaN(k.s)) return null;
  const toggle = (id: string) => setOpen((B) => (B.includes(id) ? B.filter((q) => q !== id) : [...B, id]));
  const kindName = kind === 'knowledge' ? 'Knowledge' : WORK_TABS.find((L) => L.id === wt)!.n;
  const title = `${w ? `${WORKER_META[w as WorkerId].name} \xB7 ` : ''}${flowTitle(fl)}`;
  return (
    <PerfPortal>
      <div className="po-scrim" onMouseDown={close} />
      <aside ref={ref as React.RefObject<HTMLElement>} tabIndex={-1} className="po-drawer is-wide" role="dialog" aria-modal="true" aria-label={`${title}: score by rubric category`}>
        <div className="po-dh">
          <span className="po-sp po-col" style={{ gap: 0 }}>
            <b>{title}</b>
            <span className="po-note">{kindName}</span>
          </span>
          <button type="button" className="perf-btn" onClick={close} aria-label="Close">
            {'✕'}
          </button>
        </div>
        <div className="po-db">
          <div className="po-rsum">
            <p className="po-gscore num">
              <b>{ft(k.s)}</b>
              <small>/ 5</small>
              <em>{bandName(k.s)}</em>
            </p>
            <p className="po-note">
              {k.v.toLocaleString()} items, scored with your {area} rubric.
            </p>
          </div>
          <label className="po-gtoggle">
            <input type="checkbox" checked={byGroup} onChange={(L) => setByGroup(L.target.checked)} />
            Show score by group
          </label>
          {rows.map((L) => {
            const isOpen = open.includes(L.c.id);
            const q = lists[L.c.id] ?? [];
            return (
              <section key={L.c.id} className={`po-acc${isOpen ? ' is-open' : ''}`}>
                <button type="button" className="po-acc-h" aria-expanded={isOpen} aria-controls={`po-acc-${L.c.id}`} onClick={() => toggle(L.c.id)}>
                  <span className="po-chev-i" aria-hidden="true">
                    {'›'}
                  </span>
                  <b className="po-sp">{L.c.name}</b>
                  <em className="po-muted num">{L.w}%</em>
                  <ScoreChip s={L.s} />
                </button>
                {isOpen ? (
                  <div id={`po-acc-${L.c.id}`} className="po-acc-b">
                    <ul className="po-rlist">
                      {L.rs.map((z) => (
                        <li key={z.r.id}>
                          <b>{z.r.name}</b>
                          <em className="po-muted num">{z.r.weight}%</em>
                          <span className="po-track is-thin">
                            <i style={{ width: `${((z.s - 1) / 4) * 100}%` }} className={`is-${bandKey(z.s)}`} />
                          </span>
                          <ScoreChip s={z.s} />
                        </li>
                      ))}
                    </ul>
                    <h4 className="po-cap">Tickets, lowest first</h4>
                    {q.length ? (
                      <Pager
                        rows={q as ReturnType<typeof rcTickets>}
                        rowKey={(z) => z.t.id}
                        label={`${L.c.name} tickets`}
                        render={({ t: z, s: H }) => <TicketRow key={z.id} id={z.id} subject={z.topic} s={H} gate={z.gate} t={z.type} onOpen={() => set({ tk: z.id, tc: L.c.id })} />}
                      />
                    ) : (
                      <p className="po-muted">No sample tickets for this selection.</p>
                    )}
                  </div>
                ) : null}
              </section>
            );
          })}
          {byGroup ? <GroupTable groups={groupScores(cats, k.s, k.v, seedKey(fl, wt, kind, w))} lists={lists} cs={rows} /> : null}
        </div>
      </aside>
    </PerfPortal>
  );
}

/* ---- One ticket's reasoning (`U1e`) --------------------------------------------------------------------------------- */

export function TicketDrawer() {
  const { sp, set, visible, kind } = usePerf();
  const raw = useRubricStore();
  const i = ticketById(sp.get('tk') ?? '');
  const { cats } = categoriesFor(raw, i?.type === 'knowledge' ? 'knowledge' : 'tickets');
  useBands();
  const [open, setOpen] = useState<string[]>([]);
  const rc = sp.get('rc');
  const tc = sp.get('tc') ?? undefined;
  const back = () => set({ tk: undefined, tc: undefined });
  const closeAll = () => set({ tk: undefined, tc: undefined, rc: undefined });
  const ref = useDrawerFocus(() => (rc ? back : closeAll)(), [i?.id]);
  if (!i || !visible(i.chain)) return null;
  const g = ticketBreakdown(cats, i);
  const siblings = rc ? rcTickets(parseRc(rc, kind), cats, visible, tc).map((j) => j.t) : [];
  const at = siblings.findIndex((j) => j.id === i.id);
  const step = (j: number) => set({ tk: siblings[(at + j + siblings.length) % siblings.length].id });
  const toggle = (id: string) => setOpen((S) => (S.includes(id) ? S.filter((C) => C !== id) : [...S, id]));
  return (
    <PerfPortal>
      {rc ? null : <div className="po-scrim" onMouseDown={closeAll} />}
      <aside ref={ref as React.RefObject<HTMLElement>} tabIndex={-1} className="po-drawer is-wide" role="dialog" aria-modal="true" aria-label={`Ticket ${i.id}`}>
        <div className="po-dh">
          {rc ? (
            <button type="button" className="perf-btn" onClick={back}>
              {'‹'} Back
            </button>
          ) : null}
          <b className="po-sp">{i.id}</b>
          {siblings.length > 1 && at >= 0 ? (
            <>
              <span className="po-note num">
                {at + 1} of {siblings.length}
              </span>
              <button type="button" className="perf-btn" onClick={() => step(-1)} aria-label="Previous ticket">
                {'←'}
              </button>
              <button type="button" className="perf-btn" onClick={() => step(1)} aria-label="Next ticket">
                {'→'}
              </button>
            </>
          ) : null}
          <button type="button" className="perf-btn" onClick={closeAll} aria-label="Close">
            {'✕'}
          </button>
        </div>
        <div className="po-db">
          <div className="po-col" style={{ gap: 6 }}>
            <p className="po-gscore num">
              {i.gate ? (
                <b className="is-bad">Failed</b>
              ) : (
                <>
                  <b>{ft(g.s)}</b>
                  <small>/ 5</small>
                  <em>{bandName(g.s, i.type)}</em>
                </>
              )}
            </p>
            <b>{i.topic}</b>
            <span className="po-note">
              {typeName(i.type)} {'\xB7'} {FLOW_NAMES[i.chain.p]}
              {g.lowWhy && !i.gate ? ' \xB7 low confidence, worth a check' : ''}
            </span>
          </div>
          <div className="po-col" style={{ gap: 8 }}>
            <h3 className="po-cap">Reasoning</h3>
            <p className={`po-sumbox${i.gate ? ' is-bad' : ''}`}>{ticketSummary(g)}</p>
          </div>
          <div className="po-col" style={{ gap: 8 }}>
            <h3 className="po-cap">Score by category</h3>
            {g.cats.map((j) => {
              const isOpen = open.includes(j.c.id);
              return (
                <section key={j.c.id} className={`po-acc${isOpen ? ' is-open' : ''}`}>
                  <button type="button" className="po-acc-h" aria-expanded={isOpen} aria-controls={`po-tk-${j.c.id}`} onClick={() => toggle(j.c.id)}>
                    <span className="po-chev-i" aria-hidden="true">
                      {'›'}
                    </span>
                    <b className="po-sp">{j.c.name}</b>
                    <ScoreChip s={j.s} t={i.type} />
                  </button>
                  {isOpen ? (
                    <ul id={`po-tk-${j.c.id}`} className="po-acc-b po-rmin">
                      {j.rs.map((C) => (
                        <li key={C.r.id}>
                          <span className="po-row">
                            <b className="po-sp">{C.r.name}</b>
                            <ScoreChip s={C.s} t={i.type} />
                          </span>
                          <span className="po-rwhy">
                            <b>Reasoning</b>
                            <span className="po-note">{C.why}</span>
                          </span>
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
    </PerfPortal>
  );
}

/** The drawers the build's layout mounts for the Performance page, driven by `?why=`, `?rc=` and `?tk=`. */
export function PerformanceDrawers() {
  const { sp } = usePerf();
  return (
    <>
      {sp.get('why') ? <WhyDrawer /> : null}
      {sp.get('rc') ? <RubricDrawer key={sp.get('rc')} /> : null}
      {sp.get('tk') ? <TicketDrawer /> : null}
    </>
  );
}

