import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Icon, TextButton } from '@freshworks/dew-components';
import { Toast } from '../../../components/ui/Toast';
import { Badge } from '../../../components/ui';
import { ValueHero } from '../../../components/value-hero';
import { useCanViewValue } from '../../../lib/roi/access';
import { crewHero } from '../../../lib/roi/heroView';
import { spendView } from '../../../lib/roi/value';
import { hrs, money, num } from '../../../lib/roi/format';
import { useAssumptions } from '../../../lib/roi/store';
import { Sheet } from '../../onboarding/shell/Sheet';
import { AppsList } from '../home/overview/AppsList';
import { AttentionBanner } from '../home/overview/AttentionBanner';
import { FirstWeek } from '../home/overview/FirstWeek';
import { GrowCrew } from '../home/overview/GrowCrew';
import { HelpArticleCards } from '../home/overview/HelpArticleCards';
import { HomeHero } from '../home/overview/HomeHero';
import { NextSteps } from '../home/overview/NextSteps';
import { OutcomesBars } from '../home/overview/OutcomesBars';
import { PeriodToggle } from '../home/overview/PeriodToggle';
import { WorkerShareCards } from '../home/overview/WorkerShareCards';
import { track } from '../home/overview/analytics';
import { useHomeDevStages } from '../home/overview/devStages';
import type { HelpArticle, NudgeId, WorkerId } from '../home/overview/types';
import { useHomeOverview } from '../home/overview/useHomeOverview';
import OverviewLive from '../overview-live/OverviewLive';
import LiveLanding from '../overview-live/LiveLanding';
import { StudioSetupOverview } from '../rollout/StudioSetupOverview';
import { AdoptBanner, AdoptLanding } from '../adopt/AdoptLanding';
import { useAdoption } from '../../../lib/studio/adoption';
import { useDiscover, useDiscoverMaybe } from '../DiscoverShell';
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

const LIVE_OVERVIEW = true;

/** The Studio's first page is the Setup experience. Once the Studio is live it opens on the live landing page: Regular or Metric (the demo card's choice). */
export default function StudioOverviewPage() {
  const shell = useDiscoverMaybe();
  const adoption = useAdoption();
  // DW Opt-in / Opt-out: an account that has not moved to Workforce Studio lands on "Meet Workforce Studio"; one using it on its current
  // offering sees the until-renewal banner above Setup.
  if (adoption.on && adoption.landing === 'overview') return <AdoptLanding />;
  const page = shell && shell.home.mode === 'live' ? <LiveLanding /> : <SetupOverviewPage />;
  return adoption.on && adoption.banner ? <><AdoptBanner />{page}</> : page;
}

function SetupOverviewPage() {
  const home = useHomeOverview();
  const { openAssistant } = useDiscover();
  const assumptions = useAssumptions();
  const canViewValue = useCanViewValue();
  useHomeDevStages();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const firstVisit = useRef(!homeEntered).current;
  useEffect(() => {
    homeEntered = true;
  }, []);

  const [toast, setToast] = useState<ToastState | null>(null);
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

  // Before launch the Setup Overview takes the whole page (hooks above stay, so the dev Display state still works).
  const before = state === 'notStarted';
  useEffect(() => {
    if (before) setSheet(null);
  }, [before]);
  const firstWeek = phase === 'firstWeek';
  const results = home.results();
  const issue = home.issues[0];

  /* ---- Behaviours ------------------------------------------------------------ */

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
      <AppsList apps={home.apps} onConnect={onConnect} />
      {growCrew}
      {learn}
    </>
  );

  const afterView = (
    <>
      <div className="ovw-crew">
        <HomeHero title="Overview" />
        {attention}
        <div className="ovw-saved">
          <div className="ovw-section-head ovw-saved-head">
            <h3 id="ovw-saved-title">What your crew saved</h3>
            <PeriodToggle value={home.period} onChange={home.setPeriod} />
          </div>
          <ValueHero
            // ROI and payback stay on the Value page, so Home passes no meta line.
            view={{ ...crewHero(results, assumptions, spendView(results.period, assumptions)), meta: undefined }}
            period={results.period}
            badge={
              <Badge tone="success" dot>
                Measured
              </Badge>
            }
            links={
              canViewValue ? (
                <Link className="ovw-link" to={`/discover/value?period=${results.period}`}>
                  See Value
                  <Icon name="ArrowRight" size="sm" color="currentColor" className="ovw-link-arrow" />
                </Link>
              ) : null
            }
            onExplain={openCalc}
            animate
            labelledBy="ovw-saved-title"
          />
        </div>
        <WorkerShareCards workers={home.workers} onOpen={(id) => navigate(WORKER_HREF[id])} intro={firstVisit} />
      </div>
      {nextSteps}
      <AppsList apps={home.apps} onConnect={onConnect} />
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
          <Badge tone="success" dot>
            Measured
          </Badge>
        </p>
        <h3 className="dsc-hm-sheet-title">How we calculate this</h3>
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
        <div className="dsc-hm-sheet-actions">
          <TextButton variant="primary" type="button" onClick={closeSheet}>
            Got it
          </TextButton>
        </div>
      </>
    ) : null;

  // The go-live flow ends on its own "You're live" screen, which stays up after the deploy until the person goes back.
  if (before || params.get('view') === 'live') return <StudioSetupOverview onAskAi={() => openAssistant('home')} />;

  // Live: the Overview is the new live page. The earlier first-week page below is kept for reference.
  if (LIVE_OVERVIEW) return <OverviewLive />;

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
        {firstWeek ? firstWeekView : afterView}
      </motion.div>

      {/* Portalled to <body>: the page sits under `.m-enter`, whose fill-forwards transform makes it the
          containing block of any `position: fixed` child, which confined the sheet to the centre column. */}
      {createPortal(
        <Sheet open={sheet !== null} onClose={closeSheet} label={sheet?.kind === 'calc' ? 'How we calculate this' : sheet?.article.title ?? 'Help article'}>
          <div className="ovw-sheet-body">
            <button type="button" className="onb-sheet-close" onClick={closeSheet}>
              Close
            </button>
            {sheetBody}
          </div>
        </Sheet>,
        document.body,
      )}

      <Toast
        message={toast?.message ?? null}
        action={
          toast?.undo
            ? {
                label: 'Undo',
                onClick: () => {
                  toast.undo?.();
                  window.clearTimeout(toastTimer.current);
                  setToast(null);
                },
              }
            : undefined
        }
      />
    </div>
  );
}
