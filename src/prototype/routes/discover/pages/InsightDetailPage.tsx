import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Icon } from '@freshworks/dew-components';
import { Badge } from '../../../components/ui/Badge';
import { useDiscover } from '../DiscoverShell';
import { fte, type Insight, type Slice } from '../improve/insights/data';
import { hm, keptFor } from '../improve/insights/Journey';
import { Dialog, DismissDialog } from '../improve/insights/Dialog';
import { WorkflowCanvas } from '../improve/insights/WorkflowCanvas';
import { ConnectionView, SkillView } from '../improve/insights/FixViews';
import { CONNECTIONS, SKILLS } from '../improve/insights/solutions';
import {
  ADMIN,
  ARCHIVE_DAYS,
  FIX_LABEL,
  STATUS_LABEL,
  approve,
  archivesIn,
  confidenceLabel,
  dateLabel,
  dismiss,
  editKind,
  freshness,
  retest,
  testKey,
  WATCH_REQUESTS,
  type TestResult,
  markSeen,
  metaOf,
  opportunity,
  performance,
  replay,
  restore,
  saveEdit,
  shadowRun,
  stopShadow,
  toShadow,
  turnOff,
  useImprove,
  type Draft,
  type Meta,
} from '../improve/insights/prd';
import '../../onboarding/shell/shell.css';
import '../improve/insights/insights.css';
import '../improve/insights/prd.css';

/*
  One insight. The left column reads as an argument: the Problem, then the Solution (shown
  for what it is: a workflow on a canvas, a skill, or a connection), then where it was Seen in
  your tickets. Each section leads with its sentence; its number sits to the right. The rail
  holds the value (capacity, hours, speed, today vs with the fix), the assurance (tested on past
  requests) and the decision. A new fix is published to shadow mode first: it runs beside the
  agents and changes nothing, and "Since it went live in shadow mode" leads the page with how
  often it matched them. From there Publish makes it live, and "Since it went live" leads.
*/

const originalDraft = (insight: Insight): Draft => {
  const skill = SKILLS[insight.id];
  const connection = CONNECTIONS[insight.id];
  return {
    name: insight.fix,
    condition: `New ${insight.service} request in the IT Help Desk`,
    steps: insight.workflow.after.map((node) => ({ title: node.title, tool: node.tool ?? '', change: node.change })),
    skill: skill
      ? { instructions: skill.instructions, sources: skill.sources.map((source) => source.id), guardrails: skill.guardrails.map((guard) => guard.id) }
      : undefined,
    scopes: connection ? connection.scopes.filter((scope) => scope.needed).map((scope) => scope.id) : undefined,
  };
};

const sameDraft = (a: Draft, b: Draft) => JSON.stringify(a) === JSON.stringify(b);

const problems = (draft: Draft, meta: Meta) => {
  const connection = CONNECTIONS[meta.insight.id];
  return [
    ...(draft.name.trim() ? [] : ['The fix needs a name.']),
    ...(meta.fixType === 'workflow' ? draft.steps.flatMap((step, at) => (step.title.trim() ? [] : [`Step ${at + 1} needs a name.`])) : []),
    ...(meta.fixType === 'workflow' && !draft.steps.length ? ['The workflow needs at least one step.'] : []),
    ...(draft.skill && !draft.skill.instructions.trim() ? ['Tell the skill what to do.'] : []),
    ...(draft.skill && !draft.skill.sources.length ? ['The skill needs at least one source to read from.'] : []),
    ...(connection && draft.scopes
      ? connection.scopes.filter((scope) => scope.needed && !draft.scopes?.includes(scope.id)).map((scope) => `The fix needs “${scope.name}”.`)
      : []),
  ];
};

const when = (ms: number) => new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const initials = (name: string) => name.split(' ').map((part) => part[0]).join('');

