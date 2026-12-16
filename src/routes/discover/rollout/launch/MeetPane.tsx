import { useLocation, useNavigate } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { LAUNCH, LAUNCH_APP, launchHand, useStudio, WORKER_SLUG, workerById, workerPath, workerStatus, type WorkerId } from '../../../../lib/studio';
import { AppMark } from '../../jobs/AppMark';
import '../../jobs/jobs.css';
import '../../try/try.css';
import './launch.css';

const Tick = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ color: 'var(--color-text-semantic-success)' }} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="lc-li-ic"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
const No = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ color: 'var(--color-text-secondary)' }} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="lc-li-ic"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M6 6l12 12" /></svg>;
const CloseIcon = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>;

/**
 * "Meet a worker": what it does, what it won't, what it reads, and when a person takes over.
 * Docked in the shared right-hand column (the same slot Try and the assistant use), not a modal
 * over a scrim, so every such detail view in the product opens the same way.
 */
export function MeetPane({ worker, onClose }: { worker: WorkerId; onClose: () => void }) {
  const studio = useStudio();
  const navigate = useNavigate();
  // Already inside this worker: its own page is where you finish setting up, so the button would only point back here.
  const inside = useLocation().pathname.startsWith(`/discover/agents/${WORKER_SLUG[worker]}/`);
  const status = workerStatus(studio, worker);
  const hand = launchHand(studio);
  const name = workerById(worker).name;
  if (!(worker in LAUNCH)) return null;
  const data = LAUNCH[worker as keyof typeof LAUNCH];
  const sources = [...data.know, ...data.tools];

  return (
    <aside className="dsc-assistant mt-pane" aria-label={`Meet ${name}`}>
      <header className="tr-head">
        <span className="tr-id">
          <button type="button" className="tr-icon" aria-label="Close" onClick={onClose}><CloseIcon /></button>
          <span className="tr-settle">
            <WorkerAvatar worker={WORKER_SLUG[worker]} size="xs" motion="none" />
            <b>{name}</b>
          </span>
        </span>
      </header>
      <div className="tr-log lc-sheet-body">
        <div className="tr-hero">
          <span className="tr-hero-mark"><WorkerAvatar worker={WORKER_SLUG[worker]} size="xl" motion="none" /></span>
          <h2>{name}</h2>
          <p>{data.mission}</p>
        </div>
        <div className="lc-eg">
          <p>Example</p>
          <p className="lc-eg-q">{data.ask}</p>
          <p className="lc-eg-a">{data.answer}</p>
        </div>
        <div><h3>What it does</h3><ul>{data.jobs.map((job) => <li key={job}><Tick />{job}</li>)}</ul></div>
        <div><h3>What it won’t do</h3><ul>{data.wont.map((item) => <li key={item}><No />{item}</li>)}</ul></div>
        <div>
          <h3>Reads and uses</h3>
          <ul className="lc-src">{sources.map(([key, detail]) => <li key={key + detail}><AppMark app={LAUNCH_APP[key]} /><span><b>{LAUNCH_APP[key]}</b><small>{detail}</small></span></li>)}</ul>
        </div>
        <div><h3>{data.whenTitle ?? `Hands over to ${hand ?? 'your team'} when`}</h3><ul>{data.when.map((item) => <li key={item}><i aria-hidden="true" className="lc-dot-amber" />{item}</li>)}</ul></div>
      </div>
      {inside ? null : (
        <footer className="lc-meet-foot">
          <TextButton variant="primary" type="button" suffixIcon="ArrowRight" onClick={() => { onClose(); navigate(workerPath(worker)); }}>
            {status === 'setting-up' ? `Finish setting up ${name}` : `Open ${name}`}
          </TextButton>
        </footer>
      )}
    </aside>
  );
}
