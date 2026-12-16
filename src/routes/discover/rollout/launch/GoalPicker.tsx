import { TextButton } from '@freshworks/dew-components';
import { StatusTag } from '../../../../components/ui/StatusTag';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import {
  LAUNCH_APP, USE_CASE_ORDER, WORKER_SLUG, countLabel, estimateFor, teamOf, useCaseList, workerById,
  type UseCaseId, type WorkerId,
} from '../../../../lib/studio';
import { AppMark } from '../../jobs/AppMark';

const Tick = ({ size = 11 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
const short = (id: WorkerId) => workerById(id).name;

/** The overlapping avatars and the names underneath, the same in every row. */
function Team({ ids }: { ids: WorkerId[] }) {
  return (
    <p className="gp-team">
      <span className="gp-stack" aria-hidden="true">{ids.map((id) => <WorkerAvatar key={id} worker={WORKER_SLUG[id]} size={26} motion="none" />)}</span>
      <span><b>{countLabel(ids.length)}</b> <span aria-hidden="true">·</span> {ids.map((id) => short(id)).join(', ')}</span>
    </p>
  );
}

/**
 * The first thing on the Overview: what would you like to automate. Each row is one use case with the digital workers it
 * needs, and Set up opens Review, test, deploy for that choice only. The scene on the left is decorative; the text repeats it.
 */
export function GoalPicker({ live, onPick, onMeet }: { live: UseCaseId[]; onPick: (ids: UseCaseId[]) => void; onMeet: (id: WorkerId) => void }) {
  const all = [...USE_CASE_ORDER];
  const allTeam = teamOf(all);
  const allLive = all.every((id) => live.includes(id));

  return (
    <section aria-labelledby="lc-goal-h" className="gp">
      <header className="gp-head">
        <p className="lc-welcome">Welcome, Nithin</p>
        <h1 id="lc-goal-h" tabIndex={-1} className="lc-h1">What would you like to automate?</h1>
        <p className="lc-sub">Choose one to start. Each comes with the digital workers it needs, already set up for Acme Corp.</p>
      </header>

      <ul className="gp-rows">
        {useCaseList().map((uc) => {
          const isLive = live.includes(uc.id);
          const lead = uc.example.leadWorker;
          return (
            <li key={uc.id} className="lc-card gp-row">
              <div className="gp-scene" style={{ background: uc.tint }} aria-hidden="true">
                {uc.example.kind === 'article' ? (
                  <span className="gp-doc"><AppMark app={LAUNCH_APP.fskb} /><b>{uc.example.request}</b></span>
                ) : (
                  <span className="gp-ask">{uc.example.request}</span>
                )}
                <span className="gp-out">
                  <WorkerAvatar worker={WORKER_SLUG[lead]} size={22} motion="none" />
                  <span>{uc.example.result}</span>
                  <span className="gp-tick"><Tick /></span>
                </span>
              </div>
              <div className="gp-body">
                <div className="gp-titles">
                  <h2>{uc.title}</h2>
                  {isLive ? <StatusTag variant="green">Live</StatusTag> : uc.tag ? <span className="gp-tag">{uc.tag}</span> : null}
                </div>
                <p className="gp-outcome">{uc.outcome}</p>
                <Team ids={uc.workers} />
              </div>
              <div className="gp-act">
                <TextButton variant="secondary" type="button" aria-label={`${isLive ? 'Manage' : 'Set up'}: ${uc.title}`} suffixIcon="ArrowRight" onClick={() => onPick([uc.id])}>{isLive ? 'Manage' : 'Set up'}</TextButton>
                <small>{isLive ? 'Live now' : estimateFor(uc.workers.length)}</small>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="gp-or"><span>Or do it all at once</span></p>

      <div className="lc-card gp-row gp-all">
        <div className="gp-scene gp-scene-all" aria-hidden="true">
          <span className="gp-stack gp-stack-lg">{allTeam.map((id) => <WorkerAvatar key={id} worker={WORKER_SLUG[id]} size={34} motion="none" />)}</span>
          <span className="gp-out">
            <span>Every request, end to end</span>
            <span className="gp-tick"><Tick /></span>
          </span>
        </div>
        <div className="gp-body">
          <div className="gp-titles">
            <h2 id="gp-all-h">Automate all of it</h2>
            {allLive ? <StatusTag variant="green">Live</StatusTag> : null}
          </div>
          <p className="gp-outcome">All four, end to end. Workers pass work to each other, and your team steps in only when needed.</p>
          <Team ids={allTeam} />
        </div>
        <div className="gp-act">
          <TextButton variant="primary" type="button" aria-label={allLive ? 'Manage everything' : 'Set up everything'} suffixIcon="ArrowRight" onClick={() => onPick(all)}>{allLive ? 'Manage everything' : 'Set up everything'}</TextButton>
          <small>{estimateFor(allTeam.length)}</small>
        </div>
      </div>

      <p className="gp-meet">Want to see who they are first? <button type="button" onClick={() => onMeet('wc')} aria-haspopup="dialog">Meet Concierge</button></p>
    </section>
  );
}
