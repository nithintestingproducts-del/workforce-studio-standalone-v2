import { useNavigate } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import { WORKERS } from '../../../prototype/routes/discover/improve/insights/data';
import { METAS, recordOf, sumOpportunity } from '../../../prototype/routes/discover/improve/insights/prd';
import { HISTORY } from './data';
import { Estimate } from './SetupParts';
import { useStudio, workerPath } from '../../../lib/studio';
import { SetupEmpty } from './SetupEmpty';
import { useAdoptLock } from '../../../lib/studio/adoption';

/**
 * Improve before Automation Architect is deployed: it has nothing to recommend yet, so one line says what appears and what starts it.
 * The button goes to where Automation Architect's setup stands: its setup while a step is open, its review and deploy once it is ready.
 */
export function SetupImprove() {
  const state = useStudio();
  const ready = Boolean(state.ready.aa);
  const lock = useAdoptLock();
  return (
    <SetupEmpty title="Improve" lede="Recommended changes that help your digital workers do more." art="improve"
      heading="Finish setup to start improving"
      body="Once Automation Architect is deployed, it reads your resolved tickets and recommends what to improve here."
      cta={ready ? 'Review and deploy' : 'Continue setup'}
      to={ready ? workerPath('aa', 'go-live') : workerPath('aa')}
      lockTip={ready && lock.locked ? lock.deployTip : undefined} />
  );
}

const range = (lo: number, hi: number) => `${lo.toFixed(1)}–${hi.toFixed(1)}`;

/**
 * The one thing Improve adds while the Studio is in Setup: a banner saying what the account's history already holds. The page under it
 * is the live Improve page, untouched, so the banner counts what that page counts: the fixes still waiting to be reviewed or in shadow
 * mode, and the same FTE sum its "Still possible" figure uses.
 */
export function SetupImproveBanner() {
  const navigate = useNavigate();
  const open = METAS.map((m) => m.insight).filter((i) => i.worker === 'aa' && ['new', 'shadow'].includes(recordOf(i.id).status));
  const [low, high] = sumOpportunity(open).fte;
  const n = open.length;
  const analysing = HISTORY.checked < HISTORY.groups;
  return (
    <section className="su-found" aria-label="What we found in your account">
      <div className="su-found-copy">
        <h2>{n} automation {n === 1 ? 'opportunity' : 'opportunities'} found in your account</h2>
        <p className="su-note">
          From {HISTORY.tickets.toLocaleString('en-US')} tickets over the last {HISTORY.days} days, found by {WORKERS.if.name} and designed by {WORKERS.aa.name}.
          {analysing ? ` Still analysing: ${HISTORY.checked} of ${HISTORY.groups} groups checked, so more may appear.` : ''}
        </p>
      </div>
      <div className="su-found-save">
        <span className="su-found-lab">Could save <Estimate /></span>
        <p className="su-found-fte">{range(low, high)}<small> FTE</small></p>
      </div>
      <TextButton variant="secondary" type="button" onClick={() => navigate('/discover/overview')}>Continue setup</TextButton>
    </section>
  );
}
