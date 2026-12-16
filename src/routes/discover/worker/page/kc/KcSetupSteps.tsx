import { TextButton } from '@freshworks/dew-components';
import { Badge } from '@/components/ui/Badge';
import { useWorkerPage } from '../context';
import { tabLabel } from '../labels';
import { knowledgeOn, stepDone } from '../derive';
import { selectedTotal } from './scopeTree';
import type { WorkerSnapshot } from '../state';
import type { Step, WorkerProfile } from '../types';
import type { KcLive } from '../kcTypes';
import './kc-setup.css';

export type SetupStepView = {
  step: Step;
  number: number;
  done: boolean;
  warn: boolean;
  summary: string;
};

/** The steps as the page shows them. Scope counts as not done while nothing is in scope (display only). */
export function buildSetupSteps(profile: WorkerProfile, state: WorkerSnapshot, kc: KcLive): SetupStepView[] {
  const on = knowledgeOn(profile, state);
  return profile.steps.map((step, index) => {
    const raw = stepDone(profile, state, step);
    const empty = step.id === 'scope' && on === 0;
    const done = raw && !empty;
    let summary = step.why;
    if (empty) summary = 'Nothing in scope yet';
    else if (step.id === 'scope') summary = `${selectedTotal(state.kcSel).toLocaleString('en-US')} items selected`;
    else if (step.id === 'evidence') summary = kc.scope.evidencePolicy;
    else if (step.id === 'approve') summary = profile.handoff.split('.')[0] ?? step.why;
    return { step, number: index + 1, done, warn: empty, summary };
  });
}

export function SetupRing({ done, total }: { done: number; total: number }) {
  const pct = Math.round((done / total) * 100);
  const r = 24;
  const c = 2 * Math.PI * r;
  return (
    <svg className="wp-ring kcs-ring" viewBox="0 0 58 58" role="img" aria-label={`${done} of ${total} steps ready`}>
      <circle className="kcs-ring-track" cx="29" cy="29" r={r} />
      <circle className={`kcs-ring-bar${pct === 100 ? ' is-full' : ''}`} cx="29" cy="29" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} strokeLinecap="round" transform="rotate(-90 29 29)" />
      <text className="kcs-ring-text" x="29" y="34" textAnchor="middle">{pct}%</text>
    </svg>
  );
}

export function SetupSteps({ views, openId, onToggle, onGo }: {
  views: SetupStepView[];
  openId: string | null;
  onToggle: (id: string) => void;
  onGo: (step: Step) => void;
}) {
  const { profile } = useWorkerPage();
  return (
    <ol className="kcs-steps">
      {views.map(({ step, number, done, warn, summary }) => {
        const open = openId === step.id;
        const tab = tabLabel(profile, step.tab);
        return (
          <li key={step.id} className={`wp-stp${done ? ' is-done' : ''}${open ? ' is-open' : ''}${warn ? ' is-bad' : ''}`}>
            <button type="button" className="wp-sth" aria-expanded={open} aria-controls={`kcs-body-${step.id}`} onClick={() => onToggle(step.id)}>
              <span className="wp-stn" aria-hidden="true">{done ? '✓' : number}</span>
              <span className="l"><b>{step.title}</b><span>{summary}</span></span>
              <span className="wp-where">{tab}</span>
              <Badge tone={done ? 'success' : warn ? 'warning' : 'neutral'}>{warn ? 'Needs attention' : done ? 'Done' : 'Required'}</Badge>
              <i className="wp-chev" aria-hidden="true" />
            </button>
            <div className="wp-stb" id={`kcs-body-${step.id}`}>
              <div className="wp-why">
                <div><div className="wp-eyebrow">Why it matters</div><p>{step.why}</p></div>
                <div><div className="wp-eyebrow">Without it</div><p>{step.without}</p></div>
              </div>
              <div className="wp-sta">
                <TextButton variant={done ? 'secondary' : 'primary'} size="default" type="button" onClick={() => onGo(step)}>{done ? 'Review' : 'Do it'} in {tab}</TextButton>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