/** One request as a bar on a shared scale. The empty end of the fix bar is the time saved. */
function Bar({ slices, total, label, fix }: { slices: Slice[]; total: number; label: string; fix?: string }) {
  const used = slices.reduce((sum, slice) => sum + slice.minutes, 0);
  return (
    <div className="dsc-dr-bar">
      <span className="dsc-dr-bar-label">{label}</span>
      <span className="dsc-dr-bar-track" role="img" aria-label={`${label}: ${fix ?? hm(total)}`}>
        {slices.map((slice) => (
          <i key={slice.label} className={`is-${slice.kind}`} style={{ flexGrow: slice.minutes }} title={`${slice.label} · ${hm(slice.minutes)}`} />
        ))}
        {fix !== undefined ? <i className="is-fix" style={{ flexGrow: Math.max(total * 0.012, 1) }} /> : null}
        {fix !== undefined ? <i className="is-gap" style={{ flexGrow: Math.max(total - used, 0) }} /> : null}
      </span>
      <b className={`num${fix !== undefined ? ' is-fix' : ''}`}>{fix ?? hm(total)}</b>
    </div>
  );
}

export default function InsightDetailPage() {
  const { id = '' } = useParams();
  const meta = metaOf(id);
  if (!meta) return <Navigate to="/discover/improve" replace />;
  return <Detail meta={meta} />;
}

