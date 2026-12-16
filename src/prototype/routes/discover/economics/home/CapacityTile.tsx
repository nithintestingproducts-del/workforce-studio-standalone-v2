import { useState } from 'react';
import { Icon, Modal, TextButton } from '@freshworks/dew-components';
import { Delta, DeltaText } from '../../../../components/ui';
import { num } from '../../../../lib/roi/format';
import { PERIODS } from '../../../../lib/roi/periods';
import type { SpecView } from '../../../../lib/economics/spec';
import type { Drill } from '../../../../lib/economics/records';
import type { Capacity } from '../../../../lib/economics/detailKit';
import { AnimatedNumber } from '../../../onboarding/shell/AnimatedNumber';
import { CapacityInfo, InfoPopover } from '../InfoPopover';
import { drillProps } from '../drill/store';

/**
 * EXAMPLE DATA. The model has item counts per path but no hours per path, and no Agent Concierge. These weights are the
 * agreed reference at 7 days (118 hrs resolved, 20 hrs assisted on tickets, 15 hrs support work); the hours that are not
 * "resolved" are scaled across them so the parts always add up to the total. Agent Concierge and Knowledge Curator are the
 * ambient Digits: they are Support work, which sits beside Tickets, not inside it.
 */
const W_ALONE = { deflected: 61, auto: 57 };
const W_REST = { assisted: 14, routed: 6, concierge: 9, curator: 6 };
const REF_HOURS = 153;
/** Agent Concierge's share of every bar in Capacity created over time: the same 9 of 153 hrs the card shows. */
export const AGENT_CONCIERGE_SHARE = W_REST.concierge / REF_HOURS;
const REF_SUPPORT = { requests: 64, articles: 18 };

/** Split a whole number across weights so the parts add up exactly (largest remainder). */
function split(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (total * w) / sum);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((r, i) => ({ i, f: r - Math.floor(r) })).sort((a, b) => b.f - a.f).forEach(({ i }) => { if (left-- > 0) out[i] += 1; });
  return out;
}

function Info({ label, title, children }: { label: string; title: string; children: string }) {
  return <InfoPopover label={label} title={title} mode="hover"><p>{children}</p></InfoPopover>;
}

const Person = () => (
  <Icon name="LeftNavBar/UserSelected" size="md" color="currentColor" />
);

/** "vs previous 7 days": the change is always against the period right before this one. */
const against = (compare: string) => compare.replace('vs the', 'vs previous').replace(/ before$/, '');

type Path = { id: string; label: string; unit: string; count: number; hrs: number; drill: Drill; info?: { title: string; text: string } };
type Part = { id: string; tone: string; title: string; hrs: number; count?: number; unit?: string; paths?: Path[] };

/**
 * Capacity created, for all Digits, in one card kept deliberately light: a two-slice donut with the total inside and its change
 * under it, the hours as Digit FTEs, and the two groups (Digits that resolve tickets, Digits that support agents). Everything
 * else, the paths inside each group and the counts behind them, is one click away in the See details modal.
 */
