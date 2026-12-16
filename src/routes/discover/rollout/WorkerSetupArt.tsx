import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@freshworks/dew-components';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { WORKER_SLUG, jobIsOn, kbAmount, skillApp, workerById, type StudioState, type WorkerId } from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';

/*
 * The picture beside each open step: a lo-fi drawing with as few words as it can. The worker (or the step) sits on the
 * left and a branch runs to each pillar this step sets up: its jobs, sources, apps, what it asks first, who takes over,
 * where it goes live. Purely decorative: nothing in it is a link or reacts to the pointer.
 */

const PERSON = 'M12 11.5a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7M5 20a7 7 0 0 1 14 0';
const LOCK = 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z';
const Glyph = ({ d, size = 12 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

type Pillar = { key: string; mark?: ReactNode; text: string; dim?: boolean };

function Art({ hub, pillars }: { hub: ReactNode; pillars: Pillar[] }) {
  return (
    <div className="wsa" aria-hidden="true">
      <span className="wsa-hub">{hub}</span>
      <ul className="wsa-list">
        {pillars.map((p, i) => {
          const body = <>{p.mark ? <span className="wsa-mark">{p.mark}</span> : null}<b>{p.text}</b></>;
          return (
            <li key={p.key} className={p.dim ? 'is-dim' : ''} style={{ '--i': i } as CSSProperties}>
              <span className="wsa-pill">{body}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const Hub = ({ worker }: { worker: WorkerId }) => <WorkerAvatar worker={WORKER_SLUG[worker]} size={28} motion="none" />;

/** Its jobs. */
export function JobsArt({ state, worker }: { state: StudioState; worker: WorkerId }) {
  const pillars = workerById(worker).jobs
    .map((job, index) => ({ job, index }))
    .filter(({ job }) => !job.addon)
    .map(({ job, index }) => ({ key: job.name, text: job.name, dim: !jobIsOn(state, worker, index) }));
  return <Art hub={<Hub worker={worker} />} pillars={pillars} />;
}

/** The sources it reads. */
export function KnowledgeArt({ state, worker }: { state: StudioState; worker: WorkerId }) {
  // Freshworker reads one thing, the whole knowledge base, and shows only how much of it there is.
  if (worker === 'mc') return <Art hub={<Hub worker={worker} />} pillars={[{ key: 'kb', mark: <AppMark app="Freshservice" />, text: `${kbAmount().articles.toLocaleString('en-US')} articles` }]} />;
  const pillars = state.sources[worker].slice(0, 4).map((source) => ({ key: source.name, mark: <AppMark app={source.app} />, text: source.name.replace(/ knowledge base$/, '') }));
  return <Art hub={<Hub worker={worker} />} pillars={pillars} />;
}

/** The apps its skills use. */
export function ToolsArt({ state, worker }: { state: StudioState; worker: WorkerId }) {
  const seen = new Map<string, boolean>();
  workerById(worker).jobs.forEach((job, index) => {
    if (!jobIsOn(state, worker, index)) return;
    for (const skill of job.skills) {
      const app = skillApp(state, skill);
      if (app && !seen.has(app.app)) seen.set(app.app, app.filled);
    }
  });
  const apps = [...seen].slice(0, 4);
  if (!apps.length) apps.push(['Freshservice', true]);
  return <Art hub={<Hub worker={worker} />} pillars={apps.map(([app, filled]) => ({ key: app, mark: <AppMark app={app} filled={filled} />, text: app.replace(/^Freshservice /, ''), dim: !filled }))} />;
}

/** The few things that wait for a person, in a word or two each. */
const SHORT: Record<string, string> = { priority: 'High priority', mfa: 'MFA resets', prod: 'Production', roles: 'Role changes', close: 'Unconfirmed close' };
export function ApprovalsArt({ state, worker }: { state: StudioState; worker: WorkerId }) {
  const a = (state.settings[worker] as { approvals?: { needsPerson?: { id: string; on: boolean }[]; costThreshold?: number } }).approvals;
  const words: string[] = worker === 'wc' ? ['Read only']
    : worker === 'kc' ? ['Every draft', 'Every edit']
      : a?.needsPerson ? a.needsPerson.filter((item) => item.on).map((item) => SHORT[item.id] ?? item.id).slice(0, 4)
        : [`Over $${(a?.costThreshold ?? 0).toLocaleString('en-US')}`, 'No policy'];
  const lock = <span className="wsa-ic is-amber"><Glyph d={LOCK} size={9} /></span>;
  return <Art hub={<Hub worker={worker} />} pillars={words.map((text) => ({ key: text, mark: worker === 'wc' ? undefined : lock, text }))} />;
}

/** How employees meet it: its name and the colour it wears, the same in Slack, Teams and the portal. */
export function BrandingArt({ state }: { state: StudioState }) {
  const p = (state.settings.wc as { profile?: { name: string; accent: string; logo: string | null } }).profile;
  const colour = p?.accent && /^#[0-9a-f]{6}$/i.test(p.accent) ? p.accent : 'var(--color-fill-brand)';
  const mark = <span className="wsa-ic" style={{ background: colour }} />;
  return <Art hub={p?.logo ? <img className="wsa-logo" src={p.logo} alt="" /> : <Hub worker="wc" />} pillars={[{ key: 'name', text: p?.name || 'Employee Concierge' }, { key: 'colour', mark, text: colour.toUpperCase() }]} />;
}

/** Its identity: the same Fingerprint icon as the Identity button, large, with the worker beside it and two soft rings. */
export function IdentityArt({ worker }: { worker: WorkerId }) {
  return (
    <div className="wsa is-print" aria-hidden="true">
      <div className="ip">
        <span className="ip-ring" />
        <span className="ip-ring is-2" />
        <span className="ip-tile"><Icon name="Fingerprint" size="lg" color="currentColor" /></span>
        <span className="ip-who"><WorkerAvatar worker={WORKER_SLUG[worker]} size={22} motion="none" /></span>
      </div>
      <span className="ip-tag"><span className="wsa-ic ip-mark"><Icon name="Fingerprint" size="2xs" color="currentColor" /></span>Non-human identity</span>
    </div>
  );
}

/** Who takes over. */
export function HandoverArt({ worker, group }: { worker: WorkerId; group: string }) {
  return <Art hub={<Hub worker={worker} />} pillars={[{ key: 'group', mark: <span className="wsa-ic is-amber"><Glyph d={PERSON} size={9} /></span>, text: group }]} />;
}

/** Where it goes live. */
export function LiveArt({ state, worker }: { state: StudioState; worker: WorkerId }) {
  if (worker === 'wc') {
    const rows: [string, string, boolean][] = [['portal', 'Employee portal', state.channels.portal], ['slack', 'Slack', state.channels.slack], ['teams', 'Microsoft Teams', state.channels.teams]];
    return <Art hub={<Hub worker={worker} />} pillars={rows.map(([id, app, on]) => ({ key: id, mark: <AppMark app={app} />, text: app.replace('Microsoft ', '').replace('Employee portal', 'Portal'), dim: !on }))} />;
  }
  if (worker === 'mc') return <Art hub={<Hub worker={worker} />} pillars={[{ key: 'tickets', mark: <AppMark app="Freshservice" />, text: 'Agent tickets' }]} />;
  if (worker === 'kc') return <Art hub={<Hub worker={worker} />} pillars={[{ key: 'kb', mark: <AppMark app="Freshservice knowledge base" />, text: 'Knowledge base' }]} />;
  return <Art hub={<Hub worker={worker} />} pillars={[{ key: 'wc', mark: <WorkerAvatar worker={WORKER_SLUG.wc} size={14} motion="none" />, text: 'Employee Concierge' }]} />;
}
