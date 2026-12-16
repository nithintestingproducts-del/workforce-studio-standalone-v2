import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CREW_CHURN_PROGRESS_MS,
  CREW_DRAFT_PROGRESS_MS,
  CREW_STEP_GAP_MS,
  CREW_STEP_LOAD_MS,
  CREW_WAIT_SECTION_DELAY_MS,
  KM_PARALLEL_START_DELAY_MS,
  crewMs,
} from './crewPageTiming';
import { prefersReducedMotionForDemo } from './motionPreference';
export type StepStatus = 'pending' | 'loading' | 'complete';

export type CrewStepCta = {
  label: string;
  variant: 'blue' | 'orange';
  detailPhase:
    | 'crewDetailPreviewWidget'
    | 'crewDetailSla'
    | 'crewDetailZendeskScan'
    | 'crewDetailHelpCenter'
    | null;
};

export type CrewStepView = {
  id: string;
  title: string;
  subtitle: string;
  status: StepStatus;
  progressPercent?: number;
  muted?: boolean;
  cta?: CrewStepCta;
};

const SYS_ADMIN_SAVED_TARGET_MIN = 8 * 60;
const KM_SAVED_TARGET_MIN = 4 * 60;
const INSIGHTS_SAVED_TARGET_MIN = 4 * 60;

function lerpSavedMinutes(progress01: number, targetMin: number): number {
  return Math.round(progress01 * targetMin);
}

function formatSavedLabel(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}

type SysAdminPhase = 0 | 1 | 2 | 3 | 4 | 5 | 6;

type KmPhase = 0 | 1 | 2 | 3 | 4 | 5;

type InsightsPhase = 0 | 1 | 2 | 3 | 4;

export type CrewSequencePace = 'default' | 'studio';

/** Studio welcome must finish the two Digit cards inside 7s. */
const STUDIO_STEP_LOAD_MS = 1100;
const STUDIO_STEP_GAP_MS = 220;
const STUDIO_KM_START_MS = 400;
const STUDIO_DRAFT_MS = 1800;
const STUDIO_TICK_MS = 80;

