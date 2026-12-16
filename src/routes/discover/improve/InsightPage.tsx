import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Tag, TextButton } from '@freshworks/dew-components';
import { useOpenAssistant } from '../DiscoverShell';
import { ConnectionCard, SkillCard } from './FixEditors';
import { FlowCompare } from './FlowEditor';
import { LivePanel, ShadowPanel } from './RunPanels';
import { BeforeAfter, Dialog } from './parts';
import {
  ARCHIVE_AFTER_DAYS, CONNECTION_SPECS, PUBLISHER, SKILL_SPECS, STATUS_LABEL, TYPE_LABEL, WATCH_REQUESTS,
  confidenceLabel, daysToArchive, diffKind, dur, fteText, insightById, predict, problemsOf, replayOf, retest, shadowRun, suggestedFix, testKey, testedLabel,
  ARCHIVE_WARN_DAYS, type FixEdit, type Insight, type TestResult,
} from './logic';
import { actions, useImproveStore } from './store';
import './improve-page.css';

const stamp = (ms: number) => new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const initials = (name: string) => name.split(' ').map((p) => p[0]).join('');
type Dlg = null | 'dismiss' | 'shadow' | 'approve' | 'stop' | 'off';

export default function InsightRoute() {
  const { id = '' } = useParams();
  const insight = insightById(id);
  if (!insight) return <Navigate to="/discover/improve" replace />;
  // Keyed by id so moving between fixes starts each one clean.
  return <InsightPage key={insight.id} insight={insight} />;
}

