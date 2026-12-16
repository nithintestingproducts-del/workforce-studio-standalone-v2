import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { useWorkerPage } from '../context';
import { buildSetupSteps, SetupRing, SetupSteps } from './KcSetupSteps';
import { KcSetupPeek } from './KcSetupPeek';
import { KcSetupJobs, KcSetupLearn } from './KcSetupJobs';
import { useKc } from './useKc';
import './kc-setup.css';

/** Knowledge Curator Setup: five steps, a preview of Live, and what it can do. Go live stays in the header. */
export function KcSetupChecklist() {
  const { goto } = useWorkerPage();
  const { kc, state, profile } = useKc();
  const [openId, setOpenId] = useState<string | null>(null);
  const [peek, setPeek] = useState(false);
  const views = buildSetupSteps(profile, state, kc);
  const done = views.filter((view) => view.done).length;
  const allReady = views.every((view) => view.done);

  return (
    <div className="kcs">
      <KcSetupPeek kc={kc} open={peek} onToggle={() => setPeek((value) => !value)} />
      <section className="ui-card is-raised pad-none wp-ready kcs-card" aria-labelledby="kcs-title">
        <div className="wp-rh">
          <div className="wp-rl">
            <SetupRing done={done} total={views.length} />
            <div>
              <h2 id="kcs-title">Get Knowledge Curator ready</h2>
              <p className="wp-d kcs-lead">Three short steps. Nothing is published without you. <Badge tone="info">{kc.example.label}</Badge></p>
            </div>
          </div>
        </div>
        {allReady ? (
          <div className="kcs-ready" role="status">
            <span className="kcs-ready-mark" aria-hidden="true">✓</span>
            <p><b>Ready to go live.</b> Use Go live at the top of the page when you are ready. Nobody sees anything until you do.</p>
          </div>
        ) : null}
        <SetupSteps views={views} openId={openId} onToggle={(id) => setOpenId((cur) => (cur === id ? null : id))} onGo={goto} />
      </section>
      <KcSetupJobs jobs={kc.jobs} />
      <KcSetupLearn />
    </div>
  );
}
