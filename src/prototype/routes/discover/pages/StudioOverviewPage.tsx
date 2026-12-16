import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Icon, Modal, TextButton } from '@freshworks/dew-components';
import { Toast } from '../../../components/ui/Toast';
import { Badge } from '../../../components/ui';
import { RoiCalculator } from '../../../components/roi-calculator';
import { fte, hrs, money, num } from '../../../lib/roi/format';
import { periodLead } from '../../../lib/roi/periods';
import { useAssumptions } from '../../../lib/roi/store';
import { CountNumber } from '../home/overview/CountNumber';
import { Sheet } from '../../onboarding/shell/Sheet';
import { AppsList } from '../home/overview/AppsList';
import { AttentionBanner } from '../home/overview/AttentionBanner';
import { FirstWeek } from '../home/overview/FirstWeek';
import { GrowCrew } from '../home/overview/GrowCrew';
import { HelpArticleCards } from '../home/overview/HelpArticleCards';
import { HomeHero } from '../home/overview/HomeHero';
import { HowItFitsTogether } from '../home/overview/HowItFitsTogether';
import { NextSteps } from '../home/overview/NextSteps';
import { OutcomesBars } from '../home/overview/OutcomesBars';
import { PeriodToggle } from '../home/overview/PeriodToggle';
import { SavingsEstimateBanner } from '../home/overview/SavingsEstimateBanner';
import { SetupChecklist } from '../home/overview/SetupChecklist';
import { ValueStrip } from '../home/overview/ValueStrip';
import { WorkerShareCards } from '../home/overview/WorkerShareCards';
import { track } from '../home/overview/analytics';
import { SherpaOverview } from '../home/sherpa/SherpaOverview';
import { useHomeDevStages } from '../home/overview/devStages';
import type { HelpArticle, NudgeId, StepId, WorkerId } from '../home/overview/types';
import { useHomeOverview } from '../home/overview/useHomeOverview';
import '../home/home.css';

/** True only for the first time Home is shown in a session: the fade plays on a switch, not on every visit. */
let homeEntered = false;

const EASE = [0.23, 1, 0.32, 1] as const;

/** Where "Open {worker}" goes: that worker's overview. */
const WORKER_HREF: Record<WorkerId, string> = {
  conc: '/discover/agents/concierge/overview',
  tr: '/discover/agents/resolver/overview',
  kc: '/discover/agents/curator/overview',
};

type ToastState = { message: string; undo?: () => void };
type SheetState = { kind: 'help'; article: HelpArticle } | { kind: 'calc' } | null;