export function useCrewAtWorkSequence(pace: CrewSequencePace = 'default') {
  const stepLoadMs = pace === 'studio' ? STUDIO_STEP_LOAD_MS : CREW_STEP_LOAD_MS;
  const stepGapMs = pace === 'studio' ? STUDIO_STEP_GAP_MS : CREW_STEP_GAP_MS;
  const kmStartMs = pace === 'studio' ? STUDIO_KM_START_MS : KM_PARALLEL_START_DELAY_MS;
  const draftMs = pace === 'studio' ? STUDIO_DRAFT_MS : CREW_DRAFT_PROGRESS_MS;
  const tickMs = pace === 'studio' ? STUDIO_TICK_MS : crewMs(120);
  const [sysPhase, setSysPhase] = useState<SysAdminPhase>(prefersReducedMotionForDemo() ? 6 : 1);
  const [kmPhase, setKmPhase] = useState<KmPhase>(0);
  const [insightsPhase, setInsightsPhase] = useState<InsightsPhase>(0);
  const [kmStarted, setKmStarted] = useState(false);
  const [waitSectionVisible, setWaitSectionVisible] = useState(prefersReducedMotionForDemo());
  const [draftProgress, setDraftProgress] = useState(0);
  const [churnProgress, setChurnProgress] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  useEffect(() => {
    if (prefersReducedMotionForDemo()) {
      setSysPhase(6);
      setKmStarted(true);
      setKmPhase(5);
      setInsightsPhase(4);
      setWaitSectionVisible(true);
      setDraftProgress(64);
      setChurnProgress(41);
      return;
    }

    clearTimers();
    setSysPhase(1);
    setKmPhase(0);
    setInsightsPhase(0);
    setKmStarted(false);
    setWaitSectionVisible(false);
    setDraftProgress(0);
    setChurnProgress(0);

    schedule(() => setWaitSectionVisible(true), CREW_WAIT_SECTION_DELAY_MS);

    schedule(() => setSysPhase(2), stepLoadMs);

    schedule(() => {
      setKmStarted(true);
      setKmPhase(1);
      schedule(() => setKmPhase(2), stepLoadMs);
    }, kmStartMs);

    return clearTimers;
  }, [kmStartMs, stepLoadMs]);

  useEffect(() => {
    if (prefersReducedMotionForDemo()) return;

    let timeoutId: number | undefined;

    if (sysPhase === 2) {
      timeoutId = window.setTimeout(() => setSysPhase(3), stepGapMs);
    } else if (sysPhase === 3) {
      timeoutId = window.setTimeout(() => setSysPhase(4), stepLoadMs);
    } else if (sysPhase === 4) {
      timeoutId = window.setTimeout(() => setSysPhase(5), stepGapMs);
    } else if (sysPhase === 5) {
      timeoutId = window.setTimeout(() => {
        setSysPhase(6);
        setInsightsPhase(1);
      }, stepLoadMs);
    }

    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [stepGapMs, stepLoadMs, sysPhase]);

  useEffect(() => {
    if (!kmStarted || prefersReducedMotionForDemo()) return;

    if (kmPhase === 2) {
      const id = window.setTimeout(() => setKmPhase(3), stepGapMs);
      return () => window.clearTimeout(id);
    }

    if (kmPhase === 3) {
      const draftDuration = draftMs;
      let elapsed = 0;
      const draftInterval = window.setInterval(() => {
        elapsed += tickMs;
        const p = Math.min(64, Math.round((elapsed / draftDuration) * 64));
        setDraftProgress(p);
        if (elapsed >= draftDuration) {
          window.clearInterval(draftInterval);
          setDraftProgress(64);
          setKmPhase(4);
        }
      }, tickMs);
      return () => window.clearInterval(draftInterval);
    }

    if (kmPhase === 4) {
      const id = window.setTimeout(() => setKmPhase(5), stepLoadMs);
      return () => window.clearTimeout(id);
    }
  }, [draftMs, kmPhase, kmStarted, stepGapMs, stepLoadMs, tickMs]);

  useEffect(() => {
    if (prefersReducedMotionForDemo()) return;

    let timeoutId: number | undefined;

    if (insightsPhase === 1) {
      timeoutId = window.setTimeout(() => setInsightsPhase(2), CREW_STEP_LOAD_MS);
    } else if (insightsPhase === 2) {
      timeoutId = window.setTimeout(() => setInsightsPhase(3), CREW_STEP_GAP_MS);
    }

    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [insightsPhase]);

  useEffect(() => {
    if (prefersReducedMotionForDemo()) return;
    if (insightsPhase !== 3) return;

    const churnDuration = CREW_CHURN_PROGRESS_MS;
    const tickMs = crewMs(120);
    let elapsed = 0;

    const churnInterval = window.setInterval(() => {
      elapsed += tickMs;
      const p = Math.min(41, Math.round((elapsed / churnDuration) * 41));
      setChurnProgress(p);
      if (elapsed >= churnDuration) {
        window.clearInterval(churnInterval);
        setInsightsPhase(4);
      }
    }, tickMs);

    return () => window.clearInterval(churnInterval);
  }, [insightsPhase]);

  const sysAdminComplete = sysPhase >= 6;
  const insightsUnlocked = sysAdminComplete;

  const sysAdminProgress = useMemo(() => {
    if (sysPhase <= 0) return 0;
    if (sysPhase >= 6) return 1;
    return sysPhase / 6;
  }, [sysPhase]);

  const kmProgress = useMemo(() => {
    if (!kmStarted) return 0;
    if (kmPhase >= 5) return 1;
    if (kmPhase <= 1) return 0.05;
    if (kmPhase === 2) return 0.35;
    if (kmPhase === 3 || kmPhase === 4) return 0.35 + (draftProgress / 64) * 0.5;
    return 0.9;
  }, [kmStarted, kmPhase, draftProgress]);

  const insightsProgress = useMemo(() => {
    if (!insightsUnlocked) return 0;
    if (insightsPhase >= 4) return 1;
    if (insightsPhase <= 1) return 0.1;
    if (insightsPhase === 2) return 0.45;
    return 0.45 + (churnProgress / 41) * 0.45;
  }, [insightsUnlocked, insightsPhase, churnProgress]);

  const sysAdminSavedMin = lerpSavedMinutes(sysAdminProgress, SYS_ADMIN_SAVED_TARGET_MIN);
  const kmSavedMin = lerpSavedMinutes(kmProgress, KM_SAVED_TARGET_MIN);
  const insightsSavedMin = lerpSavedMinutes(insightsProgress, INSIGHTS_SAVED_TARGET_MIN);
  const totalSavedMin = sysAdminSavedMin + kmSavedMin + insightsSavedMin;
  const totalSavedHoursLabel = `${Math.min(16, Math.round(totalSavedMin / 60))}hrs of manual work saved`;

  const sysAdminSteps: CrewStepView[] = useMemo(() => {
    const visibleCount = sysPhase >= 5 ? 3 : sysPhase >= 3 ? 2 : sysPhase >= 1 ? 1 : 0;
    const all: CrewStepView[] = [
      {
        id: 'widget',
        title: 'Design your chat widget',
        subtitle: 'Branded and ready to try',
        status: sysPhase >= 2 ? 'complete' : 'loading',
      },
      {
        id: 'sla',
        title: 'SLA improvements to save agent hours',
        subtitle: '38% fewer avoidable SLA breaches',
        status: sysPhase >= 4 ? 'complete' : 'loading',
        cta:
          sysPhase >= 4
            ? {
                label: 'Worth a look',
                variant: 'orange',
                detailPhase: 'crewDetailSla',
              }
            : undefined,
      },
      {
        id: 'scan',
        title: 'Scan ticket forms, macros and triggers',
        subtitle: '312 macros can become 41',
        status: sysPhase >= 6 ? 'complete' : 'loading',
        cta:
          sysPhase >= 6
            ? {
                label: 'See the scan',
                variant: 'blue',
                detailPhase: 'crewDetailZendeskScan',
              }
            : undefined,
      },
    ];
    return all.slice(0, visibleCount);
  }, [sysPhase]);

  const knowledgeSteps: CrewStepView[] = useMemo(() => {
    if (!kmStarted) return [];
    const visibleCount = kmPhase >= 3 ? 3 : kmPhase >= 1 ? 1 : 0;
    const all: CrewStepView[] = [
      {
        id: 'help-center',
        title: 'Review your Zendesk Help Center',
        subtitle: '412 current, 118 older than 2 years',
        status: kmPhase >= 2 ? 'complete' : 'loading',
        cta:
          kmPhase >= 2
            ? {
                label: 'View',
                variant: 'blue',
                detailPhase: 'crewDetailHelpCenter',
              }
            : undefined,
      },
      {
        id: 'draft',
        title: 'Draft articles for your widget',
        subtitle: "Writing in your macros' tone",
        status: kmPhase >= 4 ? 'complete' : 'loading',
        progressPercent: kmPhase >= 3 ? draftProgress : undefined,
      },
      {
        id: 'translate',
        title: 'Translate your top articles',
        subtitle: 'Starts once drafts are approved',
        status: kmPhase >= 5 ? 'complete' : kmPhase >= 4 ? 'loading' : 'pending',
        muted: kmPhase < 4,
      },
    ];
    return all.slice(0, visibleCount);
  }, [kmStarted, kmPhase, draftProgress]);

  const insightsSteps: CrewStepView[] = useMemo(() => {
    if (!insightsUnlocked) return [];
    const visibleCount = insightsPhase >= 3 ? 2 : insightsPhase >= 1 ? 1 : 0;
    const all: CrewStepView[] = [
      {
        id: 'repeat',
        title: 'Find repeat questions in 10,000 tickets',
        subtitle: '68% follow a pattern, about $410K a year',
        status: insightsPhase >= 2 ? 'complete' : 'loading',
        cta:
          insightsPhase >= 2
            ? {
                label: 'View',
                variant: 'blue',
                detailPhase: null,
              }
            : undefined,
      },
      {
        id: 'churn',
        title: 'Spot topics that lead to churn',
        subtitle: 'Comparing 1,284 closed accounts',
        status: insightsPhase >= 4 ? 'complete' : 'loading',
        progressPercent: insightsPhase >= 3 ? churnProgress : undefined,
        cta:
          insightsPhase >= 4
            ? {
                label: 'View',
                variant: 'blue',
                detailPhase: null,
              }
            : undefined,
      },
    ];
    return all.slice(0, visibleCount);
  }, [insightsUnlocked, insightsPhase, churnProgress]);

  const crewSetupComplete = sysPhase >= 6 && kmPhase >= 5;

  return {
    waitSectionVisible,
    sysAdminComplete,
    crewSetupComplete,
    insightsUnlocked,
    sysAdminSavedLabel: `${formatSavedLabel(sysAdminSavedMin)} saved so far`,
    kmSavedLabel: `${formatSavedLabel(kmSavedMin)} saved so far`,
    insightsSavedLabel: `${formatSavedLabel(insightsSavedMin)} saved so far`,
    totalSavedHoursLabel,
    sysAdminSteps,
    knowledgeSteps,
    insightsSteps,
  };
}
