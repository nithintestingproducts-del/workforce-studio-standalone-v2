import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, Modal, Tag, TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../../../components/WorkerAvatar';
import { WORKER_SLUG } from '../../../../../lib/studio';
import { AppMark } from '../../../jobs/AppMark';
import { fmt } from '../../../value/ecoData';
import { HOURS_PER_FTE, type Kpi, type Overview9 as Data, type Step, type StepIcon, type SummaryPart } from './data9';
import { InsightTiles } from '../../../../../prototype/routes/discover/pages/InsightTiles';
import { useHeroStyle } from './heroStyle';
import { useSummaryStyle } from './summaryStyle';
import type { DRow } from './designer';
import type { Drill } from '../../../../../prototype/lib/economics/records';
import { DrillModal } from '../../../../../prototype/routes/discover/economics/drill/DrillModal';
import { openDrill } from '../../../../../prototype/routes/discover/economics/drill/store';
import '../../../../../prototype/routes/discover/economics/home/home.css';
import './overview9.css';

/*
  The live Overview, in the manner of a good widget: one idea per card, one colour for the work digital workers did, a neutral for
  your team, and nothing on screen that does not answer "is it working?". Time given back leads, the three numbers a customer asks
  for sit under it as their own cards, then who did the work, where it went, and three teasers for what to do next.
*/

/** "2.1 hrs" or "40 min" as minutes, so two times can be compared. */
const minutesOf = (t: string) => { const n = parseFloat(t); return /hr/.test(t) ? n * 60 : /d\b|day/.test(t) ? n * 1440 : n; };

/** One plain sentence under Who did the work: how much faster the digital workers are, and which way your team's share moved. */
function whoSentence(w: Data['who']): string {
  const ratio = minutesOf(w.teamTime) / Math.max(0.1, minutesOf(w.digitalTime));
  const faster = ratio >= 1.2 ? `Digital workers finish ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}× faster than your team. ` : '';
  const moved = w.teamShareChange === 0 ? 'Your team’s share is the same as' : `Your team took on ${Math.abs(w.teamShareChange)} pts ${w.teamShareChange < 0 ? 'less' : 'more'} of the work than`;
  return `${faster}${moved} ${w.since}.`;
}

/**
 * A number that rolls into place, digit by digit, like a mechanical counter: each digit slides up through 0 to 9 and settles, the
 * ones place first. On load every number counts up from zero; when the period changes the digits roll from the old value to the
 * new. Only transform moves, the easing is a long soft ease-out, and with reduced motion the number is simply there.
 */