export default function StudioOverviewPage() {
  const home = useHomeOverview();
  const assumptions = useAssumptions();
  useHomeDevStages();
  const navigate = useNavigate();
  // The Sherpa overview leads once live. `?view=classic` keeps the earlier results page reachable.
  const classic = useSearchParams()[0].get('view') === 'classic';
  const firstVisit = useRef(!homeEntered).current;
  useEffect(() => {
    homeEntered = true;
  }, []);

  const [toast, setToast] = useState<ToastState | null>(null);
  const [launchOpen, setLaunchOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetState>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  /** 4 seconds with Undo, 2.4 without. */
  const showToast = useCallback((message: string, undo?: () => void) => {
    window.clearTimeout(toastTimer.current);
    setToast({ message, undo });
    toastTimer.current = window.setTimeout(() => setToast(null), undo ? 4000 : 2400);
  }, []);

  const { state, phase } = home;
  useEffect(() => {
    track({ name: 'home_viewed', state });
  }, [state]);

  // Switching stage swaps the page body, so the scroll container starts again at the top.
  const viewKey = `${state}-${phase}`;
  useEffect(() => {
    document.getElementById('discover-main')?.scrollTo(0, 0);
  }, [viewKey]);

  const before = state === 'notStarted';
  const firstWeek = !before && phase === 'firstWeek';
  const results = home.results();
  const issue = home.issues[0];

  /* ---- Behaviours ------------------------------------------------------------ */

  const onStep = (id: StepId) => {
    const step = home.steps.find((item) => item.id === id);
    if (!step) return;
    home.completeStep(id);
    showToast(home.toast.stepOpened(step.target), () => home.undoStep(id));
  };

  const onStart = () => {
    setLaunchOpen(false);
    home.startCrew();
    showToast(home.toast.started);
  };

  const onConnect = (id: Parameters<typeof home.connectApp>[0]) => {
    void home.connectApp(id).then((name) => {
      if (name) showToast(home.toast.connected(name));
    });
  };

  const onNudge = (id: NudgeId) => {
    home.actNudge(id);
    showToast(home.nudgeToast[id], () => home.undoNudge(id));
  };

  const onGrow = (id: string) => {
    const item = home.grow.find((entry) => entry.id === id);
    if (!item) return;
    if ('nudge' in item) onNudge(item.nudge);
    else showToast(item.toast);
  };

  const onReconnect = () => {
    if (!issue) return;
    home.reconnect();
    showToast(home.toast.reconnected(issue.appName));
  };

  const openHelp = (article: HelpArticle | undefined) => {
    if (!article) return;
    track({ name: 'help_opened', article: article.title });
    setSheet({ kind: 'help', article });
  };

  const openCalc = () => {
    track({ name: 'roi_calculation_opened' });
    setSheet({ kind: 'calc' });
  };

  /* ---- Sections shared by more than one view --------------------------------- */

  const helpHead = (title: string, sub?: string) => (
    <div className="ovw-section-head">
      <div>
        <h3>{title}</h3>
        {sub ? <p>{sub}</p> : null}
      </div>
    </div>
  );

  const attention = issue ? (
    <AttentionBanner title={issue.title} message={issue.message} actionLabel={issue.cta} onAction={onReconnect} />
  ) : null;

  const nextSteps = (
    <NextSteps
      nudges={home.nudges}
      totalHours={home.nudgeHours}
      onAct={onNudge}
      onSeeAll={() => navigate('/discover/improve')}
    />
  );

  /* ---- Before launch --------------------------------------------------------- */

  const beforeView = (
    <>
      <HomeHero
        title={`Welcome, ${home.user.name}`}
        subtitle="Your crew isn’t running yet. Nothing changes for employees until you start it."
      />
      <SavingsEstimateBanner
        estimate={home.estimate}
        requestCount={home.requestCount}
        rate={home.rate}
        onExplain={openCalc}
      />
      <SetupChecklist
        steps={home.steps}
        progressPct={home.progressPct}
        nextStep={home.nextStep}
        onStep={onStep}
        onLaunch={() => setLaunchOpen(true)}
      />
      <HowItFitsTogether items={home.fit} onRead={(id) => openHelp(home.help.all.find((article) => article.id === id))} />
      <AppsList apps={home.apps} mode="all" onConnect={onConnect} />
      <section className="ovw-section">
        {helpHead('Help to get started', 'Short and plain. Each one is also linked where you need it.')}
        <HelpArticleCards articles={home.help.before} onOpen={openHelp} />
        <div>
          <TextButton
            variant="link"
            size="default"
            type="button"
            onClick={() => showToast('Opens the full help centre (demo)')}
          >
            All {home.help.all.length} articles
          </TextButton>
        </div>
      </section>
    </>
  );

  /* ---- After launch ---------------------------------------------------------- */

  const learn = (
    <section className="ovw-section">
      {helpHead('Learn')}
      <HelpArticleCards articles={home.help.after} onOpen={openHelp} />
    </section>
  );

  const growCrew = <GrowCrew items={home.grow} onAct={onGrow} />;

  // The first week has no measured hours yet: today's counts and a checklist stand in for the charts.
  const firstWeekView = (
    <>
      <HomeHero title={`Welcome, ${home.user.name}`} subtitle={home.toast.started} />
      {attention}
      <FirstWeek
        title={home.firstWeek.title}
        lead={home.firstWeek.lead}
        today={home.firstWeek.today}
        checklistTitle={home.firstWeek.checklistTitle}
        checklist={home.firstWeek.checklist.map((item) => ({
          ...item,
          done:
            item.id === 'drafts'
              ? !home.nudges.some((nudge) => nudge.id === 'kb')
              : item.id === 'apps'
                ? home.skippedApps.length === 0
                : false,
        }))}
      />
      {nextSteps}
      <AppsList apps={home.apps} mode="skipped" onConnect={onConnect} />
      {growCrew}
      {learn}
    </>
  );

  const afterView = (
    <>
      <div className="ovw-crew">
        <HomeHero
          title={
            <>
              {periodLead(home.period)} your Digits gave back <CountNumber value={results.hours} format={num} /> hrs, the equivalent of{' '}
              {fte(results.fte)} {fte(results.fte) === '1.0' ? 'FTE' : 'FTEs'}.
            </>
          }
          subtitle={results.compare.charAt(0).toUpperCase() + results.compare.slice(1)}
        />
        {attention}
        <div className="ovw-saved">
          <div className="ovw-section-head ovw-saved-head">
            <h3>What your crew saved</h3>
            <PeriodToggle value={home.period} onChange={home.setPeriod} />
          </div>
          <ValueStrip results={results} rate={home.rate} onExplain={openCalc} />
        </div>
        <WorkerShareCards workers={home.workers} onOpen={(id) => navigate(WORKER_HREF[id])} intro={firstVisit} />
      </div>
      {nextSteps}
      <AppsList apps={home.apps} mode="skipped" onConnect={onConnect} />
      <div className="ovw-grid-2">
        <OutcomesBars rows={home.outcomes.rows} note={home.outcomes.note} periodLabel={results.label} />
        {growCrew}
      </div>
      {learn}
    </>
  );

  /* ---- Sheet and modal content ----------------------------------------------- */

  const closeSheet = () => setSheet(null);

  const sheetBody =
    sheet?.kind === 'help' ? (
      <>
        <p className="dsc-hm-sheet-meta">
          <Icon name={sheet.article.kind === 'vid' ? 'Video' : 'Article'} size="sm" color="var(--color-icon-secondary)" />
          {sheet.article.length}
        </p>
        <h3 className="dsc-hm-sheet-title">{sheet.article.title}</h3>
        {sheet.article.kind === 'vid' ? (
          <div className="dsc-hm-sheet-video">
            <Icon name="Video" size="md" color="var(--color-icon-secondary)" />
            <span>Video plays here</span>
          </div>
        ) : null}
        <p>{sheet.article.blurb}.</p>
        <div className="dsc-hm-sheet-actions">
          <TextButton variant="primary" type="button" onClick={closeSheet}>
            Got it
          </TextButton>
        </div>
      </>
    ) : sheet?.kind === 'calc' ? (
      <>
        <p className="dsc-hm-sheet-meta">
          <Badge tone={before ? 'neutral' : 'success'} dot>
            {before ? 'Estimate' : 'Measured'}
          </Badge>
        </p>
        <h3 className="dsc-hm-sheet-title">How we calculate this</h3>
        {before ? (
          <RoiCalculator
            mode="data"
            layout="compact"
            allowModeSwitch
            hideAfterLaunchCta
            seed={{ rate: assumptions.rate, hoursPerMonth: assumptions.hoursPerMonth }}
          />
        ) : (
          <>
            <p>These figures are measured from what your crew handled. {results.label}.</p>
            <ul className="dsc-hm-sheet-list">
              <li>Hours = what each worker handled, added together.</li>
              <li>Saved = hours × your hourly cost. Yours is {money(assumptions.rate)} an hour.</li>
              <li>Return on investment = (saved − crew cost) ÷ crew cost.</li>
              <li>Paid for itself in = crew cost ÷ what the crew saves each day.</li>
              <li>People = hours ÷ {num(assumptions.hoursPerMonth)}, scaled to the period.</li>
            </ul>
            <p>
              Solved counts only work confirmed by the person, or with no reply in 24 hours, and not reopened.
            </p>
            <p>
              For you that is {hrs(results.hours)}, {money(results.saved)} saved, against a crew cost of{' '}
              {money(results.cost)}.
            </p>
          </>
        )}
        <div className="dsc-hm-sheet-actions">
          <TextButton variant="primary" type="button" onClick={closeSheet}>
            Got it
          </TextButton>
        </div>
      </>
    ) : null;

  return (
    <div className="dsc-home dsc-studio-home">
      {/* Switching state swaps the whole picture with one short fade. */}
      <motion.div
        key={viewKey}
        className="ovw"
        initial={firstVisit ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: EASE }}
      >
        {before ? beforeView : firstWeek ? firstWeekView : classic ? afterView : <SherpaOverview home={home} onNudge={onNudge} />}
      </motion.div>

      <Modal open={launchOpen} onOpenChange={setLaunchOpen}>
        <Modal.Content size="sm">
          <Modal.Header title={home.launch.title} description={home.launch.lead} />
          <Modal.Body>
            <dl className="dsc-hm-kv">
              {home.launch.rows.map((row) => (
                <div key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </Modal.Body>
          <Modal.Footer>
            <TextButton variant="secondary" type="button" onClick={() => setLaunchOpen(false)}>
              {home.launch.cancel}
            </TextButton>
            <TextButton variant="primary" type="button" onClick={onStart}>
              {home.launch.confirm}
            </TextButton>
          </Modal.Footer>
        </Modal.Content>
      </Modal>

      {/* Portalled to <body>: the page sits under `.m-enter`, whose fill-forwards transform makes it the
          containing block of any `position: fixed` child, which confined the sheet to the centre column. */}
      {createPortal(
        <div className="proto"><Sheet open={sheet !== null} onClose={closeSheet} label={sheet?.kind === 'calc' ? 'How we calculate this' : sheet?.article.title ?? 'Help article'}>
          <div className="ovw-sheet-body">
            <button type="button" className="onb-sheet-close" onClick={closeSheet}>
              Close
            </button>
            {sheetBody}
          </div>
        </Sheet></div>,
        document.body,
      )}

      <Toast
        message={toast?.message ?? null}
        action={
          toast?.undo ? (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                window.clearTimeout(toastTimer.current);
                setToast(null);
              }}
            >
              Undo
            </button>
          ) : undefined
        }
      />
    </div>
  );
}
