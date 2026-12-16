import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { LAUNCH, WORKER_SLUG, countLabel, type WorkerId } from '../../../../lib/studio';
import { AppMark } from '../../jobs/AppMark';
import '../../jobs/jobs.css';

/** You're live: who is live, where employees can ask, and what to do next. */
export function LaunchLive({ channels, hand, workers, talks, approver, onBack, onActivity, onMore }: {
  channels: string; hand: string; workers: WorkerId[]; /** Whether employees can ask, which is only so when Concierge went live. */ talks: boolean; approver: string;
  onBack: () => void; onActivity: () => void; onMore: () => void;
}) {
  return (
    <div className="lc-live">
      <span className="lc-bigtick lc-pop" aria-hidden="true"><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
      <h1 id="lc-live-h" tabIndex={-1} className="lc-h1">You’re live</h1>
      <p className="lc-livesub">{talks ? <>Employees can ask in {channels} now. Anything the workers can’t finish goes to {hand}.</> : <>{countLabel(workers.length)} {workers.length === 1 ? 'is' : 'are'} watching your knowledge base now. Nothing publishes until {approver} approve it.</>}</p>
      <ul aria-label="Workers now live" className="lc-chips lc-center">
        {workers.map((id) => <li key={id} className="lc-chip-s"><WorkerAvatar worker={WORKER_SLUG[id]} size={28} motion="none" />{LAUNCH[id as 'wc'].short}<i aria-hidden="true" /></li>)}
      </ul>
      <div className="lc-next">
        {talks ? <a href="https://slack.com" target="_blank" rel="noopener noreferrer" className="lc-nextc"><AppMark app="Slack" /><b>Try it in Slack</b><small>Ask in #it-help.<span className="lc-sr"> Opens in a new tab.</span></small></a> : null}
        <button type="button" className="lc-nextc" onClick={onActivity}><span className="lc-nexti" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0066CC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h4l3-8l4 16l3-8h4" /></svg></span><b>Watch live activity</b><small>Every conversation, step by step.</small></button>
        {talks ? <button type="button" className="lc-nextc" onClick={onMore}><span className="lc-nexti" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0066CC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg></span><b>Add Teams or the portal</b><small>Same workers, more places.</small></button> : <button type="button" className="lc-nextc" onClick={onMore}><span className="lc-nexti" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0066CC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg></span><b>Automate something else</b><small>Same workers, more to do.</small></button>}
      </div>
      <div className="lc-btnrow lc-center">
        <TextButton variant="secondary" type="button" onClick={onBack}>Back to overview</TextButton>
      </div>
    </div>
  );
}