export function CapacityTile({ v }: { v: SpecView }) {
  const [hover, setHover] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const total = Math.round(v.crew.hours);
  const alone = Math.round(v.digitsAlone.hours);
  const rest = total - alone;
  const scale = total / REF_HOURS;
  const [hAss, hRou, hCon, hCur] = split(rest, [W_REST.assisted, W_REST.routed, W_REST.concierge, W_REST.curator]);
  const [hDef, hAuto] = split(alone, [W_ALONE.deflected, W_ALONE.auto]);
  const assistedHrs = hAss + hRou;
  const { assisted: nAss, routed: nRou } = v.human;

  const tickets: Part[] = [
    {
      id: 'resolved', tone: 'auto', title: 'Resolved by Digits', hrs: alone,
      paths: [
        { id: 'deflected', label: 'Deflected', unit: 'conversations', count: v.flow.deflected, hrs: hDef, drill: { flow: 'deflected' }, info: { title: 'Deflected', text: 'A conversation a Digit answered fully, so no ticket was created.' } },
        { id: 'auto', label: 'Resolved autonomously', unit: 'tickets', count: v.flow.auto, hrs: hAuto, drill: { flow: 'auto' }, info: { title: 'Resolved autonomously', text: 'A ticket a Digit resolved from start to finish with no person involved.' } },
      ],
    },
    {
      id: 'assisted', tone: 'deflected', title: 'Assisted by Digits', hrs: assistedHrs,
      paths: [
        { id: 'human-assisted', label: 'Human assisted', unit: 'tickets', count: nAss, hrs: hAss, drill: { flow: 'handover' } },
        { id: 'routed', label: 'Routed to human', unit: 'tickets', count: nRou, hrs: hRou, drill: { flow: 'handover' } },
      ],
    },
  ];
  const support: Part[] = [
    { id: 'concierge', tone: 'support', title: 'Agent Concierge', hrs: hCon, count: Math.round(REF_SUPPORT.requests * scale), unit: 'requests' },
    { id: 'curator', tone: 'support2', title: 'Knowledge Curator', hrs: hCur, count: Math.round(REF_SUPPORT.articles * scale), unit: 'articles' },
  ];
  const groups = [
    { id: 'tickets', tone: 'auto', title: 'Digits that resolve tickets', hrs: alone + assistedHrs, parts: tickets },
    { id: 'support', tone: 'support', title: 'Digits that support agents', hrs: hCon + hCur, parts: support },
  ];

  const R = 78;
  const C = 2 * Math.PI * R;
  const GAP = 3;
  const sum = Math.max(1, groups.reduce((t, g) => t + g.hrs, 0));
  let offset = 0;
  const arcs = groups.map((g) => {
    const len = Math.max(1.5, (g.hrs / sum) * C - GAP);
    const arc = { ...g, len, offset };
    offset += (g.hrs / sum) * C;
    return arc;
  });
  const hoverClass = (id: string) => (hover ? (hover === id ? ' is-hot' : ' is-dim') : '');
  const compare = against(PERIODS[v.crew.period].compare);

  // In the modal, a count opens its items. The details modal closes first, so the two never stack.
  const pathLine = (r: Path) => {
    const dp = drillProps(`Capacity created: ${r.label}`, r.drill);
    const go = () => { setOpen(false); dp.onClick?.(); };
    return (
      <li key={r.id} className="is-sub">
        <span className="vh-dd-n">{r.label}</span>
        <span {...dp} onClick={go} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }} className={`vh-dd-c num${dp.className ? ` ${dp.className}` : ''}`}>{num(r.count)} {r.unit}</span>
        <b className="vh-dd-h num">{num(r.hrs)} hrs</b>
      </li>
    );
  };

  return (
    <article className="eco-kpi eco-worktile vh-cap is-simple">
      <header className="eco-kpi-head">
        <h3 className="ui-card-title">Capacity created</h3>
        <CapacityInfo />
      </header>

      <div className="vh-cap-body">
        <div className="vh-donut-col">
          <div className="vh-donut" role="img" aria-label={`${num(total)} hours: ${groups.map((g) => `${g.title} ${num(g.hrs)}`).join(', ')}`}>
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <circle className="vh-donut-track" cx="100" cy="100" r={R} />
              {arcs.map((a) => (
                <circle key={a.id} className={`vh-donut-seg is-${a.tone}${hoverClass(a.id)}`} cx="100" cy="100" r={R}
                  strokeDasharray={`${a.len.toFixed(1)} ${(C - a.len).toFixed(1)}`} strokeDashoffset={(-a.offset).toFixed(1)}
                  onMouseEnter={() => setHover(a.id)} onMouseLeave={() => setHover(null)}>
                  <title>{a.title}: {num(a.hrs)} hrs</title>
                </circle>
              ))}
            </svg>
            <div className="vh-donut-mid">
              <span className="vh-donut-hrs"><b className="num"><AnimatedNumber value={v.crew.hours} format={num} /></b><span>hrs</span></span>
            </div>
          </div>
          <Delta change={v.crew.deltaPct} unit="pct" signed={false} label={compare} />
        </div>

        <span className="vh-pipe" aria-hidden="true" />

        <div className="vh-cap-side">
          <div className="vh-fte">
            <span className="vh-fte-p"><Person /></span>
            <span className="vh-fte-text">
              <span><span className="vh-fte-eq num">{num(total)} hrs is equal to</span> <b className="num">{v.fte.toFixed(1)}</b> Digit FTEs<Info label="What Digit FTEs means" title="Digit FTEs">{`About ${num(Math.max(1, Math.round(v.fte)))} ${Math.round(v.fte) === 1 ? 'person' : 'people'} working full time. Based on 40 hrs/week (2,080 hrs/year), scaled to your selected dates.`}</Info></span>
            </span>
          </div>

          <ul className="vh-sum">
            {groups.map((g) => (
              <li key={g.id} className={hoverClass(g.id).trim()} onMouseEnter={() => setHover(g.id)} onMouseLeave={() => setHover(null)}>
                <span className="vh-pl"><i className={`eco-dot is-${g.tone}`} />{g.title}</span>
                <b className="num">{num(g.hrs)} hrs</b>
              </li>
            ))}
          </ul>

          <TextButton variant="link" size="mini" type="button" className="vh-see" onClick={() => setOpen(true)}>See details</TextButton>
        </div>
      </div>

      <Modal open={open} onOpenChange={setOpen}>
        <Modal.Content size="md" placement="center" containerClassNames="proto vh-cap-dialog">
          <Modal.Header title="Capacity created" description={`${PERIODS[v.crew.period].label} · ${num(total)} hrs · ${v.fte.toFixed(1)} Digit FTEs`} />
          <Modal.Body>
            <div className="vh-dd">
              {groups.map((g) => (
                <section key={g.id} className="vh-dd-g" aria-label={g.title}>
                  <div className="vh-dd-top"><b>{g.title}</b><span className="vh-dd-tot num">{num(g.hrs)}<small>hrs</small></span></div>
                  <div className="vh-dd-split" aria-hidden="true">
                    {g.parts.map((p) => <i key={p.id} className={`is-${p.tone}`} style={{ flexGrow: p.hrs }} />)}
                  </div>
                  <ul className="vh-dd-rows">
                    {g.parts.flatMap((p) => [
                      <li key={p.id}>
                        <span className="vh-dd-n"><i className={`eco-dot is-${p.tone}`} />{p.title}</span>
                        <span className="vh-dd-c num">{p.count !== undefined ? `${num(p.count)} ${p.unit}` : ''}</span>
                        <b className="vh-dd-h num">{num(p.hrs)} hrs</b>
                      </li>,
                      ...(p.paths ? p.paths.map(pathLine) : []),
                    ])}
                  </ul>
                </section>
              ))}
            </div>
          </Modal.Body>
          <Modal.Footer>
            <TextButton variant="secondary" type="button" onClick={() => setOpen(false)}>Close</TextButton>
          </Modal.Footer>
        </Modal.Content>
      </Modal>
    </article>
  );
}

