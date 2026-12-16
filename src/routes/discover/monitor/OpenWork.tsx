import { useRef, useState } from 'react';
import { HEAT_ROWS, STATUSES, openForRange, type HeatGroup, type OpenItem, type Scenario, type Snapshot } from './pulse';
import { SectionHead, Seg } from './liveParts';
import type { SheetSpec } from './WorkSheet';

const SLA_LABEL = { ok: 'On track', risk: 'At risk', breach: 'Breached' } as const;
const SLA_ORDER = { breach: 0, risk: 1, ok: 2 } as const;
const TIPS = {
  open: 'Tickets and service requests that are not resolved yet, wherever they are: with a Digital Worker, waiting for a Human approval, or with a Human.',
  risk: 'Open work items forecast to miss their SLA within 60 minutes unless someone acts.',
};

/** The build's `Kl`: the table the slider shows for a list of open work items. */
export function openSpec(title: string, desc: string, rows: OpenItem[]): SheetSpec {
  return {
    title, desc,
    chips: [['work items', rows.length], ['at risk', rows.filter((r) => r.sla === 'risk').length], ['breached', rows.filter((r) => r.sla === 'breach').length]],
    head: ['Work item', 'Subject', 'Held by', 'Status', 'Priority', 'SLA'],
    rows: [...rows].sort((a, b) => SLA_ORDER[a.sla] - SLA_ORDER[b.sla]).map((r) => [
      { text: r.id, node: <span className="num lp-muted">{r.id}</span> },
      r.subj, r.who, r.status, r.priority,
      { text: SLA_LABEL[r.sla], node: <span className={`lp-sla is-${r.sla}`}>{SLA_LABEL[r.sla]}</span> },
    ]),
  };
}

const GROUP_OPTIONS: { k: HeatGroup; lab: string }[] = [
  { k: 'worker', lab: 'Digital Worker' }, { k: 'priority', lab: 'Priority' }, { k: 'type', lab: 'Request type' },
];

