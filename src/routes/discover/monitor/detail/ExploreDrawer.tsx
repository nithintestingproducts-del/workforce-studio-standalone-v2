import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  agentName, criteriaOfItem, criterionName, itemById, perfJobName, perfWorkerName, QUESTION_TEXT, targetText, typePlural,
  type Criterion, type Item, type Step,
} from './perf';
import { fmt } from './model';
import { Portal } from './Drawers';
import { NoAccess } from './pages';
import { useMonitorUi, usePerfValue } from './store';

const ACTOR_LABEL: Record<string, string> = { dw: 'Digital Worker', 'dw-before': 'DW before handover', 'dw-after': 'DW (copilot) after handover', human: 'Human including copilot' };
export const stepLabel = (e: Item, t: Step): string => (t.actor === 'human' ? (e.path === 'assistive' ? 'Human including copilot' : agentName(t.agentId)) : t.actor === 'dw' ? perfWorkerName(t.workerId as string) : ACTOR_LABEL[t.actor]);
const mean = (e: number[]): number => (e.length ? Math.round((e.reduce((t, s) => t + s, 0) / e.length) * 10) / 10 : NaN);

type Tone = 'neutral' | 'ok' | 'warn' | 'bad' | 'info' | 'brand';
export const Pill = ({ children, tone = 'neutral', title }: { children: ReactNode; tone?: Tone; title?: string }) => (
  <span title={title} className={`mdt-pill is-${tone}`}>{children}</span>
);
/** Score with the three states Strong, On track, Needs attention. */
export function ScoreBadge({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' | 'lg' }) {
  if (Number.isNaN(score)) return <span className="mpo-muted">{'–'}</span>;
  const s = score < 3 ? 'Needs attention' : score < 4 ? 'On track' : 'Strong';
  const k = s === 'Strong' ? 'strong' : s === 'On track' ? 'track' : 'attn';
  const g = s === 'Strong' ? '★' : s === 'On track' ? '●' : '▲';
  return (
    <span className={`mdt-sb is-${k} is-${size}`}>
      <span aria-hidden="true">{g}</span>{score.toFixed(1)}<span className="mdt-sb-n">{s}</span>
    </span>
  );
}
const TypeTag = ({ type }: { type: Criterion['type'] }) => (
  <Pill tone={type === 'gate' ? 'bad' : type === 'judgment' ? 'brand' : 'info'}>{type === 'gate' ? '⛔ Gate' : type === 'judgment' ? '◐ Judgment' : '∑ Computed'}</Pill>
);

function Questions({ item, step, onFlag, flagged }: { item: Item; step: Step; onFlag: (c: string) => void; flagged: string[] }) {
  const crits = criteriaOfItem(item);
  const [open, setOpen] = useState<Record<number, boolean>>({ 4: step.crits.some((d) => d.passed === false) });
  return (
    <div className="mdt-stack">
      {[1, 2, 3, 4, 5].map((q) => {
        const f = crits.filter((y) => y.question === q).map((y) => ({ d: y, s: step.crits.find((w) => w.criterionId === y.id) })).filter((y): y is { d: Criterion; s: NonNullable<typeof y.s> } => !!y.s);
        const gate = q === 4;
        const breached = f.some((y) => y.s.passed === false);
        const avg = mean(f.filter((y) => y.d.type !== 'gate').map((y) => y.s.score));
        return (
          <section key={q} className={`mdt-q${breached ? ' is-bad' : ''}`}>
            <button type="button" className="mdt-q-h" aria-expanded={!!open[q]} onClick={() => setOpen({ ...open, [q]: !open[q] })}>
              <span>
                <span className="mdt-q-t">{QUESTION_TEXT[q].title}</span>
                {gate ? <span className="mpo-note" style={{ marginLeft: 8 }}>Gate, never weighted</span> : null}
              </span>
              <span className="mdt-q-r">
                {f.length ? (gate ? (breached ? <Pill tone="bad">{'⛔'} Breached</Pill> : <Pill tone="ok">{'✓'} Passed</Pill>) : <ScoreBadge score={avg} size="sm" />) : <span className="mpo-note">Not in this rubric version</span>}
                <span aria-hidden="true">{open[q] ? '▾' : '▸'}</span>
              </span>
            </button>
            {open[q] ? f.map(({ d, s }) => (
              <div key={d.id} className="mdt-q-b">
                <div className="mdt-q-line">
                  <span className="mdt-q-nm">{d.name}</span>
                  <TypeTag type={d.type} />
                  {d.type === 'judgment' ? (s.confidence !== undefined && s.confidence < 0.7
                    ? <Pill tone="warn">Confidence {Math.round(s.confidence * 100)}% {'·'} Review recommended</Pill>
                    : <Pill>Confidence {Math.round((s.confidence ?? 0.9) * 100)}%</Pill>) : <Pill tone="ok">Exact</Pill>}
                </div>
                <dl className="mdt-dl">
                  <dt>Target</dt><dd>{targetText(d)}</dd>
                  <dt>Actual</dt><dd>{s.actual}</dd>
                  <dt>Score</dt><dd>{d.type === 'gate' ? (s.passed ? 'Passed' : 'Breached: fails the score') : `${fmt(s.score)} of 5`}</dd>
                </dl>
                <p className="mdt-q-why">{s.reasoning}</p>
                <button type="button" className="mdt-linkbtn" onClick={() => onFlag(s.criterionId)}>
                  {flagged.includes(item.id + s.criterionId) ? '⚑ Flagged as wrong' : 'Flag this score as wrong'}
                </button>
              </div>
            )) : null}
          </section>
        );
      })}
    </div>
  );
}

function Handover({ item, sel, onSel }: { item: Item; sel: number; onSel: (i: number) => void }) {
  return (
    <div className="mdt-handover">
      <div className="mdt-handover-grid">
        {item.steps.map((o, i) => (
          <button type="button" key={i} onClick={() => onSel(i)} className={`mdt-hstep${sel === i ? ' is-on' : ''}`}>
            <p>{o.actor === 'dw-before' ? 'DW before handover' : o.actor === 'dw-after' ? 'DW (copilot) after handover' : 'Human including copilot'}</p>
            <ScoreBadge score={o.score} size="sm" />
          </button>
        ))}
      </div>
      <p className="mpo-note">Each covers only the work that actor was assigned.</p>
      <ol className="mdt-hlist">
        <li><button type="button" className="mdt-linkbtn" onClick={() => onSel(0)}>{perfWorkerName(item.steps[0].workerId as string)}: {perfJobName(item.steps[0].jobId)}</button> <span className="mpo-note">({fmt(item.steps[0].score)})</span></li>
        <li className="is-handover">{'⇄'} Handover: {item.handoverReason}, at {item.dropoffStage?.toLowerCase()} stage</li>
        <li><button type="button" className="mdt-linkbtn" onClick={() => onSel(1)}>Copilot: {perfJobName(item.steps[1].jobId)}</button> <span className="mpo-note">({fmt(item.steps[1].score)})</span></li>
        <li><button type="button" className="mdt-linkbtn" onClick={() => onSel(2)}>{agentName(item.agentId)}: {perfJobName(item.steps[2].jobId)}</button> <span className="mpo-note">({fmt(item.steps[2].score)})</span></li>
      </ol>
    </div>
  );
}

function Reasoning({ item }: { item: Item }) {
  const { toast } = useMonitorUi();
  const [flags, setFlags] = usePerfValue<string[]>('flags', []);
  const [sel, setSel] = useState(0);
  useEffect(() => setSel(0), [item.id]);
  const idxs = item.steps.map((_, i) => i);
  const u = item.steps[sel] ?? item.steps[0];
  const gateStep = item.gate && item.steps[item.gate.stepIdx];
  const gateName = item.gate && criterionName(item, item.gate.criterionId);
  return (
    <>
      {gateStep ? <div role="alert" className="mdt-alert is-bad">{'⛔'} Gate failed: {'“'}{gateName}{'”'}. A breach fails the score.</div> : null}
      {item.path === 'assistive' ? <Handover item={item} sel={sel} onSel={setSel} /> : null}
      {item.path !== 'assistive' && idxs.length > 1 ? (
        <div role="tablist" className="mdt-tabs">
          {idxs.map((g) => (
            <button type="button" key={g} role="tab" aria-selected={sel === g} className={`mdt-btn${sel === g ? ' is-on' : ''}`} onClick={() => setSel(g)}>
              {stepLabel(item, item.steps[g])} <ScoreBadge score={item.steps[g].score} size="sm" />
            </button>
          ))}
        </div>
      ) : null}
      <p className="mpo-note" style={{ margin: '8px 0' }}>
        {perfJobName(u.jobId)} {'·'} {stepLabel(item, u)} {'·'} {u.score === 1 && u.rawScore !== 1 ? `Score before gate was ${fmt(u.rawScore)}` : 'Computed from the criteria below'}
      </p>
      <Questions
        item={item}
        step={u}
        flagged={flags}
        onFlag={(c) => {
          setFlags((y) => [...y, item.id + c]);
          toast('Flagged. Your note is saved locally for the rubric owner.');
        }}
      />
    </>
  );
}

/** Ticket reasoning drawer on the explore page (param ticket). */
export function ExploreTicketDrawer({ ids, scenario = 'live' }: { ids: string[]; scenario?: 'live' | 'issue' }) {
  const [sp, setSp] = useSearchParams();
  const { toast } = useMonitorUi();
  const id = sp.get('ticket') ?? '';
  const item = itemById(id, scenario);
  const f = ids.indexOf(id);
  const go = (n: number) => {
    const d = new URLSearchParams(sp);
    d.set('ticket', ids[f + n]);
    setSp(d, { replace: true });
  };
  const close = () => {
    const d = new URLSearchParams(sp);
    d.delete('ticket');
    setSp(d, { replace: true });
  };
  useEffect(() => {
    const g = (y: KeyboardEvent) => y.key === 'Escape' && close();
    window.addEventListener('keydown', g);
    return () => window.removeEventListener('keydown', g);
  });
  return (
    <Portal>
      <aside aria-label="Ticket reasoning" className="mdt-side">
        <div className="mdt-side-h">
          <div className="mdt-row">
            <button type="button" className="mdt-btn" disabled={f <= 0} onClick={() => go(-1)} aria-label="Previous ticket">{'←'} Prev</button>
            <button type="button" className="mdt-btn" disabled={f < 0 || f >= ids.length - 1} onClick={() => go(1)} aria-label="Next ticket">Next {'→'}</button>
          </div>
          <div className="mdt-row">
            <button type="button" className="mdt-btn" onClick={() => {
              try { void navigator.clipboard?.writeText(window.location.href); } catch { /* ignore */ }
              toast('Link copied');
            }}>Copy link</button>
            <button type="button" className="mdt-btn" onClick={() => toast('Would open the original ticket in the service desk (simulated)')}>Open original</button>
            <button type="button" className="mdt-btn" aria-label="Close panel" onClick={close}>{'✕'}</button>
          </div>
        </div>
        <div className="mdt-side-b">
          {item ? (
            <>
              <div className="mdt-sum">
                <div className="mdt-row mdt-wrap">
                  <h2>{item.id}</h2>
                  <Pill>{typePlural(item.type)}</Pill>
                  <Pill tone="info">{item.path === 'human' ? 'Human' : item.path === 'assistive' ? 'Assistive' : 'Autonomous'}</Pill>
                </div>
                <p>{item.title}</p>
                <p className="mpo-note">
                  {item.steps.map((s) => (s.actor === 'human' ? agentName(s.agentId) : perfWorkerName(s.workerId as string))).filter((s, r, o) => o.indexOf(s) === r).join(', ')} {'·'} Outcome: {item.outcome} {'·'} {new Date(item.date).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })} {'·'} Rubric version {item.rubricVersion}
                </p>
                <div className="mdt-row">
                  <span className="mpo-note">Overall</span>
                  <ScoreBadge score={item.overall} />
                  {item.lowConf ? <Pill tone="warn">Review recommended</Pill> : null}
                </div>
              </div>
              <Reasoning item={item} />
            </>
          ) : id ? <div className="mdt-alert is-warn">We couldn{'’'}t find {id}.</div> : <NoAccess />}
        </div>
      </aside>
    </Portal>
  );
}