function Detail({ meta }: { meta: Meta }) {
  const { insight, factors } = meta;
  const { openAssistant } = useDiscover();
  const { recordOf } = useImprove();
  const acted = recordOf(insight.id);
  const original = useMemo(() => originalDraft(insight), [insight]);
  const [draft, setDraft] = useState<Draft>({ ...original, ...acted.edit });
  const [dialog, setDialog] = useState<'shadow' | 'approve' | 'dismiss' | 'off' | 'stop' | null>(null);
  const [check, setCheck] = useState<TestResult | null>(acted.test ?? null);
  const [checking, setChecking] = useState(false);

  useEffect(() => markSeen(insight.id), [insight.id]);
  useEffect(() => setDraft({ ...original, ...recordOf(insight.id).edit }), [insight.id, original]); // eslint-disable-line react-hooks/exhaustive-deps

  const status = acted.status;
  const live = status === 'approved';
  const shadow = status === 'shadow';
  // In shadow mode the fix is fixed: changing it would void what shadow mode has measured.
  const readOnly = status === 'archived' || status === 'dismissed' || shadow;
  const run = shadow ? shadowRun(insight, acted.shadowAt ?? acted.at ?? Date.now()) : null;
  const edited = !sameDraft(draft, original);
  // A live fix is compared with what is live; a new one with the suggestion.
  const saved = useMemo(() => ({ ...original, ...acted.edit }), [original, acted.edit]);
  const kind = editKind(draft, live ? saved : original);
  const fromOriginal = editKind(draft, original);
  const retested = check && check.key === testKey(draft) ? check : null;
  const needsTest = fromOriginal === 'behaviour' && !retested;
  const lower = retested?.level === 'Lower';
  const runTest = () => {
    setChecking(true);
    window.setTimeout(() => {
      setCheck(retest(insight, draft, original));
      setChecking(false);
    }, 1400);
  };
  const issues = problems(draft, meta);
  const gain = opportunity(insight);
  const tested = replay(insight);
  const level = confidenceLabel(factors.confidence);
  const skill = SKILLS[insight.id];
  const connection = CONNECTIONS[insight.id];
  const totalMinutes = gain.totalMinutes;
  const kept = keptFor(insight.slices, insight.afterSlices);
  const afterSlices: Slice[] = insight.afterSlices ?? insight.slices.filter((slice) => slice.kind === 'decision');
  const afterLabel = kept ? hm(kept) : (insight.afterLabel ?? 'Seconds');
  const avoidable = insight.slices
    .filter((slice) => slice.kind !== 'decision')
    .map((slice) => (/^[A-Z][a-z]/.test(slice.label) ? slice.label[0].toLowerCase() + slice.label.slice(1) : slice.label))
    .join(' and ');
  const allAvoidable = gain.minutesSaved >= totalMinutes;
  const [prefix, serial] = insight.ticket.split('-');
  const evidence = [insight.ticket, `${prefix}-${Number(serial) + 2217}`, `${prefix}-${Number(serial) + 9041}`];
  const newSteps = draft.steps.filter((step) => step.change === 'new');
  const added = connection ? connection.scopes.filter((scope) => !scope.have && draft.scopes?.includes(scope.id)) : [];
  const otherChecks = insight.checks.filter((check) => !/replayed/.test(check.result)).slice(0, 3);
  const editable = !readOnly;

  const solution =
    meta.fixType === 'skill' && skill
      ? {
          line: `${skill.worker} answers these itself, from ${skill.sources.map((source) => source.name).join(' and ')}, and hands anything else to a person.`,
          num: '1 skill',
          sub: `for ${skill.worker}`,
        }
      : meta.fixType === 'connection' && connection
        ? {
            line: `Reconnect ${connection.app} and let it ${added.map((scope) => scope.name.toLowerCase()).join(' and ') || 'keep its permissions'}, so the worker can finish the job without an agent.`,
            num: `+${added.length} ${added.length === 1 ? 'permission' : 'permissions'}`,
            sub: `on ${connection.app}`,
          }
        : { line: insight.line, num: `${newSteps.length} ${newSteps.length === 1 ? 'step' : 'steps'}`, sub: 'handed to a worker' };

  const items =
    meta.fixType === 'skill' && skill
      ? [
          { name: skill.name, does: `New skill for ${skill.worker}`, kind: 'New' },
          { name: skill.worker, does: 'Starts using the skill', kind: 'Edit' },
        ]
      : meta.fixType === 'connection' && connection
        ? [
            { name: connection.app, does: `Reconnected${added.length ? `, with ${added.map((scope) => scope.name.toLowerCase()).join(', ')}` : ''}`, kind: 'Edit' },
            ...newSteps.map((step) => ({ name: step.title, does: 'Workflow step', kind: 'New' })),
          ]
        : [
            ...newSteps.map((step) => ({ name: step.title || 'Untitled step', does: step.tool ? `Workflow step · ${step.tool}` : 'Workflow step', kind: 'New' })),
            { name: insight.workflow.name, does: 'Existing workflow', kind: 'Edit' },
          ];


  return (
    <div className="dsc-home dsc-studio-home dsc-im-page dsc-dr">
      <Link to="/discover/improve" className="dsc-card-link">
        ← All insights
      </Link>

      <div className="dsc-dr-grid">
        <div className="dsc-dr-main">
          <header className="dsc-dr-head">
            <h1>{draft.name || insight.fix}</h1>
            <p className="dsc-in-tags">
              <Badge tone="neutral">{FIX_LABEL[meta.fixType]}</Badge>
              {status !== 'new' ? (
                <Badge tone={live ? 'success' : shadow ? 'info' : 'neutral'} dot>
                  {STATUS_LABEL[status]}
                </Badge>
              ) : null}
              {status === 'new' && archivesIn(meta) <= 7 ? <Badge tone="warning">Archives in {archivesIn(meta)} days</Badge> : null}
            </p>
          </header>

          {live ? <SinceLive meta={meta} /> : null}
          {run ? <SinceShadow run={run} /> : null}

          {edited && editable ? (
            <p className="dsc-prd-warn" role="status">
              You changed the suggested fix. The capacity and confidence were worked out for the original and may no longer apply.{' '}
              <button type="button" className="dsc-card-link" onClick={() => setDraft(original)}>
                Reset to suggestion
              </button>
            </p>
          ) : null}

          <section className="dsc-pe" aria-labelledby="h-problem">
            <h2 className="dsc-pe-h is-problem" id="h-problem">
              Problem
            </h2>
            <div className="dsc-pe-card">
              <div className="dsc-pe-row">
                <div className="dsc-pe-text">
                  <p className="dsc-dr-lead">
                    {allAvoidable ? (
                      <>The whole request is {avoidable}, and a worker can do all of it.</>
                    ) : gain.minutesSaved ? (
                      <>
                        <b className="num">{hm(gain.minutesSaved)}</b> of each request is {avoidable} that a worker can do.
                      </>
                    ) : (
                      'Agents do work a worker can do.'
                    )}
                  </p>
                  <details className="dsc-hl-more">
                    <summary>Process, category and trigger</summary>
                    <dl className="dsc-dr-meta">
                      <div>
                        <dt>Process</dt>
                        <dd>{insight.workflow.name}</dd>
                      </div>
                      <div>
                        <dt>Category</dt>
                        <dd>Service request · {insight.service}</dd>
                      </div>
                      <div>
                        <dt>Trigger</dt>
                        <dd>{draft.condition}</dd>
                      </div>
                    </dl>
                  </details>
                </div>
                <div className="dsc-pe-num">
                  <b className="num">{hm(totalMinutes)}</b>
                  <span>per request today</span>
                </div>
              </div>
            </div>
          </section>

          <section className="dsc-pe" aria-labelledby="h-solution">
            <h2 className="dsc-pe-h is-solution" id="h-solution">
              Solution
            </h2>
            <div className="dsc-pe-card">
              <div className="dsc-pe-row">
                <div className="dsc-pe-text">
                  <p className="dsc-dr-lead">{solution.line}</p>
                </div>
                <div className="dsc-pe-num is-solution">
                  <b className="num">{solution.num}</b>
                  <span>{solution.sub}</span>
                </div>
              </div>

              {meta.fixType === 'skill' && skill && draft.skill && original.skill ? (
                <SkillView spec={skill} value={draft.skill} original={original.skill} editable={editable} onChange={(next) => setDraft({ ...draft, skill: next })} />
              ) : meta.fixType === 'connection' && connection && draft.scopes && original.scopes ? (
                <ConnectionView spec={connection} value={draft.scopes} original={original.scopes} editable={editable} onChange={(next) => setDraft({ ...draft, scopes: next })} />
              ) : (
                <WorkflowCanvas
                  name={insight.workflow.name}
                  before={insight.workflow.before}
                  steps={draft.steps}
                  original={original.steps}
                  editable={editable}
                  onChange={(steps) => setDraft({ ...draft, steps })}
                />
              )}

              {issues.length && editable ? (
                <ul className="dsc-prd-warn" role="alert">
                  {issues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              ) : null}
              {live && kind !== 'none' ? (
                <div className="dsc-pe-save">
                  <button
                    type="button"
                    className="dsc-prd-btn is-primary"
                    disabled={issues.length > 0 || needsTest || checking}
                    onClick={() => saveEdit(insight.id, draft, retested ?? undefined)}
                  >
                    Save to the live fix
                  </button>
                  <span className="dsc-in-muted">{needsTest ? 'Test your changes first. See the panel on the right.' : 'Changes go live as soon as you save.'}</span>
                </div>
              ) : null}
            </div>
          </section>

          <section className="dsc-pe" aria-labelledby="h-seen">
            <h2 className="dsc-pe-h is-seen" id="h-seen">
              Seen in your tickets
            </h2>
            <div className="dsc-pe-card">
              <div className="dsc-pe-row">
                <div className="dsc-pe-text">
                  <p className="dsc-dr-lead">
                    Every one follows the same path. On <b className="num">{insight.ticket}</b> it took {insight.total} from ask to done.
                  </p>
                  <details className="dsc-hl-more">
                    <summary>See that request step by step</summary>
                    <ol className="dsc-dr-timeline">
                      {(insight.steps ?? []).map((step, at) => (
                        <li key={`${step.what}-${at}`} className={`is-${step.kind}`}>
                          <span className="num">{step.when}</span>
                          <b>{step.what}</b>
                          <span>{step.who}</span>
                        </li>
                      ))}
                    </ol>
                  </details>
                  <p className="dsc-dr-tickets">
                    <span>Sample tickets</span>
                    {evidence.map((ticket) => (
                      <span key={ticket} className="num" title="Sample ticket in the demo data">
                        {ticket}
                      </span>
                    ))}
                  </p>
                </div>
                <div className="dsc-pe-num">
                  <b className="num">{gain.tickets.toLocaleString()}</b>
                  <span>requests a month</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="dsc-dr-rail dsc-rl" aria-label="Value and decision">
          <p className="dsc-dr-eyebrow">{live || shadow ? 'What we predicted' : 'What you get'}</p>
          <div className="dsc-rl-mix">
            <div className="is-fte">
              <span className="dsc-rl-ico" aria-hidden="true">
                <Icon name={'Agents' as never} size="md" color="currentColor" />
              </span>
              <b className="num">{fte(gain.fte)}</b>
              <span>FTE could be freed</span>
            </div>
            <div className="is-hours">
              <span className="dsc-rl-ico" aria-hidden="true">
                <Icon name={'Time' as never} size="md" color="currentColor" />
              </span>
              <b className="num">{gain.agentHours} h</b>
              <span>agent time a month</span>
            </div>
            <div className="is-speed">
              <span className="dsc-rl-ico" aria-hidden="true">
                <Icon name={'Timer' as never} size="md" color="currentColor" />
              </span>
              <b className="num">{gain.minutesSaved ? hm(gain.minutesSaved) : 'Seconds'}</b>
              <span>{gain.minutesSaved ? 'faster each request' : 'to answer'}</span>
            </div>
          </div>
          <div className="dsc-rl-bars is-quiet">
            <Bar slices={insight.slices} total={totalMinutes} label="Today" />
            <Bar slices={afterSlices} total={totalMinutes} label="With fix" fix={afterLabel} />
            <ul className="dsc-dr-key" aria-label="Key">
              {insight.slices.some((slice) => slice.kind === 'decision') ? <li className="is-decision">Human decision</li> : null}
              <li className="is-wait">Waiting</li>
              <li className="is-work">Agent work</li>
              <li className="is-fix">Worker</li>
            </ul>
          </div>

          {checking ? (
            <div className="dsc-rl-banner is-testing" role="status">
              <p>Testing your changes on {tested?.total ?? 50} past tickets…</p>
              <span className="dsc-rl-progress" aria-hidden="true">
                <i />
              </span>
              <span className="dsc-rl-fresh">This takes a few seconds.</span>
            </div>
          ) : needsTest ? (
            <div className="dsc-rl-banner is-stale" role="status">
              <p>Changed. Test again before publishing.</p>
              <span className="dsc-rl-fresh">Your edits change what the worker does, so the earlier test no longer applies.</span>
              <button type="button" className="dsc-prd-btn" onClick={runTest}>
                Test again on {tested?.total ?? 50} past tickets
              </button>
            </div>
          ) : lower && retested ? (
            <div className="dsc-rl-banner is-stale" role="status">
              <p>Re-tested · results dropped</p>
              <span className="dsc-rl-fresh">
                With your changes, {retested.total - retested.matched} of {retested.total} past tickets would go wrong, for example:
              </span>
              <p className="dsc-rl-tickets">
                {retested.differs.map((ticket) => (
                  <span key={ticket} className="num" title="Sample ticket in the demo data">
                    {ticket}
                  </span>
                ))}
              </p>
              <button type="button" className="dsc-prd-btn" onClick={() => setDraft(live ? saved : original)}>
                {live ? 'Undo my changes' : 'Reset to suggestion'}
              </button>
            </div>
          ) : (
            <div className="dsc-rl-banner">
              <p>
                <span className="dsc-rl-signal" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i className={(retested?.level ?? level) === 'Very high' ? undefined : 'is-off'} />
                </span>
                {retested ? 'Re-tested on your changes' : 'Tested on past tickets'} · {retested?.level ?? level} confidence
              </p>
              <ul>
                {tested ? <li>Worked on {tested.total} past requests</li> : null}
                {otherChecks.slice(0, tested ? 1 : 2).map((item) => (
                  <li key={item.title}>{item.title}</li>
                ))}
              </ul>
              <span className="dsc-rl-fresh">{retested ? 'Tested just now' : fromOriginal === 'wording' ? 'Wording changed only. The test still holds.' : freshness(meta)}</span>
            </div>
          )}

          {status === 'new' ? (
            <div className="dsc-dr-actions">
              <button type="button" className="dsc-prd-btn is-primary" disabled={issues.length > 0 || needsTest || checking} onClick={() => setDialog('shadow')}>
                Publish to shadow mode
              </button>
              <button type="button" className="dsc-prd-btn" onClick={() => setDialog('dismiss')}>
                Dismiss
              </button>
              <p className="dsc-in-muted">
                {issues.length
                  ? 'Fix the problems in the solution to publish.'
                  : needsTest || checking
                    ? 'Test your changes to publish.'
                    : lower
                      ? 'Results dropped. Shadow mode will show how it does on real requests.'
                      : 'Runs beside your agents first. Nothing changes for requesters.'}
              </p>
            </div>
          ) : null}
          {shadow && run ? (
            <div className="dsc-dr-actions">
              <p className="dsc-prd-who">
                <span className="dsc-prd-avatar" aria-hidden="true">
                  {initials(acted.by ?? '?')}
                </span>
                In shadow mode since {when(acted.shadowAt ?? acted.at ?? Date.now())}, by {acted.by}
              </p>
              <button type="button" className="dsc-prd-btn is-primary" onClick={() => setDialog('approve')}>
                Publish
              </button>
              <button type="button" className="dsc-prd-btn" onClick={() => setDialog('stop')}>
                Stop shadow mode
              </button>
              <p className="dsc-in-muted">
                {run.ready
                  ? `Matched your agents on ${Math.round(run.share * 100)}% of requests. Ready to publish.`
                  : `Seen ${run.seen} of ${WATCH_REQUESTS} requests. You can publish now or wait for the full check.`}
              </p>
            </div>
          ) : null}
          {live && acted.by && acted.at ? (
            <div className="dsc-dr-actions">
              <p className="dsc-prd-who">
                <span className="dsc-prd-avatar" aria-hidden="true">
                  {initials(acted.by)}
                </span>
                Published by {acted.by}, {when(acted.at)}
              </p>
              <button type="button" className="dsc-prd-btn is-danger" onClick={() => setDialog('off')}>
                Turn off this fix
              </button>
            </div>
          ) : null}
          {status === 'dismissed' ? (
            <div className="dsc-dr-actions">
              <p className="dsc-prd-who">
                <span className="dsc-prd-avatar" aria-hidden="true">
                  {initials(acted.by ?? '?')}
                </span>
                Dismissed by {acted.by}
                {acted.at ? `, ${when(acted.at)}` : ''}
              </p>
              {acted.reason ? <p className="dsc-in-muted">“{acted.reason}”</p> : null}
              <button type="button" className="dsc-prd-btn" onClick={() => restore(insight.id)}>
                Restore to New
              </button>
            </div>
          ) : null}
          {status === 'archived' ? <p className="dsc-in-muted">Auto-archived, no action taken for {ARCHIVE_DAYS} days. Read only.</p> : null}
          {acted.reverted ? <p className="dsc-in-muted">Turned off by {acted.reverted.by}, {when(acted.reverted.at)}</p> : null}

          <button type="button" className="dsc-card-link" onClick={() => openAssistant('improve', `Why “${insight.fix}”?`, insight.id)}>
            Ask my Concierge
          </button>
        </aside>
      </div>

      {dialog === 'dismiss' ? (
        <DismissDialog
          title={insight.fix}
          onClose={() => setDialog(null)}
          onConfirm={(reason) => {
            dismiss(insight.id, reason);
            setDialog(null);
          }}
        />
      ) : null}

      {dialog === 'shadow' ? (
        <Dialog title="Publish to shadow mode?" onClose={() => setDialog(null)}>
          <p>
            <b>Nothing changes for requesters or agents.</b> The fix runs on matching requests beside your agents, and we record what it would have done.
          </p>
          <ul className="dsc-dr-items">
            {items.map((item) => (
              <li key={item.name}>
                <span className={`dsc-dr-kind is-${item.kind.toLowerCase()}`}>{item.kind}</span>
                <b>{item.name}</b>
                <span className="dsc-in-muted">{item.does}</span>
              </li>
            ))}
          </ul>
          <p className="dsc-in-muted">Applies to: IT Help Desk, {draft.condition.toLowerCase()}.</p>
          <p className="dsc-dr-watch">
            After {WATCH_REQUESTS} requests you see how often it matched your agents. Then publish it, or stop shadow mode.
          </p>
          <div className="dsc-prd-dialog-bar">
            <button type="button" className="dsc-prd-btn" onClick={() => setDialog(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="dsc-prd-btn is-primary"
              onClick={() => {
                toShadow(insight.id, edited ? draft : undefined, edited ? (retested ?? undefined) : undefined);
                setDialog(null);
              }}
            >
              Start shadow mode as {ADMIN}
            </button>
          </div>
        </Dialog>
      ) : null}

      {dialog === 'stop' ? (
        <Dialog title="Stop shadow mode?" onClose={() => setDialog(null)}>
          <p>The fix stops running beside your agents and goes back to New. What shadow mode recorded is cleared.</p>
          <div className="dsc-prd-dialog-bar">
            <button type="button" className="dsc-prd-btn" onClick={() => setDialog(null)}>
              Keep it running
            </button>
            <button
              type="button"
              className="dsc-prd-btn"
              onClick={() => {
                stopShadow(insight.id);
                setDialog(null);
              }}
            >
              Stop shadow mode
            </button>
          </div>
        </Dialog>
      ) : null}

      {dialog === 'approve' ? (
        <Dialog title="Publish this fix?" onClose={() => setDialog(null)}>
          <p>
            <b>This goes live immediately.</b> Matching requests use it as soon as you confirm.
          </p>
          {run ? (
            <p className="dsc-dr-confirm num">
              In shadow mode it matched your agents on {run.agreed} of {run.seen} requests ({Math.round(run.share * 100)}%).
            </p>
          ) : null}
          <p className="dsc-dr-confirm num">
            Could free {fte(gain.fte)} FTE · {gain.agentHours} h a month{gain.minutesSaved ? ` · ${hm(gain.minutesSaved)} faster per request` : ''}
          </p>
          <ul className="dsc-dr-items">
            {items.map((item) => (
              <li key={item.name}>
                <span className={`dsc-dr-kind is-${item.kind.toLowerCase()}`}>{item.kind}</span>
                <b>{item.name}</b>
                <span className="dsc-in-muted">{item.does}</span>
              </li>
            ))}
          </ul>
          <p className="dsc-in-muted">Applies to: IT Help Desk, {draft.condition.toLowerCase()}.</p>
          {lower && retested ? (
            <p className="dsc-prd-warn">
              With your changes, {retested.total - retested.matched} of {retested.total} past tickets went wrong in testing.
            </p>
          ) : null}
          <p className="dsc-dr-watch">
            We watch the first {WATCH_REQUESTS} requests. If they do worse than the test, the fix pauses itself, requests go back to agents, and you get an alert.
          </p>
          <div className="dsc-prd-dialog-bar">
            <button type="button" className="dsc-prd-btn" onClick={() => setDialog(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="dsc-prd-btn is-primary"
              onClick={() => {
                approve(insight.id, edited ? draft : (acted.edit ?? undefined), edited ? (retested ?? undefined) : acted.test);
                setDialog(null);
              }}
            >
              Publish now as {ADMIN}
            </button>
          </div>
        </Dialog>
      ) : null}

      {dialog === 'off' ? (
        <Dialog title="Turn off this fix?" onClose={() => setDialog(null)}>
          <p>Everything goes back to how it was. Requests already handled stay handled. This is recorded with your name.</p>
          <div className="dsc-prd-dialog-bar">
            <button type="button" className="dsc-prd-btn" onClick={() => setDialog(null)}>
              Keep it on
            </button>
            <button
              type="button"
              className="dsc-prd-btn is-danger"
              onClick={() => {
                turnOff(insight.id);
                setDialog(null);
              }}
            >
              Turn off
            </button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

/** In shadow mode: what the fix would have done on live requests, against what agents did. */
function SinceShadow({ run }: { run: ReturnType<typeof shadowRun> }) {
  // Scaled to the days' own range, so day-to-day change is visible.
  const top = Math.max(...run.daily) * 1.1;
  const floor = Math.min(...run.daily) * 0.8;
  const points =
    run.daily.length > 1 ? run.daily.map((value, at) => `${(at / (run.daily.length - 1)) * 100},${100 - ((value - floor) / (top - floor || 1)) * 100}`).join(' ') : '';
  const mid = (run.predicted.fte[0] + run.predicted.fte[1]) / 2;
  const watched = Math.min(run.seen / WATCH_REQUESTS, 1);
  const rows = [
    { name: 'Matched your agents', actual: `${Math.round(run.share * 100)}%`, sub: `${run.agreed} of ${run.seen} requests`, share: run.share },
    { name: 'Would have freed', actual: `${run.wouldFree.toFixed(2)} FTE`, sub: `of ${mid.toFixed(2)} predicted`, share: run.wouldFree / mid },
    { name: 'Agent time it would save', actual: `${run.wouldSave} h`, sub: `of ${run.predicted.agentHours} h predicted a month`, share: run.wouldSave / run.predicted.agentHours },
  ];
  return (
    <section className="dsc-dr-live is-shadow" aria-labelledby="s-shadow">
      <div className="dsc-prd-sec-head">
        <h2 id="s-shadow">Since it went live in shadow mode</h2>
        <Badge tone={run.ready ? 'success' : 'info'}>{run.ready ? 'Ready to publish' : `Watching · ${run.seen} of ${WATCH_REQUESTS}`}</Badge>
      </div>
      <p className="dsc-dr-watch">
        Running for {run.days} {run.days === 1 ? 'day' : 'days'} beside your agents. It only records what it would have done, so requesters see no change.
      </p>
      {!run.ready ? (
        <div className="dsc-dr-watchbar">
          <span className="dsc-prd-meter is-watch" aria-hidden="true">
            <i style={{ transform: `scaleX(${watched})` }} />
          </span>
          <small className="dsc-in-muted num">
            {run.seen} of {WATCH_REQUESTS} requests watched before the full check
          </small>
        </div>
      ) : null}
      <ul className="dsc-prd-perf">
        {rows.map((row) => (
          <li key={row.name}>
            <span className="dsc-in-muted">{row.name}</span>
            <b className="num">{row.actual}</b>
            <span className="dsc-prd-meter" aria-hidden="true">
              <i style={{ transform: `scaleX(${Math.min(row.share, 1)})` }} />
            </span>
            <small className="dsc-in-muted num">{row.sub}</small>
          </li>
        ))}
      </ul>
      {points ? (
        <figure className="dsc-prd-trend">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={`Requests seen in shadow mode per day, last ${run.daily.length} days`}>
            <polyline points={points} />
          </svg>
          <figcaption className="dsc-in-muted num">Requests it ran on each day, last {run.daily.length} days.</figcaption>
        </figure>
      ) : null}
    </section>
  );
}

/** Once live: what the fix actually freed against what was predicted, with the weekly trend. */
function SinceLive({ meta }: { meta: Meta }) {
  const perf = performance(meta.insight);
  const max = Math.max(...perf.trend, perf.predicted.tickets) * 1.1;
  const points = perf.trend.map((value, at) => `${(at / (perf.trend.length - 1)) * 100},${100 - (value / max) * 100}`).join(' ');
  const target = 100 - (perf.predicted.tickets / max) * 100;
  const mid = (perf.predicted.fte[0] + perf.predicted.fte[1]) / 2;
  const rows = [
    { name: 'FTE freed', actual: perf.actual.fte.toFixed(2), predicted: mid.toFixed(2), share: perf.actual.fte / mid },
    { name: 'Agent time', actual: `${perf.actual.agentHours} h`, predicted: `${perf.predicted.agentHours} h`, share: perf.actual.agentHours / perf.predicted.agentHours },
    { name: 'Tickets automated', actual: perf.actual.tickets.toLocaleString(), predicted: perf.predicted.tickets.toLocaleString(), share: perf.actual.tickets / perf.predicted.tickets },
  ];
  return (
    <section className="dsc-dr-live" aria-labelledby="s-live">
      <div className="dsc-prd-sec-head">
        <h2 id="s-live">Since it went live</h2>
        <Badge tone={perf.low ? 'warning' : 'success'}>
          {perf.low ? 'Below expectation' : 'On track'} · {Math.round(perf.ratio * 100)}%
        </Badge>
      </div>
      {perf.low ? (
        <p className="dsc-prd-warn" role="alert">
          Only {Math.round(perf.ratio * 100)}% of what we predicted. Check the live fix, or turn it off.
        </p>
      ) : null}
      <p className="dsc-dr-watch">
        {perf.low
          ? `Its first ${WATCH_REQUESTS} requests did worse than the test, so it paused itself once and alerted the approver. It is back on after a check.`
          : `Passed its first ${WATCH_REQUESTS} requests. It is still watched, and pauses itself and alerts you if results drop.`}
      </p>
      <ul className="dsc-prd-perf">
        {rows.map((row) => (
          <li key={row.name}>
            <span className="dsc-in-muted">{row.name}</span>
            <b className="num">{row.actual}</b>
            <span className={`dsc-prd-meter${perf.low ? ' is-low' : ''}`} aria-hidden="true">
              <i style={{ transform: `scaleX(${Math.min(row.share, 1)})` }} />
            </span>
            <small className="dsc-in-muted num">of {row.predicted} predicted a month</small>
          </li>
        ))}
      </ul>
      <figure className="dsc-prd-trend">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={`Tickets automated per week, last ${perf.trend.length} weeks, against the prediction`}>
          <line x1="0" x2="100" y1={target} y2={target} className="is-target" />
          <polyline points={points} />
        </svg>
        <figcaption className="dsc-in-muted">Tickets per week since {dateLabel(Date.now() - perf.trend.length * 7 * 86_400_000)}. Dashed line: predicted.</figcaption>
      </figure>
    </section>
  );
}