/** Open work items: a heat map of how many sit in each status, grouped three ways. Every number opens the work items behind it. */
export function OpenWork({ snap, open, share, type, scenario = 'live' }: { scenario?: Scenario; snap: Snapshot; open: (spec: SheetSpec) => void; share: number; type: string }) {
  const [group, setGroup] = useState<HeatGroup>('worker');
  const items = openForRange(snap, share, type, scenario);
  const def = HEAT_ROWS[group];
  const rows = def.vals.map((v, pi) => {
    const mine = items.filter((item) => def.of(item) === v);
    return { v, pi, mine, cells: STATUSES.map((s) => mine.filter((item) => item.status === s)), risk: mine.filter((item) => item.sla === 'risk') };
  });
  const peak = Math.max(1, ...rows.flatMap((r) => r.cells.map((c) => c.length)));
  const heat = (n: number) => {
    const k = n / peak;
    return { background: `color-mix(in srgb, var(--color-fill-brand) ${Math.round(8 + k * 62)}%, var(--surface-card))`, color: k > 0.72 ? 'var(--color-text-inverse)' : 'var(--text-strong)' };
  };
  const atRisk = items.filter((item) => item.sla === 'risk');
  const lower = (s: string) => s.toLowerCase();

  // A cell whose count changed since the last tick flashes: green for more, grey for fewer.
  const state = useRef<{ snap: Snapshot | null; now: Record<string, number>; marks: Record<string, 'up' | 'dn'>; at: number }>({ snap: null, now: {}, marks: {}, at: 0 });
  const counts: Record<string, number> = {};
  rows.forEach((r) => {
    r.cells.forEach((c, j) => { counts[`${group}|${r.v}|${j}`] = c.length; });
    counts[`${group}|${r.v}|risk`] = r.risk.length;
  });
  if (state.current.snap !== snap) {
    const before = state.current.now;
    const marks: Record<string, 'up' | 'dn'> = {};
    if (state.current.snap) for (const key in counts) if (key in before && counts[key] !== before[key]) marks[key] = counts[key]! > before[key]! ? 'up' : 'dn';
    state.current = { snap, now: counts, marks, at: state.current.at + 1 };
  } else state.current.now = { ...state.current.now, ...counts };
  const flash = (key: string) => {
    const mark = state.current.marks[`${group}|${key}`];
    return mark ? <span key={`${key}-${state.current.at}`} className={`lv3-flash is-${mark}`} aria-hidden="true" /> : null;
  };

  return (
    <section className="lp-sec2" aria-labelledby="lp-open-h">
      <SectionHead id="lp-open-h" title="Open work items" note={<span className="lp-cnt num">{items.length}</span>}>
        <Seg label="Rows" value={group} options={GROUP_OPTIONS} onChange={setGroup} />
      </SectionHead>
      <div className="lp-ogrid">
        <div className="lv3-mxwrap">
          <table className="lv3-mx lp-omx">
            <colgroup>
              <col className="is-lab" />
              {STATUSES.map((s) => <col key={s} />)}
              <col />
              <col className="is-tot" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">{def.lab}</th>
                {STATUSES.map((s) => <th key={s} scope="col">{s}</th>)}
                <th scope="col" className="lp-th-risk">Risk of breach</th>
                <th scope="col">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.v}>
                  <th scope="row">
                    {group === 'priority' ? <span className="lv3-pri" style={{ background: `var(--lp-p${r.pi + 1})` }} aria-hidden="true" /> : null}
                    {r.v}
                  </th>
                  {r.cells.map((c, j) => (
                    <td key={j}>
                      {c.length ? (
                        <button
                          type="button"
                          className="lv3-cell lp-cellb num"
                          style={heat(c.length)}
                          onClick={() => open(openSpec(`${r.v} · ${STATUSES[j]}`, `Open work items where ${lower(def.lab)} is ${r.v} and the status is ${STATUSES[j]}.`, c))}
                          aria-label={`${r.v}, ${STATUSES[j]}: ${c.length} work items. Show them`}
                        >
                          {c.length}{flash(`${r.v}|${j}`)}
                        </button>
                      ) : <span className="lv3-cell is-zero">{'–'}{flash(`${r.v}|${j}`)}</span>}
                    </td>
                  ))}
                  <td>
                    {r.risk.length ? (
                      <button type="button" className="lv3-cell lp-cellb lp-cell-risk num" onClick={() => open(openSpec(`${r.v} · risk of SLA breach`, TIPS.risk, r.risk))} aria-label={`${r.v} at risk of breach: ${r.risk.length}. Show them`}>
                        {r.risk.length}{flash(`${r.v}|risk`)}
                      </button>
                    ) : <span className="lv3-cell is-zero">{'–'}{flash(`${r.v}|risk`)}</span>}
                  </td>
                  <td className="is-tot">
                    <button type="button" className="lp-tot num" onClick={() => open(openSpec(r.v, `All open work items where ${lower(def.lab)} is ${r.v}.`, r.mine))}>{r.mine.length}</button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                {STATUSES.map((s) => {
                  const list = items.filter((item) => item.status === s);
                  return <td key={s}><button type="button" className="lp-tot num" onClick={() => open(openSpec(s, `All open work items with the status ${s}.`, list))}>{list.length}</button></td>;
                })}
                <td><button type="button" className="lp-tot lp-tot-risk num" onClick={() => open(openSpec('Risk of SLA breach', TIPS.risk, atRisk))}>{atRisk.length}</button></td>
                <td className="is-tot"><button type="button" className="lp-tot num" onClick={() => open(openSpec('Open work items', TIPS.open, items))}>{items.length}</button></td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="lv3-mxfoot"><span className="lv3-scale"><span />Fewer to more work items. Amber is the risk of missing the SLA.</span></div>
      </div>
    </section>
  );
}