export function InsightPage({ insight, back }: { insight: Insight; /** Where the Back link goes. Inside a worker it returns to that worker's Overview. */ back?: { label: string; onClick: () => void } }) {
  const { row, factors } = insight;
  const openAssistant = useOpenAssistant();
  const { recordOf } = useImproveStore();
  const rec = recordOf(row.id);
  const original = useMemo(() => suggestedFix(row), [row]);
  const saved = useMemo<FixEdit>(() => ({ ...original, ...rec.edit }), [original, rec.edit]);
  const [edit, setEdit] = useState<FixEdit>(saved);
  const [dialog, setDialog] = useState<Dlg>(null);
  const [test, setTest] = useState<TestResult | null>(rec.test ?? null);
  const [testing, setTesting] = useState(false);
  const reason = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<number>();

  useEffect(() => { actions.markSeen(row.id); }, [row.id]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const status = rec.status;
  const live = status === 'approved';
  const shadow = status === 'shadow';
  const readOnly = status === 'archived' || status === 'dismissed' || shadow;
  const editable = !readOnly;
  const run = shadow ? shadowRun(row, rec.shadowAt ?? rec.at ?? Date.now()) : null;
  const changed = JSON.stringify(edit) !== JSON.stringify(original);
  const vsLive = diffKind(edit, live ? saved : original);
  const vsSuggestion = diffKind(edit, original);
  const current = test && test.key === testKey(edit) ? test : null;
  const stale = vsSuggestion === 'behaviour' && !current;
  const dropped = current?.level === 'Lower';
  const problems = problemsOf(edit, insight);
  const pred = predict(row);
  const replay = replayOf(row);
  const level = confidenceLabel(factors.confidence);
  const spec = SKILL_SPECS[row.id];
  const conn = CONNECTION_SPECS[row.id];

  const waitWords = row.slices.filter((s) => s.kind !== 'decision').map((s) => (/^[A-Z][a-z]/.test(s.label) ? s.label[0]!.toLowerCase() + s.label.slice(1) : s.label)).join(' and ');
  const allOfIt = pred.minutesSaved >= pred.totalMinutes;
  const newSteps = edit.steps.filter((s) => s.change === 'new');
  const addedScopes = conn ? conn.scopes.filter((s) => !s.have && edit.scopes?.includes(s.id)) : [];
  const checks = row.checks.filter((c) => !/replayed/.test(c.result)).slice(0, 3);
  const [prefix, num] = row.ticket.split('-');
  const samples = [row.ticket, `${prefix}-${Number(num) + 2217}`, `${prefix}-${Number(num) + 9041}`];

  const solution =
    insight.fixType === 'skill' && spec
      ? { line: `${spec.worker} answers these itself, from ${spec.sources.map((s) => s.name).join(' and ')}, and hands anything else to a person.`, num: '1 skill', sub: `for ${spec.worker}` }
      : insight.fixType === 'connection' && conn
        ? { line: `Reconnect ${conn.app} and let it ${addedScopes.map((s) => s.name.toLowerCase()).join(' and ') || 'keep its permissions'}, so the worker can finish the job without an agent.`, num: `+${addedScopes.length} ${addedScopes.length === 1 ? 'permission' : 'permissions'}`, sub: `on ${conn.app}` }
        : { line: row.line, num: `${newSteps.length} ${newSteps.length === 1 ? 'step' : 'steps'}`, sub: 'handed to a worker' };

  type Item = { name: string; does: string; kind: 'New' | 'Edit' };
  const items: Item[] =
    insight.fixType === 'skill' && spec
      ? [{ name: spec.name, does: `New skill for ${spec.worker}`, kind: 'New' }, { name: spec.worker, does: 'Starts using the skill', kind: 'Edit' }]
      : insight.fixType === 'connection' && conn
        ? [{ name: conn.app, does: `Reconnected${addedScopes.length ? `, with ${addedScopes.map((s) => s.name.toLowerCase()).join(', ')}` : ''}`, kind: 'Edit' }, ...newSteps.map((s): Item => ({ name: s.title, does: 'Workflow step', kind: 'New' }))]
        : [...newSteps.map((s): Item => ({ name: s.title || 'Untitled step', does: s.tool ? `Workflow step · ${s.tool}` : 'Workflow step', kind: 'New' })), { name: row.workflow.name, does: 'Existing workflow', kind: 'Edit' }];

  const runTest = () => {
    setTesting(true);
    timer.current = window.setTimeout(() => { setTest(retest(row, edit, original)); setTesting(false); }, 1400);
  };
  const blocked = problems.length > 0 || stale || testing;
  const close = () => setDialog(null);
  const total = replay?.total ?? WATCH_REQUESTS;

  return (
    <div className="imp imp-page">
      {back ? <TextButton variant="secondary" size="default" type="button" prefixIcon="ArrowLeft" className="imp-back-btn" onClick={back.onClick}>{back.label}</TextButton> : <Link to="/discover/improve" className="imp-back">{'←'} All insights</Link>}
      <div className="imp-grid">
        <div className="imp-main">
          <header className="imp-head">
            <h1>{edit.name || row.fix}</h1>
            <p className="imp-tags">
              <Tag variant="normal">{TYPE_LABEL[insight.fixType]}</Tag>
              {status !== 'new' ? <Tag variant={live ? 'green' : shadow ? 'blue' : 'gray'}>{STATUS_LABEL[status]}</Tag> : null}
              {status === 'new' && daysToArchive(insight) <= ARCHIVE_WARN_DAYS ? <Tag variant="yellow">Archives in {daysToArchive(insight)} days</Tag> : null}
            </p>
          </header>

          {live ? <LivePanel row={row} /> : null}
          {run ? <ShadowPanel run={run} /> : null}

          {changed && editable ? (
            <p className="imp-warn" role="status">
              You changed the suggested fix. The capacity and confidence were worked out for the original and may no longer apply.{' '}
              <TextButton variant="link" size="mini" type="button" onClick={() => setEdit(original)}>Reset to suggestion</TextButton>
            </p>
          ) : null}

          <section className="imp-sec" aria-labelledby="imp-h-problem">
            <h2 className="imp-h is-problem" id="imp-h-problem">Problem</h2>
            <div className="imp-card">
              <div className="imp-row">
                <div className="imp-text">
                  <p className="imp-lead">
                    {allOfIt ? <>The whole request is {waitWords}, and a worker can do all of it.</> : pred.minutesSaved ? <><b className="num">{dur(pred.minutesSaved)}</b> of each request is {waitWords} that a worker can do.</> : 'Agents do work a worker can do.'}
                  </p>
                  <details className="imp-more">
                    <summary>Process, category and trigger</summary>
                    <dl className="imp-meta">
                      <div><dt>Process</dt><dd>{row.workflow.name}</dd></div>
                      <div><dt>Category</dt><dd>Service request {'·'} {row.service}</dd></div>
                      <div><dt>Trigger</dt><dd>{edit.condition}</dd></div>
                    </dl>
                  </details>
                </div>
                <div className="imp-num"><b className="num">{dur(pred.totalMinutes)}</b><span>per request today</span></div>
              </div>
            </div>
          </section>

          <section className="imp-sec" aria-labelledby="imp-h-solution">
            <h2 className="imp-h is-solution" id="imp-h-solution">Solution</h2>
            <div className="imp-card">
              <div className="imp-row">
                <div className="imp-text"><p className="imp-lead">{solution.line}</p></div>
                <div className="imp-num is-solution"><b className="num">{solution.num}</b><span>{solution.sub}</span></div>
              </div>
              {insight.fixType === 'skill' && spec && edit.skill && original.skill ? (
                <SkillCard spec={spec} value={edit.skill} original={original.skill} editable={editable} onChange={(skill) => setEdit({ ...edit, skill })} />
              ) : insight.fixType === 'connection' && conn && edit.scopes && original.scopes ? (
                <ConnectionCard spec={conn} value={edit.scopes} original={original.scopes} editable={editable} onChange={(scopes) => setEdit({ ...edit, scopes })} />
              ) : (
                <FlowCompare name={row.workflow.name} before={row.workflow.before} steps={edit.steps} original={original.steps} editable={editable} onChange={(steps) => setEdit({ ...edit, steps })} />
              )}
              {problems.length && editable ? <ul className="imp-warn" role="alert">{problems.map((p) => <li key={p}>{p}</li>)}</ul> : null}
              {live && vsLive !== 'none' ? (
                <div className="imp-save">
                  <TextButton variant="primary" type="button" disabled={problems.length > 0 || stale || testing} onClick={() => actions.saveLive(row.id, edit, current ?? undefined)}>Save to the live fix</TextButton>
                  <span className="imp-muted">{stale ? 'Test your changes first. See the panel on the right.' : 'Changes go live as soon as you save.'}</span>
                </div>
              ) : null}
            </div>
          </section>

          <section className="imp-sec" aria-labelledby="imp-h-seen">
            <h2 className="imp-h" id="imp-h-seen">Seen in your tickets</h2>
            <div className="imp-card">
              <div className="imp-row">
                <div className="imp-text">
                  <p className="imp-lead">Every one follows the same path. On <b className="num">{row.ticket}</b> it took {row.total} from ask to done.</p>
                  {row.steps ? (
                    <details className="imp-more">
                      <summary>See that request step by step</summary>
                      <ol className="imp-timeline">
                        {row.steps.map((s, i) => <li key={`${s.what}-${i}`} className={`is-${s.kind}`}><span className="num">{s.when}</span><b>{s.what}</b><span>{s.who}</span></li>)}
                      </ol>
                    </details>
                  ) : null}
                  <p className="imp-tickets"><span>Sample tickets</span>{samples.map((t) => <span key={t} className="num" title="Sample ticket in the example data">{t}</span>)}</p>
                </div>
                <div className="imp-num"><b className="num">{pred.tickets.toLocaleString('en-US')}</b><span>requests a month</span></div>
              </div>
            </div>
          </section>
        </div>

        <aside className="imp-rail" aria-label="Value and decision">
          <p className="imp-eyebrow">{live || shadow ? 'What we predicted' : 'What you get'}</p>
          <div className="imp-mix">
            <div className="is-fte"><b className="num">{fteText(pred.fte)}</b><span>FTE could be freed</span></div>
            <div className="is-hours"><b className="num">{pred.agentHours} h</b><span>agent time a month</span></div>
            <div className="is-speed"><b className="num">{pred.minutesSaved ? dur(pred.minutesSaved) : 'Seconds'}</b><span>{pred.minutesSaved ? 'faster each request' : 'to answer'}</span></div>
          </div>
          <BeforeAfter slices={row.slices} afterSlices={row.afterSlices} afterLabel={row.afterLabel} />

          {testing ? (
            <div className="imp-banner is-testing" role="status">
              <p>Testing your changes on {total} past tickets{'…'}</p>
              <span className="imp-progress" aria-hidden="true"><i /></span>
              <span className="imp-fresh">This takes a few seconds.</span>
            </div>
          ) : stale ? (
            <div className="imp-banner is-stale" role="status">
              <p>Changed. Test again before publishing.</p>
              <span className="imp-fresh">Your edits change what the worker does, so the earlier test no longer applies.</span>
              <TextButton variant="secondary" size="mini" type="button" onClick={runTest}>Test again on {total} past tickets</TextButton>
            </div>
          ) : dropped && current ? (
            <div className="imp-banner is-stale" role="status">
              <p>Re-tested {'·'} results dropped</p>
              <span className="imp-fresh">With your changes, {current.total - current.matched} of {current.total} past tickets would go wrong, for example:</span>
              <p className="imp-sample-tickets">{current.differs.map((t) => <span key={t} className="num" title="Sample ticket in the example data">{t}</span>)}</p>
              <TextButton variant="secondary" size="mini" type="button" onClick={() => setEdit(live ? saved : original)}>{live ? 'Undo my changes' : 'Reset to suggestion'}</TextButton>
            </div>
          ) : (
            <div className="imp-banner">
              <p>
                <span className="imp-sig" aria-hidden="true"><i /><i /><i /><i className={(current?.level ?? level) === 'Very high' ? undefined : 'is-off'} /></span>
                {current ? 'Re-tested on your changes' : 'Tested on past tickets'} {'·'} {current?.level ?? level} confidence
              </p>
              <ul>
                {replay ? <li>Worked on {replay.total} past requests</li> : null}
                {checks.slice(0, replay ? 1 : 2).map((c) => <li key={c.title}>{c.title}</li>)}
              </ul>
              <span className="imp-fresh">{current ? 'Tested just now' : vsSuggestion === 'wording' ? 'Wording changed only. The test still holds.' : testedLabel(insight)}</span>
            </div>
          )}

          {status === 'new' ? (
            <div className="imp-actions">
              <TextButton variant="primary" type="button" disabled={blocked} onClick={() => setDialog('shadow')}>Publish to shadow mode</TextButton>
              <TextButton variant="secondary" type="button" onClick={() => setDialog('dismiss')}>Dismiss</TextButton>
              <p className="imp-muted">
                {problems.length ? 'Fix the problems in the solution to publish.' : stale || testing ? 'Test your changes to publish.' : dropped ? 'Results dropped. Shadow mode will show how it does on real requests.' : 'Runs beside your agents first. Nothing changes for requesters.'}
              </p>
            </div>
          ) : null}
          {shadow && run ? (
            <div className="imp-actions">
              <p className="imp-who"><span className="imp-avatar" aria-hidden="true">{initials(rec.by ?? '?')}</span>In shadow mode since {stamp(rec.shadowAt ?? rec.at ?? Date.now())}, by {rec.by}</p>
              <TextButton variant="primary" type="button" onClick={() => setDialog('approve')}>Publish</TextButton>
              <TextButton variant="secondary" type="button" onClick={() => setDialog('stop')}>Stop shadow mode</TextButton>
              <p className="imp-muted">{run.ready ? `Matched your agents on ${Math.round(run.share * 100)}% of requests. Ready to publish.` : `Seen ${run.seen} of ${WATCH_REQUESTS} requests. You can publish now or wait for the full check.`}</p>
            </div>
          ) : null}
          {live && rec.by && rec.at ? (
            <div className="imp-actions">
              <p className="imp-who"><span className="imp-avatar" aria-hidden="true">{initials(rec.by)}</span>Published by {rec.by}, {stamp(rec.at)}</p>
              <TextButton variant="destructive" type="button" onClick={() => setDialog('off')}>Turn off this fix</TextButton>
            </div>
          ) : null}
          {status === 'dismissed' ? (
            <div className="imp-actions">
              <p className="imp-who"><span className="imp-avatar" aria-hidden="true">{initials(rec.by ?? '?')}</span>Dismissed by {rec.by}{rec.at ? `, ${stamp(rec.at)}` : ''}</p>
              {rec.reason ? <p className="imp-muted">{'“'}{rec.reason}{'”'}</p> : null}
              <TextButton variant="secondary" type="button" onClick={() => actions.restore(row.id)}>Restore to New</TextButton>
            </div>
          ) : null}
          {status === 'archived' ? <p className="imp-muted">Auto-archived, no action taken for {ARCHIVE_AFTER_DAYS} days. Read only.</p> : null}
          {rec.reverted ? <p className="imp-muted">Turned off by {rec.reverted.by}, {stamp(rec.reverted.at)}</p> : null}
          <TextButton variant="link" size="mini" type="button" onClick={() => openAssistant('improve', `Why “${row.fix}”?`, row.id)}>Ask my Concierge</TextButton>
        </aside>
      </div>

      {dialog === 'dismiss' ? (
        <Dialog title="Dismiss this insight?" onClose={close} actions={<><TextButton variant="secondary" type="button" onClick={close}>Cancel</TextButton><TextButton variant="primary" type="button" onClick={() => { actions.dismiss(row.id, reason.current?.value); close(); }}>Dismiss</TextButton></>}>
          <p className="imp-muted">{row.fix}</p>
          <label className="imp-field"><span>Reason (optional)</span><textarea ref={reason} rows={3} placeholder="For example: we are replacing this tool soon" /></label>
          <p className="imp-muted">You can restore it later from the Dismissed tab.</p>
        </Dialog>
      ) : null}
      {dialog === 'shadow' ? (
        <Dialog title="Publish to shadow mode?" onClose={close} actions={<><TextButton variant="secondary" type="button" onClick={close}>Cancel</TextButton><TextButton variant="primary" type="button" onClick={() => { actions.startShadow(row.id, changed ? edit : undefined, changed ? current ?? undefined : undefined); close(); }}>Start shadow mode as {PUBLISHER}</TextButton></>}>
          <p><b>Nothing changes for requesters or agents.</b> The fix runs on matching requests beside your agents, and we record what it would have done.</p>
          <Changes items={items} />
          <p className="imp-muted">Applies to: IT Help Desk, {edit.condition.toLowerCase()}.</p>
          <p className="imp-watch">After {WATCH_REQUESTS} requests you see how often it matched your agents. Then publish it, or stop shadow mode.</p>
        </Dialog>
      ) : null}
      {dialog === 'stop' ? (
        <Dialog title="Stop shadow mode?" onClose={close} actions={<><TextButton variant="secondary" type="button" onClick={close}>Keep it running</TextButton><TextButton variant="secondary" type="button" onClick={() => { actions.stopShadow(row.id); close(); }}>Stop shadow mode</TextButton></>}>
          <p>The fix stops running beside your agents and goes back to New. What shadow mode recorded is cleared.</p>
        </Dialog>
      ) : null}
      {dialog === 'approve' ? (
        <Dialog title="Publish this fix?" onClose={close} actions={<><TextButton variant="secondary" type="button" onClick={close}>Cancel</TextButton><TextButton variant="primary" type="button" onClick={() => { actions.publish(row.id, changed ? edit : rec.edit, changed ? current ?? undefined : rec.test); close(); }}>Publish now as {PUBLISHER}</TextButton></>}>
          <p><b>This goes live immediately.</b> Matching requests use it as soon as you confirm.</p>
          {run ? <p className="imp-confirm num">In shadow mode it matched your agents on {run.agreed} of {run.seen} requests ({Math.round(run.share * 100)}%).</p> : null}
          <p className="imp-confirm num">Could free {fteText(pred.fte)} FTE {'·'} {pred.agentHours} h a month{pred.minutesSaved ? ` · ${dur(pred.minutesSaved)} faster per request` : ''}</p>
          <Changes items={items} />
          <p className="imp-muted">Applies to: IT Help Desk, {edit.condition.toLowerCase()}.</p>
          {dropped && current ? <p className="imp-warn">With your changes, {current.total - current.matched} of {current.total} past tickets went wrong in testing.</p> : null}
          <p className="imp-watch">We watch the first {WATCH_REQUESTS} requests. If they do worse than the test, the fix pauses itself, requests go back to agents, and you get an alert.</p>
        </Dialog>
      ) : null}
      {dialog === 'off' ? (
        <Dialog title="Turn off this fix?" onClose={close} actions={<><TextButton variant="secondary" type="button" onClick={close}>Keep it on</TextButton><TextButton variant="destructive" type="button" onClick={() => { actions.turnOff(row.id); close(); }}>Turn off</TextButton></>}>
          <p>Everything goes back to how it was. Requests already handled stay handled. This is recorded with your name.</p>
        </Dialog>
      ) : null}
    </div>
  );
}

function Changes({ items }: { items: { name: string; does: string; kind: 'New' | 'Edit' }[] }) {
  return (
    <ul className="imp-items">
      {items.map((t) => <li key={t.name}><span className={`imp-kind is-${t.kind.toLowerCase()}`}>{t.kind}</span><b>{t.name}</b><span className="imp-muted">{t.does}</span></li>)}
    </ul>
  );
}
