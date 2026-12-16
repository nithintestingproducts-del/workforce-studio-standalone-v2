import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { DRAFT_MS, FINDER_AVATAR, FINDER_NAME, FINDER_VERB, WORKER_SHORT, automatorUrl, finderOf, CONFIDENCE_LABEL, confidenceNote, confidenceOf, insightOf, perWeek, weekRange, isArticle, range, ticketUrl, waitLabel, type WorkflowInsight } from '../improve/workflows/data';
import { ImproveVersionSwitcher } from '../improve/workflows/VersionSwitcher';
import { DismissModal } from '../improve/workflows/DismissModal';
import { InfoTip } from '../improve/workflows/Scorecard';
import { Pill } from '../improve/workflows/shared';
import { SopCard, stageLabel, type SopMode } from '../improve/workflows/SopCard';
import { createWorkflow, dateLabel, dismiss, feedbackOf, executions, foundAt, markRead, restore, saveSop, stageOf, toggleStar, useTick, useWorkflowStore, viewStage, type Record_ } from '../improve/workflows/store';
import { useImproveVersion } from '../improve/workflows/version';
import { FeedbackPanel } from '../improve/workflows/FeedbackPanel';
import '../../onboarding/shell/shell.css';
import '../improve/insights/prd.css';
import '../improve/workflows/workflows.css';
import { ProtoScope } from '../../../index';

/*
  One insight. Who suggests it and for which worker, the star and Dismiss at the top, what you get,
  the problem, the solution (the SOP, changed in your own words, with the one action at its foot)
  and the tickets it came from. A published insight leads with its last 7 days. Creating the workflow
  plays inside the Solution card. No right column, so the page reads top to bottom.
*/

const DAY = 86_400_000;

export default function WorkflowInsightPage() {
  const { id = '' } = useParams();
  const insight = insightOf(id);
  if (!insight) return <Navigate to="/discover/improve" replace />;
  return <Detail key={insight.id} insight={insight} />;
}

/** The same full page, shown inside a worker's own page (Automation Architect): Back returns to that worker's recommendations. */
export function WorkflowInsightIn({ id, back }: { id: string; back: { to: string; label: string } }) {
  const insight = insightOf(id);
  if (!insight) return null;
  // The designer's styles are scoped under the prototype's own wrapper, so the page sits inside it here too.
  return <ProtoScope><Detail key={insight.id} insight={insight} back={back} /></ProtoScope>;
}

