import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEPLOY_OPT_IN_TIP, resetAdoption, setAdoptOn, setDecision, setPrefs, useAdoptLock } from './adoption';

const lockNow = () => {
  let out = { locked: false, tip: '', deployTip: '' };
  const Probe = () => { out = useAdoptLock(); return null; };
  renderToStaticMarkup(<Probe />);
  return out;
};

describe('Workforce Studio switched off blocks deploying', () => {
  beforeEach(() => { resetAdoption(); setAdoptOn(false); setPrefs({ studioOn: true }); });

  it('is unlocked while Workforce Studio is on, with or without the demo scenario', () => {
    expect(lockNow().locked).toBe(false);
    setAdoptOn(true); setDecision('optedIn');
    expect(lockNow().locked).toBe(false);
  });

  it('holds on its own: Workforce Studio off locks deploying even with the demo scenario off', () => {
    setPrefs({ studioOn: false });
    const lock = lockNow();
    expect(lock.locked).toBe(true);
    expect(lock.deployTip).toBe(DEPLOY_OPT_IN_TIP);
    setPrefs({ studioOn: true });
    expect(lockNow().locked).toBe(false);
  });

  it('locks, and says "You need to turn on or opt in to deploy.", once an opted-in account switches Workforce Studio off', () => {
    setAdoptOn(true); setDecision('optedIn'); setPrefs({ studioOn: false });
    const lock = lockNow();
    expect(lock.locked).toBe(true);
    expect(lock.deployTip).toBe(DEPLOY_OPT_IN_TIP);
    expect(lock.deployTip.startsWith('You need to turn on or opt in to deploy.')).toBe(true);
    // Test and Preview keep their own wording.
    expect(lock.tip).toContain('Workforce Studio is turned off');
  });

  it('the left navigation card (Update deployment, Push changes) waits too, with the same reason', () => {
    const src = readFileSync(new URL('../../components/versions/WorkerVersions.tsx', import.meta.url), 'utf8');
    expect(src).toContain('lockTip={lock.locked ? lock.deployTip : undefined}');
    expect(src).toContain('<Locked tip={lockTip}>');
    // Go to Deploy and the Deploy page entry say it the same way.
    // The Deploy page itself blocks its own button and says why, in both layouts.
    for (const file of ['../../routes/discover/rollout/deploy/DeployMaster.tsx', '../../routes/discover/rollout/deploy/DeployV3.tsx']) {
      expect(readFileSync(new URL(file, import.meta.url), 'utf8')).toContain('optIn.locked ? optIn.deployTip');
    }
    for (const file of ['../../routes/discover/nav/WorkerSidebar.tsx', '../../routes/discover/rollout/WorkerSetupOverview.tsx']) {
      expect(readFileSync(new URL(file, import.meta.url), 'utf8')).toContain('lock.deployTip');
    }
  });
});

describe('Workforce Studio off takes everything live down, and back on brings it back', () => {
  it('pause keeps what was live and clears it; resume restores it; undeploy forgets it', async () => {
    const { dispatchStudio, getStudioState } = await import('.');
    dispatchStudio({ type: 'loadLive', notLive: [] });
    const before = getStudioState();
    expect(before.liveWorkers.length).toBeGreaterThan(1);
    dispatchStudio({ type: 'pause' });
    const off = getStudioState();
    expect(off.liveWorkers).toEqual([]);
    expect(off.deployed).toBe(false);
    expect(off.paused?.liveWorkers).toEqual(before.liveWorkers);
    // Pausing again changes nothing, and nothing else (settings, versions) is lost.
    dispatchStudio({ type: 'pause' });
    expect(getStudioState().paused?.liveWorkers).toEqual(before.liveWorkers);
    expect(off.versions).toEqual(before.versions);
    dispatchStudio({ type: 'resume' });
    const on = getStudioState();
    expect(on.liveWorkers).toEqual(before.liveWorkers);
    expect(on.deployed).toBe(true);
    expect(on.deployedConfig).toBe(before.deployedConfig);
    expect(on.paused).toBeNull();
    dispatchStudio({ type: 'pause' });
    dispatchStudio({ type: 'undeploy' });
    dispatchStudio({ type: 'resume' });
    expect(getStudioState().liveWorkers).toEqual([]);
  });

  it('the shell applies it whenever the Studio lock changes', () => {
    const src = readFileSync(new URL('../../routes/discover/DiscoverShell.tsx', import.meta.url), 'utf8');
    expect(src).toContain("dispatchStudio({ type: studioLock.locked ? 'pause' : 'resume' })");
  });

  it('every other way into Deploy waits too: the home button, the Improve setup, Associate more', () => {
    for (const [file, needle] of [
      ['../../routes/discover/rollout/launch/LaunchHome.tsx', '<Locked tip={lock.deployTip}>'],
      ['../../routes/discover/setup/SetupImprove.tsx', 'lockTip={ready && lock.locked ? lock.deployTip : undefined}'],
      ['../../routes/discover/try/TryPane.tsx', '<Locked tip={lock.deployTip}><TextButton variant="link"'],
    ] as const) expect(readFileSync(new URL(file, import.meta.url), 'utf8'), file).toContain(needle);
  });
});