export function Roll({ value }: { value: string | number }) {
  const text = String(value);
  const chars = [...text];
  const digits = chars.filter((c) => /\d/.test(c)).length;
  let seen = 0;
  return (
    <span className="o9-roll">
      <span className="o9-sr">{text}</span>
      {chars.map((c, i) => {
        const fromRight = chars.length - 1 - i;
        if (!/\d/.test(c)) return <span key={`c${fromRight}`} className="o9-roll-c" aria-hidden="true">{c}</span>;
        seen += 1;
        const order = digits - seen;
        return (
          <span key={`d${fromRight}`} className="o9-roll-d" aria-hidden="true">
            <span className="o9-roll-ghost">{c}</span>
            <span className="o9-roll-s" style={{ '--d': c, '--o': order } as CSSProperties}>
              {DIGITS.map((n) => <span key={n}>{n}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/** "2.1 hrs" to separate number and unit, so only the number rolls. */
function RollText({ text }: { text: string }) {
  const m = /^([\d.,]+)(.*)$/.exec(text);
  return m ? <><Roll value={m[1]!} />{m[2]}</> : <>{text}</>;
}

const hrs = (n: number) => (n < 10 && !Number.isInteger(n) ? n.toFixed(1) : fmt(n));

/** A smooth curve through the points: a Catmull-Rom spline turned into cubic Béziers. */
function smooth(pts: readonly (readonly [number, number])[]): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0]![0].toFixed(1)} ${pts[0]![1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]!.toFixed(1)} ${c1[1]!.toFixed(1)} ${c2[0]!.toFixed(1)} ${c2[1]!.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** Hours given back across the period: a calm line, the labels underneath, and the value of a point on hover. */
function HoursChart({ series, label }: { series: { label: string; value: number }[]; label: string }) {
  const id = useId().replace(/:/g, '');
  if (!series.length) return null;
  const W = 440; const H = 150; const pad = 12; const top = 14; const base = 116;
  const hi = Math.max(1, ...series.map((p) => p.value)) * 1.08;
  const pts = series.map((p, i) => [pad + (i / Math.max(1, series.length - 1)) * (W - pad * 2), base - (p.value / hi) * (base - top)] as const);
  const line = smooth(pts);
  const last = pts[pts.length - 1]!;
  const step = (W - pad * 2) / Math.max(1, series.length - 1);
  return (
    <svg className="o9-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: ${series.map((p) => `${p.label} ${hrs(p.value)} hours`).join(', ')}`}>
      <defs>
        <linearGradient id={`o9g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" className="o9-chart-stop-a" />
          <stop offset="100%" className="o9-chart-stop-b" />
        </linearGradient>
      </defs>
      <line x1={pad} x2={W - pad} y1={base} y2={base} className="o9-chart-base" />
      <path d={`${line} L${last[0]} ${base} L${pts[0]![0]} ${base}Z`} fill={`url(#o9g${id})`} />
      <path d={line} className="o9-chart-line" />
      {pts.map(([x, y], i) => (
        <g key={series[i]!.label} className="o9-chart-pt">
          <rect x={x - step / 2} y={0} width={step} height={base} className="o9-chart-hit" />
          <line x1={x} x2={x} y1={top - 4} y2={base} className="o9-chart-guide" />
          <circle cx={x} cy={y} r="3.5" className="o9-chart-dot" />
          <text x={x} y={Math.max(11, y - 10)} textAnchor="middle" className="o9-chart-v">{hrs(series[i]!.value)}</text>
          <text x={x} y={base + 20} textAnchor="middle" className="o9-chart-x">{series[i]!.label}</text>
        </g>
      ))}
      <circle cx={last[0]} cy={last[1]} r="4" className="o9-chart-end" />
    </svg>
  );
}

/** A small line for a number card: just its shape, no axis. */
function Spark({ series }: { series: number[] }) {
  // A card with no history yet draws no line, and nothing else changes.
  if (!series.length) return null;
  const W = 96; const H = 32;
  const hi = Math.max(...series); const lo = Math.min(...series);
  const pts = series.map((v, i) => [(i / Math.max(1, series.length - 1)) * (W - 4) + 2, H - 4 - ((v - lo) / (hi - lo || 1)) * (H - 8)] as const);
  const last = pts[pts.length - 1]!;
  return (
    <svg className="o9-spark" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path d={smooth(pts)} />
      <circle cx={last[0]} cy={last[1]} r="2.5" />
    </svg>
  );
}

export function Delta({ text, down }: { text: string; down: boolean }) {
  return <span className={`o9-delta${down ? ' is-down' : ''}`}>{text}</span>;
}

function KpiCard({ k }: { k: Kpi }) {
  return (
    <section className="o9-card o9-kpi" aria-label={k.label}>
      <p className="o9-kpi-l">{k.label}</p>
      <div className="o9-kpi-row">
        <p className="o9-kpi-v num"><Roll value={k.value} /></p>
        <Spark series={k.series} />
      </div>
      <p className="o9-kpi-s"><Delta text={k.change} down={k.down} /> {k.sub}</p>
    </section>
  );
}

/** The official Figma mark. */
function FigmaMark() {
  return (
    <svg viewBox="0 0 38 57" width="15" height="22" aria-hidden="true">
      <path fill="#1ABCFE" d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z" />
      <path fill="#0ACF83" d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z" />
      <path fill="#FF7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z" />
      <path fill="#F24E1E" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z" />
      <path fill="#A259FF" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z" />
    </svg>
  );
}

export function StepMark({ icon, small = false }: { icon: StepIcon; small?: boolean }) {
  const cls = `o9-mark${small ? ' is-small' : ''}`;
  if (icon.kind === 'worker') return <span className={cls}><WorkerAvatar worker={WORKER_SLUG[icon.id]} size={small ? 'xs' : 'md'} motion="none" /></span>;
  if (icon.kind === 'figma') return <span className={`${cls} is-tile`}><FigmaMark /></span>;
  if (icon.kind === 'dew') return <span className={`${cls} is-tile`}><Icon name={icon.name as never} size="md" color="currentColor" /></span>;
  return <span className={`${cls} is-tile`}><AppMark app={icon.name} /></span>;
}

/** Hours given back as soft bars. The best day is the one in full colour, with its value; any other shows its value on hover. */

/**
 * The next milestone is the next whole person of work: 114 hours is about 2.8 people, so the bar fills towards the hours that
 * make 3. It says how close the crew is to giving back one more full person's time this period.
 */
export function nextPersonMilestone(hours: number, people: number) {
  const perPerson = people > 0 ? hours / people : 40;
  const goalPeople = Math.floor(people) + 1;
  return { goalPeople, goalHours: Math.round(goalPeople * perPerson), toGo: Math.max(0, Math.round(goalPeople * perPerson - hours)) };
}

/** Time given back with its three numbers inside it: one piece of information, read in one look. */
/**
 * This period against the one before, as two bars: the same hours the number shows, beside the hours of the period before.
 * It answers the first question after "how much": is it more than last time?
 */
function Compare({ d }: { d: Data }) {
  // The change leads: one percentage and the hours gained or lost. The two periods' figures sit in one quiet line below.
  const diff = d.hours - d.prevHours;
  const up = diff >= 0;
  const pct = d.prevHours > 0 ? Math.round((Math.abs(diff) / d.prevHours) * 100) : 0;
  return (
    <figure className="o9-cmp" aria-label={`${d.periodLabel}: ${hrs(d.hours)} hrs. ${d.prevLabel}: ${hrs(d.prevHours)} hrs.`}>
      <p className="o9-cmp-main num" aria-hidden="true">
        <b>{up ? '+' : '-'}{pct}%</b>
        <span className={`o9-cmp-chip${up ? ' is-up' : ' is-down'}`}>{up ? '▲' : '▼'} {hrs(Math.abs(diff))} hrs</span>
      </p>
    </figure>
  );
}

/** "9 min" as a figure and a smaller unit beside it, so the number reads first and the unit never runs into it. */
function TileValue({ value }: { value: string }) {
  const m = /^([\d.,]+%?)\s*(.*)$/.exec(value);
  if (!m) return <b>{value}</b>;
  return <span className="o9-tile-v"><b><Roll value={m[1]!} /></b>{m[2] ? <small>{m[2]}</small> : null}</span>;
}

/** The hours as full-time people: one person mark, the figure in words, so it reads the same at 1.3 people or at 7. */
function People({ people }: { people: number }) {
  const n = Math.round(people * 10) / 10;
  return (
    <p className="o9-people">
      <span className="o9-person" aria-hidden="true"><Icon name="User" size="sm" color="currentColor" /></span>
      <span>The work of <b className="num">{n.toFixed(1)} full-time {n === 1 ? 'person' : 'people'}</b></span>
    </p>
  );
}

/** The parts of one figure in a pop-up, in the same layout as Capacity created's details on Value: a split bar, then a row each with its count and share. */
function PartsDetails({ k, periodLabel }: { k: Kpi; periodLabel: string }) {
  const bottom = k.detailsAt === 'bottom';
  const [open, setOpen] = useState(false);
  const parts = k.parts ?? [];
  // Its clicks and keys stop here, including those inside the pop-up (React sends them up through the portal), so the card's own click, which opens the overall metrics, never fires with them.
  const own = { onClick: (e: { stopPropagation: () => void }) => e.stopPropagation(), onKeyDown: (e: { stopPropagation: () => void }) => e.stopPropagation() };
  return (
    <span className="o9-own" {...own}>
      {/* One blue link everywhere (Dew's link button). Only its place differs: top right of a small card, or under the figure. */}
      <TextButton variant="link" size="mini" type="button" className={k.plain || bottom ? 'o9-see-link' : 'o9-see'} onClick={() => setOpen(true)}>See details</TextButton>
      <Modal open={open} onOpenChange={setOpen}>
        <Modal.Content size="md" placement="center" containerClassNames="proto vh-cap-dialog">
          <Modal.Header title={k.label} description={`${periodLabel} · ${k.total ?? ''}`} />
          <Modal.Body>
            <div className="vh-dd">
              <section className="vh-dd-g" aria-label={k.label}>
                <div className="vh-dd-top"><b>{k.label}</b><span className="vh-dd-tot num">{k.total}</span></div>
                <div className="vh-dd-split" aria-hidden="true">{parts.map((x) => <i key={x.label} className={`is-${x.tone ?? 'auto'}`} style={{ flexGrow: Math.max(1, x.pct ?? 0) }} />)}</div>
                <ul className="vh-dd-rows">
                  {parts.map((x) => (
                    <li key={x.label}>
                      <span className="vh-dd-n"><i className={`eco-dot is-${x.tone ?? 'auto'}`} />{x.label}</span>
                      <span className="vh-dd-c num">{x.value}</span>
                      {k.plain ? null : <b className="vh-dd-h num">{x.pct}%</b>}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </Modal.Body>
          <Modal.Footer><TextButton variant="secondary" type="button" onClick={() => setOpen(false)}>Close</TextButton></Modal.Footer>
        </Modal.Content>
      </Modal>
    </span>
  );
}

function HeroCombined({ d }: { d: Data }) {
  // A digit's own Overview calls it Capacity created, as Value does; the crew page keeps Time given back.
  const title = d.scope === 'worker' ? 'Capacity created' : 'Time given back';
  // One number, one line of context, a quiet trend line, then the few figures that matter, divided by hairlines. Nothing else.
  return (
    <section className="o9-card o9-hero2" aria-label={title}>
      <div className="o9-hero2-top" style={{ '--n': d.kpis.reduce((n, k) => n + (k.wide ? 2 : 1), 0), '--last': d.kpis[d.kpis.length - 1]?.wide ? 2 : 1 } as CSSProperties}>
        <div className="o9-hero2-copy">
          <p className="o9-eyebrow">{title}</p>
          <p className="o9-big is-brand num"><b><Roll value={hrs(d.hours)} /></b><span>hrs</span></p>
          <People people={d.people} />
        </div>
        <Compare d={d} />
      </div>
      <ul className="o9-tiles" style={{ '--n': d.kpis.reduce((n, k) => n + (k.wide ? 2 : 1), 0) } as CSSProperties}>
        {d.kpis.map((k) => (
          <li key={k.label} className={`o9-tile is-${k.key}${k.drill ? ' is-drill' : ''}${k.wide ? ' is-wide' : ''}${k.details ? (k.detailsAt === 'bottom' ? ' has-details-bottom' : ' has-details') : ''}${k.plain ? ' is-plain' : ''}`} {...DEMO_DRILL(k.label, k.drill)}>
            <span className="o9-tile-l" title={k.label}><strong className="o9-tile-name">{k.label}</strong>{k.drill ? <i className="o9-tile-go" aria-hidden="true"><Icon name="ArrowRight" size="sm" color="currentColor" /></i> : null}</span>
            {k.details && k.detailsAt !== 'bottom' ? <PartsDetails k={k} periodLabel={d.periodLabel} /> : null}
            {k.pair ? (
              <div className="o9-tile-pair">
                <div>
                  <p className="num"><TileValue value={k.value} /><Delta text={k.change} down={k.down} /></p>
                  <em className="o9-tile-d">{k.sub}</em>
                </div>
                <div>
                  <p className="num"><TileValue value={k.pair.value} /><Delta text={k.pair.change} down={k.pair.down} /></p>
                  <em className="o9-tile-d">{k.pair.sub}</em>
                </div>
              </div>
            ) : (
              <>
                {k.value ? <p className="num"><TileValue value={k.value} /><Delta text={k.change} down={k.down} /></p> : null}
                {k.sub ? <em className="o9-tile-d">{k.sub}</em> : null}
              </>
            )}
            {k.parts && !k.details ? (
              <div className="o9-parts">
                {k.parts.every((x) => x.pct !== undefined) ? <div className="o9-split" aria-hidden="true">{k.parts.map((x, n) => <i key={x.label} className={`o9-pk${n}`} style={{ flexGrow: Math.max(1, x.pct ?? 0) }} />)}</div> : null}
                <ul>{k.parts.map((x, n) => <li key={x.label}><i className={`o9-pk${n}`} aria-hidden="true" /><span>{x.label}</span><b className="num">{x.pct !== undefined ? <>{x.pct}% <small>{x.value}</small></> : x.value}</b></li>)}</ul>
              </div>
            ) : null}
            {k.details && k.detailsAt === 'bottom' ? <PartsDetails k={k} periodLabel={d.periodLabel} /> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Where it went, as three boxes joined left to right: what came in (and from where), what digital workers resolved, and what was
 * passed on to a person. The connectors carry the share, so the story reads in one pass: came in, most resolved, the rest handed on.
 */
function WentBoxes({ w, words }: { w: Data['went']; words?: Data['words'] }) {
  const pct = Math.round((w.ai / Math.max(1, w.cameIn)) * 100);
  return (
    <ol className="o9-boxes" aria-label={`${w.cameIn} came in. ${w.ai} resolved by digital workers (${pct}%). ${w.person} needed a person (${100 - pct}%).`}>
      <li className="o9-box">
        <p className="o9-box-v"><b className="num"><Roll value={w.cameIn} /></b><span>{words?.came ?? 'Came in'}</span></p>
        <ul className="o9-src" aria-label="Sources">
          {w.channels.map((c) => (
            <li key={c.label} title={c.label}><span className="o9-src-i"><AppMark app={/portal/i.test(c.label) ? 'Employee portal' : c.label} /></span><b className="num"><Roll value={c.value} /></b><span className="o9-sr"> from {c.label}</span></li>
          ))}
        </ul>
      </li>
      <li className="o9-link-x" aria-hidden="true"><span className="o9-conn"><i /><em><Roll value={pct} />%</em></span></li>
      <li className="o9-box is-digital">
        <p className="o9-box-v"><b className="num"><Roll value={w.ai} /></b><span>{words?.done ?? 'Resolved by digital workers'}</span></p>
      </li>
      <li className="o9-link-x" aria-hidden="true"><span className="o9-conn is-team"><i /><em><Roll value={100 - pct} />%</em></span></li>
      <li className="o9-box is-team">
        <p className="o9-box-v"><b className="num"><Roll value={w.person} /></b><span>{words?.rest ?? 'Needed a person'}</span></p>
        <p className="o9-box-s">{words ? words.restNote : `${w.passedOver} passed over · ${w.helpedAlong} helped along`}</p>
      </li>
    </ol>
  );
}

/** Where each idea's pin sits on the today-to-goal track: at the FTE it gets you to, nudged apart so no two pins overlap. */
function pinsAt(today: number, goal: number, gains: number[], minGap = 9): number[] {
  let at = today;
  const raw = gains.map((g) => { at += g; return (at / goal) * 100; });
  for (let i = raw.length - 2; i >= 0; i--) raw[i] = Math.min(raw[i]!, raw[i + 1]! - minGap);
  for (let i = 0; i < raw.length; i++) raw[i] = Math.max(raw[i]!, ((today / goal) * 100) + minGap * (i + 1) * 0.6, i ? raw[i - 1]! + minGap : 0);
  return raw.map((x) => Math.min(100, x));
}

/**
 * Recommendations: three ways to give your team more time back, each saying what it is, why it is here and the one thing to do.
 * Only three: the rest are one click away, so the card teases rather than lists.
 */
export function LevelUpCard({ title = 'Recommendations', lede, today, goal, steps, total, allLink, hours = false, onOpenInsight, tiles = false }: {
  /** Show the steps as Improve's cards (Automation Architect), not the Overview's own ideas. */
  tiles?: boolean;
  title?: string; lede?: string;
  /** Show each gain in agent hours a week (time saved) instead of FTE, and drop the FTE track. */
  hours?: boolean; today?: number; goal?: number; steps: Step[]; total: number; allLink: string;
  /** On a worker's own Overview a fix opens right there; without it the step goes to its page in Improve. */
  onOpenInsight?: (id: string) => void;
}) {
  const navigate = useNavigate();
  const shown = steps.slice(0, 3);
  if (!shown.length) return null;
  const rest = total - shown.length;
  return (
    <section className="o9-glass" aria-label={title}>
      <div className="o9-glass-in">
        <header className="o9-head">
          <div>
            <h2>{title}</h2>
            <p>{lede ?? 'The next ways to give your team time back, best first.'}</p>
          </div>
          {rest > 0 ? <Link className="o9-link" to={allLink}>See all {total} →</Link> : null}
        </header>
        {!hours && today !== undefined && goal !== undefined && goal > today ? (
          <div className="o9-reach">
            <div className="o9-reach-end">
              <b className="num"><Roll value={today.toFixed(1)} /></b>
              <span>FTE today</span>
            </div>
            <div className="o9-reach-mid">
              <span className="o9-reach-gain"><Tag variant="green">+{(goal - today).toFixed(1)} FTE with these three</Tag></span>
              <div className="o9-reach-track" aria-hidden="true">
                <i className="o9-reach-today" style={{ transform: `scaleX(${today / goal})` }} />
                {pinsAt(today, goal, shown.map((s) => s.fte)).map((left, i) => (
                  <span key={shown[i]!.id} className="o9-reach-pin" style={{ left: `${left}%` }}><StepMark icon={shown[i]!.icon} small /></span>
                ))}
              </div>
            </div>
            <div className="o9-reach-end is-goal">
              <b className="num"><Roll value={goal.toFixed(1)} /></b>
              <span>FTE possible</span>
            </div>
          </div>
        ) : null}
        {tiles ? <InsightTiles ids={shown.map((s) => s.id)} reviewTo={(id) => shown.find((s) => s.id === id)?.to ?? allLink} /> : (
        <ul className="o9-ideas">
          {shown.map((s) => (
            <li key={s.id}>
              <StepMark icon={s.icon} />
              <b className="o9-idea-t">{s.title}</b>
              <p className="o9-idea-w">{s.why}</p>
              <div className="o9-idea-f">
                <TextButton variant="secondary" size="mini" type="button" onClick={() => (s.insight && onOpenInsight ? onOpenInsight(s.insight) : navigate(s.to))} aria-label={`${s.action}: ${s.title}`}>{s.action}</TextButton>
                {s.note ? <span className="o9-note">{s.note}</span> : <span className="o9-gain num">{hours ? `+${Math.max(1, Math.round(s.fte * HOURS_PER_FTE))} hrs a week` : `+${s.fte.toFixed(1)} FTE`}</span>}
              </div>
            </li>
          ))}
        </ul>
        )}
      </div>
    </section>
  );
}

const Parts = ({ parts }: { parts: SummaryPart[] }) => (
  <>{parts.map((p, i) => (typeof p === 'string' ? <span key={i}>{p}</span> : <b key={i} className="num"><RollText text={p.v} /></b>))}</>
);

/**
 * The summary, read before any card so the cards can hold the detail without repeating it. Three ways to show the one sentence,
 * picked on the demo card: a tinted Banner, a Headline with no box, or a Brief card with a small "Summary" label.
 */
export function SummaryBanner({ parts, periodLabel, detail }: { parts: SummaryPart[]; periodLabel?: string; detail?: SummaryPart[] }) {
  const [style] = useSummaryStyle();
  if (!parts.length) return null;
  if (style === 'headline') {
    return (
      <section className="o9-sum is-headline" aria-label="Summary">
        <p className="o9-sum-k"><Icon name="Article" size="sm" color="currentColor" aria-hidden="true" />Summary</p>
        <div className="o9-sum-c"><p className="o9-sum-t"><Parts parts={parts} /></p>{detail?.length ? <p className="o9-sum-d"><Parts parts={detail} /></p> : null}</div>
      </section>
    );
  }
  if (style === 'brief') {
    return (
      <section className="o9-sum is-brief" aria-label="Summary">
        <header className="o9-sum-h">
          <span className="o9-sum-i" aria-hidden="true"><Icon name="Article" size="md" color="currentColor" /></span>
          <b>Summary</b>
          {periodLabel ? <span>{periodLabel}</span> : null}
        </header>
        <div className="o9-sum-c"><p className="o9-sum-t"><Parts parts={parts} /></p>{detail?.length ? <p className="o9-sum-d"><Parts parts={detail} /></p> : null}</div>
      </section>
    );
  }
  return (
    <section className="o9-sum is-banner" aria-label="Summary">
      <span className="o9-sum-i" aria-hidden="true"><Icon name="Article" size="md" color="currentColor" /></span>
      <div className="o9-sum-c"><p className="o9-sum-t"><Parts parts={parts} /></p>{detail?.length ? <p className="o9-sum-d"><Parts parts={detail} /></p> : null}</div>
    </section>
  );
}


/* ---- Detail: speed, where the hours came from, what the work was about, and the lists. Each figure that has items behind it opens them. ---- */

const DEMO_DRILL = (title: string, drill: Drill | undefined) => (drill ? { role: 'button' as const, tabIndex: 0, onClick: () => openDrill(title, drill), onKeyDown: (e: KeyboardEvent<HTMLElement>) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrill(title, drill); } }, 'aria-label': `${title}: see the items` } : {});

/** Jobs usage: one line split into the digit's jobs, each with its share, its count and how it moved. Shares add up to 100%. */
/** Not shown on any Overview; kept for the separate Job Usage work. */
export function JobsUsageCard({ items, stages, prevLabel }: { items: (DRow & { prev: number })[]; stages?: (DRow & { prev: number })[]; prevLabel: string }) {
  const total = items.reduce((n, i) => n + i.value, 0) || 1;
  return (
    <section className="o9-card o9-jobs-card" aria-label="Jobs usage">
      <header className="o9-head"><div><h2>Jobs usage</h2><p>{total.toLocaleString('en-US')} items, compared with the {prevLabel.toLowerCase()}.</p></div></header>
      <StageTicks rows={stages?.length ? stages : items} />
    </section>
  );
}

function StageTicks({ rows }: { rows: (DRow & { prev: number })[] }) {
  const [open, setOpen] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dlg.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  const sum = rows.reduce((n, r) => n + r.value, 0) || 1;
  // Whole-number shares that always add up to 100 (largest remainder).
  const raw = rows.map((r) => (r.value / sum) * 100);
  const pct = raw.map(Math.floor);
  let left = 100 - pct.reduce((n, c) => n + c, 0);
  [...raw.keys()].sort((x, y) => (raw[y] - pct[y]) - (raw[x] - pct[x])).forEach((i) => { if (left-- > 0) pct[i] += 1; });
  // Six or more jobs: the four busiest get their own colour and legend entry, the rest share one neutral slice and open in "View all".
  const many = rows.length > 5;
  const head = many ? rows.slice(0, 4) : rows;
  const restSum = many ? rows.slice(4).reduce((n, r) => n + r.value, 0) : 0;
  const delta = (r: DRow & { prev: number }) => { const c = r.prev > 0 ? Math.round(((r.value - r.prev) / r.prev) * 100) : 0; return c ? ` · ${c > 0 ? '▲' : '▼'} ${Math.abs(c)}%` : ''; };
  return (
    <div className="o9-stages">
      <div className="o9-stagebar" role="img" aria-label={`Usage by job: ${rows.map((r, i) => `${r.label} ${pct[i]}%`).join(', ')}`}>
        {head.map((r, i) => <i key={r.label} className={`o9-sk${i % 4}`} style={{ flexGrow: r.value }} />)}
        {many ? <i className="o9-sk4" style={{ flexGrow: restSum }} /> : null}
      </div>
      <ul className="o9-stage-legend">
        {head.map((r, i) => (
          <li key={r.label}>
            <b className="o9-stage-p num"><i className={`o9-sk${i % 4}`} aria-hidden="true" />{pct[i]}%</b>
            <span className="o9-jobs-l">{r.label}</span>
            <span className="o9-jobs-c num">{r.value.toLocaleString('en-US')}{delta(r)}</span>
          </li>
        ))}
        {many ? (
          <li>
            <b className="o9-stage-p num"><i className="o9-sk4" aria-hidden="true" />{100 - head.reduce((n, _r, i) => n + pct[i], 0)}%</b>
            <span className="o9-jobs-l">{rows.length - 4} other jobs</span>
            <button type="button" className="o9-stage-all" onClick={() => setOpen(true)}>View all {rows.length}</button>
          </li>
        ) : null}
      </ul>
      {many ? (
        <dialog ref={dlg} className="o9-stage-dlg" aria-label="All jobs by usage" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === dlg.current) setOpen(false); }}>
          <header><h3>All jobs</h3><button type="button" className="o9-stage-x" aria-label="Close" onClick={() => setOpen(false)}>×</button></header>
          <ul>
            {rows.map((r, i) => (
              <li key={r.label}>
                <i className={`o9-sk${i < 4 ? i : 4}`} aria-hidden="true" />
                <span className="o9-jobs-l">{r.label}</span>
                <b className="num">{pct[i]}%</b>
                <span className="o9-jobs-c num">{r.value.toLocaleString('en-US')}{delta(r)}</span>
              </li>
            ))}
          </ul>
        </dialog>
      ) : null}
    </div>
  );
}

export function Overview9({ data, links, onOpenInsight }: { data: Data; links: { performance: string; monitor: string; improve: string }; onOpenInsight?: (id: string) => void }) {
  const d = data;
  const ticks = Array.from({ length: 100 }, (_, i) => i < d.who.digitalPct);
  const w = d.went;
  const [heroStyle] = useHeroStyle();
  // A digit's own Overview is four cards: the top card, Recommendations, Topics and Help. Who did the work and Where it went stay on the crew page.
  const one = d.scope === 'worker';
  return (
    <div className="o9">
      {d.scope === 'crew' ? <SummaryBanner parts={d.summary} periodLabel={d.periodLabel} /> : null}
      {heroStyle === 'combined' ? <HeroCombined d={d} /> : (
      <>
      <section className="o9-card o9-hero" aria-label="Time given back">
        <div className="o9-hero-copy">
          <p className="o9-eyebrow">Time given back</p>
          <p className="o9-big num"><b><Roll value={hrs(d.hours)} /></b><span>hrs</span></p>
          <p className="o9-hero-s">
            <Delta text={d.hoursChange} down={d.hoursDown} />
            <span>About {d.people.toFixed(1)} {d.people === 1 ? 'person' : 'people'} of work</span>
          </p>
        </div>
        <HoursChart series={d.series} label={`Hours given back, ${d.periodLabel.toLowerCase()}`} />
      </section>

      <div className="o9-kpis">
        {d.kpis.map((k) => <KpiCard key={k.key} k={k} />)}
      </div>
      </>
      )}

      {!one ? (
      <section className="o9-card" aria-label="Who did the work">
        <header className="o9-head">
          <div><h2>{d.words?.whoTitle ?? 'Who did the work'}</h2><p>{d.words?.whoSub ?? `Out of every 100 ${d.who.unit}`}</p></div>
          <Link className="o9-link" to={links.performance}>Performance →</Link>
        </header>
        <div className="o9-who">
          <div className="o9-side is-digital">
            <p className="num"><b><Roll value={d.who.digitalPct} /></b>%</p>
            <span>{d.words?.left ?? 'Digital workers'}</span>
            <em><b className="num"><RollText text={d.who.digitalTime} /></b> {d.who.timeLabel}</em>
          </div>
          <div className="o9-ticks" role="img" aria-label={`${d.who.digitalPct} of every 100 by digital workers, ${d.who.teamPct} by your team`}>
            {ticks.map((on, i) => <i key={i} className={on ? 'is-on' : undefined} style={{ '--o': i } as CSSProperties} />)}
          </div>
          <div className="o9-side is-team">
            <p className="num"><b><Roll value={d.who.teamPct} /></b>%</p>
            <span>{d.words?.right ?? 'Your team'}</span>
            <em><b className="num"><RollText text={d.who.teamTime} /></b> {d.who.timeLabel}</em>
          </div>
        </div>
        <p className="o9-who-f">
          <span>{d.who.sentence ?? whoSentence(d.who)}</span>
          {d.who.breakdown.length > 1 ? <span>{d.who.breakdown.map((b) => `${b.label} ${b.count}`).join(' · ')}</span> : null}
        </p>
      </section>
      ) : null}

      <LevelUpCard tiles={d.recoLink === '/discover/agents/architect/improve'} today={d.level.today} goal={d.level.goal} steps={d.level.steps} total={d.level.total} allLink={d.recoLink ?? links.improve} hours={d.recoHours} lede={d.recoHours ? 'Each one is an SOP to review, then a workflow to generate. Most time saved first.' : undefined} onOpenInsight={onOpenInsight} />


      {!one ? (
      <section className="o9-card" aria-label="Where it went">
        <header className="o9-head">
          <div><h2>{d.words?.wentTitle ?? 'Where it went'}</h2><p><i className="o9-live" aria-hidden="true" />{d.words?.wentWhen ?? 'Last 24 hours'}</p></div>
          <Link className="o9-link" to={links.monitor}>Monitor →</Link>
        </header>
        <WentBoxes w={w} words={d.words} />
      </section>
      ) : null}

      <DrillModal />
    </div>
  );
}
