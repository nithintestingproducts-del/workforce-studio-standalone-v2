import { useState } from 'react';
import { Badge, type Tone } from '../../../components/ui/Badge';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, TextButton, Tooltip, type IconName } from '@freshworks/dew-components';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { WORKER_SLUG, workers } from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';
import type { TraceBadgeTone, TraceConversation, TraceStep, TraceStepKind, TraceTool } from './data';
import { logoSlack } from '../data';

/** Which tools this step called, as chips (same shape as the Try pane's tool chips). */
function ToolChips({ tools }: { tools: TraceTool[] }) {
  return (
    <div className="dsc-trace-chips">
      {tools.map((tool, i) => (
        <span className="dsc-trace-chip" key={`${tool.app}-${i}`} title={tool.endpoint}>
          <AppMark app={tool.app} />
          {tool.action}
        </span>
      ))}
    </div>
  );
}

/** The reasoning behind a step, collapsed by default so the trace stays easy to read; opens for a full audit. */
function Thought({ lines }: { lines: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="dsc-trace-think">
      <button type="button" className="dsc-trace-think-btn" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <i className={`dsc-trace-think-caret${open ? ' is-open' : ''}`} aria-hidden="true" />
        Reasoning
      </button>
      <div className={`dsc-trace-think-body${open ? ' is-open' : ''}`}>
        <div>
          <ul>
            {lines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/*
  Pills on a step use Dew's four semantic colours, each with one meaning:
  blue = something arrived, green = good (confident, resolved), amber = needs a look (a judgement call, low confidence), red = a problem.
  Confidence is green from 90%, amber from 70%, red below that, so the number and the colour always agree.
*/
const BADGE_TONE: Record<Exclude<TraceBadgeTone, 'confidence'>, Tone> = {
  inbound: 'info',
  warn: 'warning',
  danger: 'danger',
  success: 'success',
  neutral: 'neutral',
};

function badgeTone(tone: TraceBadgeTone, label: string): Tone {
  if (tone !== 'confidence') return BADGE_TONE[tone];
  const percent = Number.parseInt(label, 10);
  return percent >= 90 ? 'success' : percent >= 70 ? 'warning' : 'danger';
}

function stepIcon(kind: TraceStepKind): { name: IconName; className: string } {
  switch (kind) {
    case 'received':
      return { name: 'ArrowDown', className: 'is-blue' };
    case 'intent':
      return { name: 'BulbIdea', className: 'is-purple' };
    case 'handoff':
      return { name: 'Route', className: 'is-purple' };
    case 'investigate':
      return { name: 'Search', className: 'is-amber' };
    case 'maya-handoff':
      return { name: 'Excalation', className: 'is-red' };
    case 'maya-review':
      return { name: 'EyeVisible', className: 'is-blue' };
    case 'maya-update':
      return { name: 'Edit', className: 'is-green' };
    case 'confirm':
      return { name: 'CircleCheck', className: 'is-green' };
    default:
      return { name: 'Status', className: 'is-neutral' };
  }
}

/** The digital worker a handoff step names ("Handed to Ticket Resolver"), so the step wears that worker's own mark. */
function handoffWorker(step: TraceStep) {
  if (step.kind !== 'handoff') return null;
  return workers.find((worker) => step.title.includes(worker.name)) ?? null;
}

export function TraceStepRow({ step, last }: { step: TraceStep; last: boolean }) {
  const icon = stepIcon(step.kind);
  const toWorker = handoffWorker(step);
  const realApp = toWorker ? undefined : step.tools?.[0]?.app ?? step.channel;
  return (
    <li className={`dsc-trace-step${last ? ' is-last' : ''}`}>
      <div className="dsc-trace-rail" aria-hidden="true">
        <span className={`dsc-trace-dot ${icon.className}${realApp || toWorker ? ' is-real' : ''}`}>
          {toWorker ? <WorkerAvatar worker={WORKER_SLUG[toWorker.id]} size={22} motion="none" /> : realApp ? <AppMark app={realApp} /> : <Icon name={icon.name} size="sm" color="#ffffff" />}
        </span>
        {!last ? <span className="dsc-trace-line" /> : null}
      </div>
      <div className="dsc-trace-body">
        <div className="dsc-trace-step-head">
          <h3 className="dsc-trace-step-title">{step.title}</h3>
          {step.badge ? (
            <Badge tone={badgeTone(step.badge.tone, step.badge.label)}>{step.badge.label}</Badge>
          ) : null}
        </div>
        <p className="dsc-trace-step-meta">
          {step.time}
          {step.meta ? ` · ${step.meta}` : ''}
        </p>

        {step.tools?.length ? <ToolChips tools={step.tools} /> : null}
        {step.thought?.length ? <Thought lines={step.thought} /> : null}

        {step.bubble ? (
          <div className="dsc-trace-bubble">
            <p>{step.bubble}</p>
          </div>
        ) : null}

        {step.fields?.length ? (
          <dl className="dsc-trace-fields">
            {step.fields.map((f) => (
              <div key={f.label} className="dsc-trace-field">
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {step.code ? <pre className="dsc-trace-code">{step.code}</pre> : null}

        {step.bullets?.length ? (
          <ul className="dsc-trace-bullets">
            {step.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        ) : null}

        {step.resultBox ? (
          <pre className={`dsc-trace-box is-${step.resultBox.tone}`}>
            {step.resultBox.lines.join('\n')}
          </pre>
        ) : null}

        {step.handoffCard ? (
          <div className="dsc-trace-handoff">
            <p>
              <strong>Summary</strong>
              <span>{step.handoffCard.summary}</span>
            </p>
            <p>
              <strong>Suggested fix</strong>
              <span>{step.handoffCard.suggestedFix}</span>
            </p>
            <p>
              <strong>Similar incidents</strong>
              <span>{step.handoffCard.similar}</span>
            </p>
            <p>
              <strong>Confidence</strong>
              <span>{step.handoffCard.confidence}</span>
            </p>
            <Link to={step.handoffCard.ctaTo} className="dsc-trace-cta">
              {step.handoffCard.ctaLabel} →
            </Link>
          </div>
        ) : null}

        {step.reviewLine ? (
          <div className="dsc-trace-note">
            <p>{step.reviewLine}</p>
            {step.reviewLink ? (
              <Link to={step.reviewLink.to}>{step.reviewLink.label}</Link>
            ) : null}
          </div>
        ) : null}

        {step.sorLine ? (
          <div className="dsc-trace-note">
            <p>{step.sorLine}</p>
            {step.sorLink ? <Link to={step.sorLink.to}>{step.sorLink.label}</Link> : null}
          </div>
        ) : null}

        {step.confirmLine ? (
          <div className="dsc-trace-note is-success">
            <p>{step.confirmLine}</p>
          </div>
        ) : null}
      </div>
    </li>
  );
}

export function TraceTimeline({ conversation }: { conversation: TraceConversation }) {
  const navigate = useNavigate();
  return (
    <section className="dsc-trace-main" aria-labelledby="trace-title">
      {/* The status tag sits on the title line, where it names the whole page; the duration joins the line under it. */}
      <PageHeader
        id="trace-title"
        compact
        title={<span className="dsc-trace-titlerow">{conversation.title}<Badge tone={conversation.status === 'escalated' ? 'danger' : 'success'}>{conversation.statusLabel}</Badge></span>}
        lede={`${conversation.subtitle} · ${conversation.duration}`}
        actions={(
          <Tooltip content="By tapping on this, it will take you to Inbox." placement="bottom">
            <TextButton variant="secondary" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate('/freshservice')}>View in Inbox</TextButton>
          </Tooltip>
        )}
      />

      <ol className="dsc-trace-steps">
        {conversation.steps.map((step, i) => (
          <TraceStepRow
            key={step.id}
            step={step}
            last={i === conversation.steps.length - 1}
          />
        ))}
      </ol>

      <div className="dsc-trace-next">
        <h2 className="dsc-trace-next-label">{conversation.next.label}</h2>
        <ol className="dsc-trace-next-steps">
          {conversation.next.steps.map((s, i) => (
            <li key={s.label}>
              <Link to={s.to}>{s.label}</Link>
              {i < conversation.next.steps.length - 1 ? (
                <span className="dsc-trace-next-sep" aria-hidden="true">
                  →
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function TraceSidebar({ conversation }: { conversation: TraceConversation }) {
  return (
    <aside className="dsc-trace-rail-side" aria-label="Trace details">
      <section className="dsc-trace-card">
        <h2 className="dsc-trace-card-title">Trace summary</h2>
        <dl className="dsc-trace-summary">
          {conversation.summary.map((row) => (
            <div key={row.label} className="dsc-trace-summary-row">
              <dt>{row.label}</dt>
              <dd>
                {row.channelIcon ? (
                  <span className="dsc-trace-channel">
                    <img src={logoSlack} alt="" width={14} height={14} />
                    {row.value}
                  </span>
                ) : (
                  row.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="dsc-trace-card is-root">
        <h2 className="dsc-trace-card-title">{conversation.rootCause.title}</h2>
        <p className="dsc-trace-root-body">{conversation.rootCause.body}</p>
        <p className="dsc-trace-root-fix">{conversation.rootCause.fix}</p>
        <Link to={conversation.rootCause.ctaTo} className="dsc-trace-cta is-block">
          {conversation.rootCause.ctaLabel}
        </Link>
      </section>

    </aside>
  );
}