/**
 * One worker's Capacity created, in the same card as the Value page: a donut with the total and its change, Digit FTEs,
 * and the worker's parts as rows that open to their paths. It leaves out the "About N people" line.
 */
export function WorkerCapacityTile({ c, compare }: { c: Capacity; compare: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const R = 78;
  const C = 2 * Math.PI * R;
  const GAP = 3;
  const sum = Math.max(1, c.groups.reduce((t, g) => t + g.hrs, 0));
  let offset = 0;
  const arcs = c.groups.map((g) => {
    const len = Math.max(1.5, (g.hrs / sum) * C - GAP);
    const arc = { id: g.id, tone: g.tone, title: g.title, hrs: g.hrs, len, offset };
    offset += (g.hrs / sum) * C;
    return arc;
  });
  const hoverClass = (id: string) => (hover ? (hover === id ? ' is-hot' : ' is-dim') : '');
  return (
    <article className="eco-kpi eco-worktile vh-cap">
      <header className="eco-kpi-head">
        <h3 className="ui-card-title">Capacity created</h3>
        <CapacityInfo />
      </header>
      <div className="vh-cap-body">
        <div className="vh-donut" role="img" aria-label={`${num(c.hours)} hours: ${c.groups.map((g) => `${g.title} ${num(g.hrs)}`).join(', ')}`}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle className="vh-donut-track" cx="100" cy="100" r={R} />
            {arcs.map((a) => (
              <circle key={a.id} className={`vh-donut-seg is-${a.tone}${hoverClass(a.id)}`} cx="100" cy="100" r={R}
                strokeDasharray={`${a.len.toFixed(1)} ${(C - a.len).toFixed(1)}`} strokeDashoffset={(-a.offset).toFixed(1)}
                onMouseEnter={() => setHover(a.id)} onMouseLeave={() => setHover(null)}>
                <title>{a.title}: {num(a.hrs)} hrs</title>
              </circle>
            ))}
          </svg>
          <div className="vh-donut-mid">
            <span className="vh-donut-hrs"><b className="num"><AnimatedNumber value={c.hours} format={num} /></b><span>hrs</span></span>
            <Delta change={c.deltaPct} unit="pct" compact />
            <small>{against(compare)}</small>
          </div>
        </div>
        <span className="vh-pipe" aria-hidden="true" />
        <div className="vh-cap-side">
          <div className="vh-fte">
            <span className="vh-fte-p"><Person /></span>
            <span className="vh-fte-text">
              <span><span className="vh-fte-eq num">{num(c.hours)} hrs is equal to</span> <b className="num">{c.fte.toFixed(1)}</b> Digit FTEs<Info label="What Digit FTEs means" title="Digit FTEs">{`About ${num(Math.max(1, Math.round(c.fte)))} ${Math.round(c.fte) === 1 ? 'person' : 'people'} working full time. Based on 40 hrs/week (2,080 hrs/year), scaled to your selected dates.`}</Info></span>
            </span>
          </div>
          <div className="vh-groups">
            {c.groups.map((g) => {
              const head = (
                <>
                  <span className="eco-wrow-chev" aria-hidden="true" />
                  <span className="vh-gn"><i className={`eco-dot is-${g.tone}`} />{g.title}</span>
                  <span className="vh-pv">{g.items ? <span className="vh-ct num">{num(g.items)} items</span> : null}<b className="vh-ghrs num">{num(g.hrs)} hrs</b></span>
                </>
              );
              const line = (r: NonNullable<typeof g.rows>[number]) => {
                const dp = r.drill ? drillProps(`Capacity created: ${r.label}`, r.drill) : null;
                return (
                  <li key={r.label}>
                    <span className="vh-pl">{r.label}</span>
                    <span className="vh-pv">
                      {r.count !== undefined ? <span {...(dp ?? {})} className={`vh-ct num${dp?.className ? ` ${dp.className}` : ''}`}>{num(r.count)}{r.unit ? ` ${r.unit}` : ''}</span> : null}
                      <b className="num">{num(r.hrs)} hrs</b>
                    </span>
                  </li>
                );
              };
              return g.rows ? (
                <details key={g.id} className={`vh-g is-${g.id}${hoverClass(g.id)}`} onMouseEnter={() => setHover(g.id)} onMouseLeave={() => setHover(null)}>
                  <summary>{head}</summary>
                  <ul className="vh-paths">{g.rows.map(line)}</ul>
                </details>
              ) : (
                <div key={g.id} className={`vh-g vh-g-flat is-${g.id}${hoverClass(g.id)}`} onMouseEnter={() => setHover(g.id)} onMouseLeave={() => setHover(null)}>
                  <div className="vh-g-row">{head}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * Capacity created and Digit FTEs as one card, because they are the same measure in two units. The hours sit on the left; on the
 * right the same hours as full-time people, drawn as people so "1.3 FTEs" reads as one person and a bit more.
 */
export function CapacityFteTile({ hours, hoursDelta, fte, fteDelta, perFte, days }: { hours: string; hoursDelta?: string; fte: number; fteDelta?: string; perFte: number; days: number }) {
  const people = Math.max(1, Math.ceil(fte));
  return (
    <article className="eco-kpi eco-worktile vh-cf">
      <div className="vh-cf-col">
        <header className="eco-kpi-head">
          <h3 className="ui-card-title">Capacity created</h3>
          <CapacityInfo />
        </header>
        <p className="vh-cf-fig"><b className="num">{hours}</b><span>hrs</span></p>
        {hoursDelta ? <p className="vh-cf-d"><DeltaText text={hoursDelta} label="vs prior period" /></p> : null}
      </div>
      <span className="vh-pipe" aria-hidden="true" />
      <div className="vh-cf-col">
        <header className="eco-kpi-head">
          <span className="eco-kpi-label">Digit FTEs</span>
          <Info label="What Digit FTEs means" title="Digit FTEs">{`About ${num(Math.max(1, Math.round(fte)))} ${Math.round(fte) === 1 ? 'person' : 'people'} working full time. Based on 40 hrs/week (2,080 hrs/year), scaled to your selected dates.`}</Info>
        </header>
        <p className="vh-cf-fig"><b className="num">{fte.toFixed(1)}</b></p>
        {fteDelta ? <p className="vh-cf-d"><DeltaText text={fteDelta} label="vs prior period" /></p> : null}
        <div className="vh-cf-people" role="img" aria-label={`${fte.toFixed(1)} full-time people`}>
          {Array.from({ length: people }, (_, i) => {
            const part = Math.max(0, Math.min(1, fte - i));
            return <span key={i} className="vh-cf-p"><span className="vh-cf-p-base"><Person /></span><span className="vh-cf-p-fill" style={{ clipPath: `inset(0 ${(1 - part) * 100}% 0 0)` }}><Person /></span></span>;
          })}
        </div>
        <small className="vh-cf-note">One full-time person is {num(Math.round(perFte))} hrs in {days} days</small>
      </div>
    </article>
  );
}
