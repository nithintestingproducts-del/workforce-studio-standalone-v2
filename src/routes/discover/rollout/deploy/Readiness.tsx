import { useState, type ReactNode } from 'react';
import { ChangeSummary } from '../../../../components/versions/ChangeSummary';
import { Popover, TextButton } from '@freshworks/dew-components';
import WorkerGlyph from '../../../../components/WorkerGlyph';
import {
  LAUNCH_APP, WORKER_SLUG, getStudioState, undoAllDeployChanges, undoDeployChange,
  type DeployChange, type DeployIssue, type DeployIssueSubject, type DeployIssueTarget,
} from '../../../../lib/studio';
import { AppMark } from '../../jobs/AppMark';

const Tick = () => (
  <span className="rd-ok" aria-hidden="true">
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </span>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg className="rd-chev" style={{ transform: open ? 'rotate(180deg)' : undefined }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6l6 6" /></svg>
);
const Layers = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l9 5l-9 5l-9-5z" /><path d="M3 13l9 5l9-5" /></svg>;
const Chat = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /></svg>;
const Arrow = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6l-6 6" /></svg>;

/** The thing an item is about, drawn: a worker's own icon, a channel's logo, or a neutral glyph for the workers or channels as a group. */
function Subject({ subject }: { subject: DeployIssueSubject }): ReactNode {
  if (subject.kind === 'worker') return <WorkerGlyph worker={WORKER_SLUG[subject.id]} height={20} />;
  if (subject.kind === 'channel') return <AppMark app={LAUNCH_APP[subject.id]} />;
  return subject.kind === 'workers' ? <Layers /> : <Chat />;
}

/**
 * The one readiness line beside Deploy. Ready: a tick and the words. Not ready: what is left, all at once, each with
 * the thing it is about and the way to fix it. Always a list above the bar, even for one item, so it never changes shape.
 */
export function Readiness({ issues, onFix }: { issues: DeployIssue[]; onFix: (target: DeployIssueTarget) => void }) {
  const [open, setOpen] = useState(false);
  if (!issues.length) {
    return <span className="rd is-ready"><Tick /><b>Ready to deploy</b></span>;
  }
  const n = issues.length;
  return (
    <Popover open={open} onOpenChange={setOpen} placement="top-start" showArrow={false} mainAxisDistance={10}>
      <Popover.Trigger asChild>
        <button type="button" className="rd rd-trigger is-left" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
          <i className="rd-dot" aria-hidden="true" />
          <b>{n === 1 ? '1 thing left' : `${n} things left`}</b>
          <Chevron open={open} />
        </button>
      </Popover.Trigger>
      <Popover.Content className="rd-pop">
        <div role="dialog" aria-label="What is left before you can deploy">
          <header className="rd-head">
            <b>{n === 1 ? 'One thing before you can deploy' : `${n} things before you can deploy`}</b>
            <small>Finish {n === 1 ? 'it' : 'these'} and Deploy turns on.</small>
          </header>
          <ol className="rd-items">
            {issues.map((issue) => (
              <li key={issue.key}>
                <button type="button" className="rd-item" onClick={() => { setOpen(false); onFix(issue.target); }}>
                  <span className="rd-ic" aria-hidden="true"><Subject subject={issue.subject} /></span>
                  <span className="rd-t"><b>{issue.text}</b><small>{issue.hint}</small></span>
                  <span className="rd-go">{issue.fix}<Arrow /></span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </Popover.Content>
    </Popover>
  );
}

/**
 * After a deploy: "3 changes not live yet", and a list of them, workers and channels together. Each says what the update
 * will do and can be undone on its own, and one button puts everything back. This is the only way to discard changes.
 */
export function ChangesLine({ changes, onUndone }: { changes: DeployChange[]; onUndone: (text: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen} placement="top-start" showArrow={false} mainAxisDistance={10}>
      <Popover.Trigger asChild>
        <button type="button" className="rd rd-trigger" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
          <b>{changes.length} {changes.length === 1 ? 'change' : 'changes'}</b><span>not live yet</span>
          <Chevron open={open} />
        </button>
      </Popover.Trigger>
      <Popover.Content className="rd-pop">
        <div role="dialog" aria-label="Changes not live yet">
          <header className="rd-head">
            <b>{changes.length === 1 ? 'One change' : `${changes.length} changes`} not live yet</b>
            <small>Employees see them when you update the deployment.</small>
          </header>
          <ChangeSummary
            changes={changes}
            count={false}
            onUndo={(c) => { undoDeployChange(getStudioState(), c); onUndone(`${c.title} is back to what is live.`); if (changes.length === 1) setOpen(false); }}
          />
          <footer className="rd-foot">
            <TextButton variant="secondary" size="mini" type="button" onClick={() => { undoAllDeployChanges(getStudioState); onUndone('All changes are undone.'); setOpen(false); }}>Discard all changes</TextButton>
          </footer>
        </div>
      </Popover.Content>
    </Popover>
  );
}