function Detail({ insight, back }: { insight: WorkflowInsight; back?: { to: string; label: string } }) {
  const recordOf = useWorkflowStore();
  const record = recordOf(insight.id);
  const [version] = useImproveVersion();
  const v1 = version === 'v1';
  const drafting = stageOf(record) === 'drafting' && !v1;
  useTick(drafting, 120);
  const now = Date.now();
  const stage = viewStage(stageOf(record, now), v1);
  const article = isArticle(insight);
  const finder = finderOf(insight);

  const [asking, setAsking] = useState(false);
  useEffect(() => markRead(insight.id), [insight.id]);
  const [showTickets, setShowTickets] = useState(false);
  const [stuck, setStuck] = useState(false);
  const headRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = headRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setStuck(!entry!.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const steps = record.sop ?? insight.sop;
  const mode: SopMode = v1 ? (stage === 'dismissed' ? 'locked' : 'view') : stage === 'open' ? 'edit' : stage === 'drafting' ? 'building' : stage === 'dismissed' ? 'locked' : 'done';
  const progress = stage === 'drafting' ? Math.min(1, Math.max(0, (now - (record.approvedAt ?? now)) / DRAFT_MS)) : 0;
  const hours = range(weekRange(insight));
  const run = stage === 'published' && !v1 ? executions(insight, record, now) : null;
  const answer = v1 ? feedbackOf(record, stage) : undefined;
  const tickets = perWeek(insight).toLocaleString('en-US');
  const level = confidenceOf(insight);
  const lead = v1
    ? article ? `${insight.worker} could answer this from an article with these sections. Tell us if they are right for your team.` : `${insight.worker} would run these steps instead of agents. Tell us if they are right for your team.`
    : stage === 'drafting'
      ? article ? 'Writing the article from your resolved tickets.' : 'Turning each step into a workflow action.'
      : stage === 'drafted' || stage === 'published'
        ? article ? 'Drafted from your tickets.' : `Each step is matched to an action for ${insight.worker}.`
        : article ? `${insight.worker} could answer this from an article, instead of agents.` : `${insight.worker} would run these steps instead of agents.`;

  return (
    <div className="dsc-home dsc-studio-home dsc-im-page dsc-prd-page wfi-page wfx-detail">
      <div className="wfx-sentinel" ref={headRef} aria-hidden="true" />
      <header className={`wfx-head wfx-pin${stuck ? ' is-stuck' : ''}`}>
        <Link to={back?.to ?? (v1 ? (answer ? '/discover/improve?tab=reviewed' : '/discover/improve') : stage === 'dismissed' ? '/discover/improve?tab=dismissed' : stage === 'open' ? '/discover/improve' : '/discover/improve?tab=tracking')} className="wfi-back">
          ← {back?.label ?? 'All recommendations'}
        </Link>

        <div className="wfx-head-row">
          <h1>{insight.problem}</h1>
          {v1 || stage === 'open' || stage === 'dismissed' ? (
            <div className="wfx-head-acts">
              <TextButton variant="secondary" type="button" aria-pressed={Boolean(record.star)} onClick={() => toggleStar(insight.id)}>
                {record.star ? '★ Saved' : '☆ Save for later'}
              </TextButton>
              {stage === 'open' && !v1 ? (
                <TextButton variant="secondary" type="button" aria-expanded={asking} onClick={() => setAsking(!asking)}>
                  Dismiss
                </TextButton>
              ) : null}
              {stage === 'open' || v1 ? (
                v1 ? (
                  <TextButton
                    variant={answer ? 'secondary' : 'primary'}
                    type="button"
                    onClick={() => document.getElementById('wfx-feedback')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                  >
                    {answer ? 'Feedback sent' : 'Give feedback'}
                  </TextButton>
                ) : (
                  <TextButton variant="primary" type="button" title={insight.title} onClick={() => createWorkflow(insight.id, steps.filter((step) => step.trim()))}>
                    {article ? 'Create article' : 'Create workflow'}
                  </TextButton>
                )
              ) : null}
            </div>
          ) : null}
        </div>
        <p className="wfx-fixline" data-tip={`${FINDER_NAME[finder]} suggests ${FINDER_VERB[finder]} for ${insight.worker}`}>
          {stage !== 'open' && !v1 ? <Pill stage={stage} /> : null}
          <span className="wfx-by-logos" aria-hidden="true">
            <WorkerAvatar worker={FINDER_AVATAR[finder]} size={16} motion="none" />
            <span>→</span>
            <WorkerAvatar worker={WORKER_SHORT[insight.worker]} size={16} motion="none" />
          </span>
          <span>
            Suggested by {FINDER_NAME[finder]} for {insight.worker} · Found {dateLabel(foundAt(insight))}
          </span>
        </p>
      </header>

      {asking && stage === 'open' ? (
        <DismissModal
          onClose={() => setAsking(false)}
          onConfirm={(reason) => {
            dismiss(insight.id, reason);
            setAsking(false);
          }}
        />
      ) : null}

      {stage === 'dismissed' ? (
        <div className="wfx-dbar">
          <span>
            Dismissed{record.reason ? `: “${record.reason}”` : ''}.
          </span>
          <TextButton variant="secondary" type="button" onClick={() => restore(insight.id)}>
            Restore
          </TextButton>
        </div>
      ) : null}

      <ImproveVersionSwitcher />

      <div className="wfx-secs">
        <section className="wfx-sec" aria-labelledby="wfx-problem">
          <div className="wfx-sec-l">
            <h2 id="wfx-problem">Problem</h2>
            <p>{article ? 'How it is answered today' : 'How it works today'}</p>
          </div>
          <div className="wfx-sec-r">
            <p className="wfx-leadtx">{insight.insight}</p>
            <div className="wfx-facts">
              <div>
                <b className="num">{waitLabel(insight.waitHours)}</b>
                <span>median wait today</span>
              </div>
              <div>
                <b className="num">{tickets}</b>
                <span>tickets a week</span>
              </div>
            </div>
          </div>
        </section>

        <section className="wfx-sec" aria-labelledby="wfx-get">
          <div className="wfx-sec-l">
            <h2 id="wfx-get">{run ? 'Last 7 days' : 'What you get'}</h2>
            <p>{run ? `Run by ${insight.worker}` : `Estimated from ${tickets} tickets a week`}</p>
          </div>
          <div className="wfx-sec-r">
            {run ? (
            <section className="wfx-band" aria-label="Last 7 days">
          <div className="wfx-band-head">
            <h2>Last 7 days</h2>
            <span className="wfx-fine">Run by {insight.worker} · refreshed every day</span>
          </div>
          <div className="wfx-band-body">
            <div className="wfx-big3">
              <div>
                <b className="num">{run.last7}</b>
                <span>runs by {insight.worker}</span>
              </div>
              <div>
                <b className="num">{run.hoursSaved7} h</b>
                <span>of agent time saved</span>
              </div>
              <div>
                <b className="num">{Math.round(run.minutes)} min</b>
                <span>saved per ticket</span>
              </div>
            </div>
            <div className="wfx-chart" role="img" aria-label={`Executions per day: ${run.daily.join(', ')}`}>
              {(() => {
                const peak = Math.max(1, ...run.daily);
                return run.daily.map((count, at) => (
                  <div key={at} className={at === 6 ? 'is-today' : ''} title={`${count} executions`}>
                    <i style={{ height: `${Math.max((count / peak) * 100, 4)}%` }} />
                    <span>{at === 6 ? 'Today' : new Date(now - (6 - at) * DAY).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                  </div>
                ));
              })()}
            </div>
          </div>
            </section>
            ) : (
            <section aria-label="What you could get" className="wfx-kpis wfx-strip2">
          <div className="is-gain">
            <b className="num">{hours} h</b>
            <span>
              it saves a week
              <InfoTip label="How is this calculated?" text={`Estimated from ${tickets} tickets a week, times ${insight.mins[0]} to ${insight.mins[1]} minutes of handling time each.`} />
            </span>
          </div>
          <div>
            <b className="num">{range(insight.mins)} min</b>
            <span>it saves on each ticket</span>
          </div>
          <div>
            <b className="num">{CONFIDENCE_LABEL[level]}</b>
            <span>
              confidence
              <InfoTip label="How is the confidence worked out?" text={confidenceNote(insight)} />
            </span>
          </div>
                  </section>
            )}
          </div>
        </section>

        <section className="wfx-sec" aria-labelledby="wfx-solution">
          <div className="wfx-sec-l">
            <h2 id="wfx-solution">{article ? 'Suggested article' : 'Suggested workflow'}</h2>
            <p>
              {steps.length} {article ? 'sections' : 'steps'}
            </p>
          </div>
          <div className="wfx-sec-r">
            <h3 className="wfx-fixhead">{insight.title}</h3>
            <SopCard
              mode={mode}
              steps={steps}
              original={insight.sop}
              onSave={(next) => saveSop(insight.id, next)}
              progress={progress}
              article={article}
              lead={lead}
              footer={v1 ? <FooterV1 insight={insight} record={record} stage={stage} article={article} finder={FINDER_NAME[finder]} /> : <Footer insight={insight} record={record} stage={stage} progress={progress} article={article} onCreate={() => createWorkflow(insight.id, steps.filter((step) => step.trim()))} />}
            />
          </div>
        </section>

        <section className="wfx-sec" aria-labelledby="wfx-seen">
          <div className="wfx-sec-l">
            <h2 id="wfx-seen">Evidence</h2>
            <p className="num">Seen in {tickets} tickets a week</p>
          </div>
          <div className="wfx-sec-r">
            <ul className="wfx-tickets" aria-label="Source tickets">
              {(showTickets ? insight.tickets : insight.tickets.slice(0, 3)).map((ticket) => (
                <li key={ticket}>
                  <a className="num" href={ticketUrl(ticket)} target="_blank" rel="noreferrer">
                    {ticket}
                  </a>
                </li>
              ))}
            </ul>
            {insight.tickets.length > 3 ? (
              <button type="button" className="wfi-link" aria-expanded={showTickets} onClick={() => setShowTickets(!showTickets)}>
                {showTickets ? 'Show fewer tickets' : 'View all tickets'}
              </button>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

/** The foot of the Solution card: the one thing to do for the stage the insight is in. */
function Footer({
  insight,
  record,
  stage,
  progress,
  article,
  onCreate,
}: {
  insight: WorkflowInsight;
  record: Record_;
  stage: ReturnType<typeof stageOf>;
  progress: number;
  article: boolean;
  onCreate: () => void;
}) {
  const where = article ? 'Knowledge Base' : 'Workflow Automator';

  if (stage === 'drafting')
    return (
      <div className="wfx-prog" role="status">
        <div className="wfx-prog-top">
          <span>{stageLabel(progress)}</span>
          <span className="num">{Math.round(progress * 100)}%</span>
        </div>
        <div className="wfx-pbar" aria-hidden="true">
          <i style={{ transform: `scaleX(${progress})` }} />
        </div>
        <p className="wfx-fine">This takes about 2 to 3 minutes. You can leave this page, we will tell you when the draft is ready.</p>
      </div>
    );

  if (stage === 'drafted')
    return (
      <div className="wfx-ready">
        <div>
          <b>{article ? 'Article draft ready' : 'Draft ready to publish'}</b>
          <span>Not published yet.</span>
        </div>
        <TextButton variant="primary" type="button" onClick={() => window.open(automatorUrl(insight.id), '_blank', 'noopener')}>
          Open in {where}
        </TextButton>
      </div>
    );

  if (stage === 'published')
    return (
      <div className="wfx-ready is-live">
        <div>
          <b>Published {record.publishedAt ? dateLabel(record.publishedAt) : 'today'}</b>
          <span>By {record.by ?? 'you'}</span>
        </div>
        <TextButton variant="secondary" type="button" onClick={() => window.open(automatorUrl(insight.id), '_blank', 'noopener')}>
          Open in {where}
        </TextButton>
      </div>
    );

  if (stage === 'dismissed') return <p className="wfx-fine">Dismissed. Restore it to create {article ? 'an article' : 'a workflow'}.</p>;

  return (
    <div className="wfx-create">
      <TextButton variant="primary" type="button" onClick={onCreate}>
        {article ? 'Create article' : 'Create workflow'}
      </TextButton>
      <p className="wfx-safe">
        <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 1.8 3 3.7v4c0 3 2.2 5.3 5 6.5 2.8-1.2 5-3.5 5-6.5v-4z" />
          <path d="m5.8 8 1.6 1.6 2.9-3.2" />
        </svg>
        Nothing changes for requesters until you publish.
      </p>
    </div>
  );
}

/**
 * V1 pilot footer. Feedback is the only action. Items connected or dismissed before the pilot show as answered (Yes, as it is / No).
 */
function FooterV1({ insight, record, stage, article, finder }: { insight: WorkflowInsight; record: Record_; stage: ReturnType<typeof stageOf>; article: boolean; finder: string }) {
  const answer = feedbackOf(record, stage);
  return (
    <div className="wfx-howto" id="wfx-feedback">
      <FeedbackPanel key={answer?.at ?? 'new'} id={insight.id} finder={finder} article={article} feedback={answer} own={Boolean(record.feedback)} />
    </div>
  );
}
