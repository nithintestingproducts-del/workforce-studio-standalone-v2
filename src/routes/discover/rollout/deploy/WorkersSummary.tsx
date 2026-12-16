import type { ReactNode } from 'react';
import WorkerGlyph from '../../../../components/WorkerGlyph';
import {
  LAUNCH_APP, WORKER_SLUG, channelComplete, resolvePerson, ruleSentence, workerById,
  type ChannelSetup, type LaunchAppKey, type SetupChannel, type WorkerId,
} from '../../../../lib/studio';
import { AppMark } from '../../jobs/AppMark';

/** "Employee Concierge" reads as "Concierge", the same short names the Overview pills use. */
const short = (id: WorkerId) => workerById(id).name;

/** The left navigation's tick, so "done" looks the same everywhere. */
const Tick = () => (
  <span className="dp-tick" aria-hidden="true">
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </span>
);

/** A summary pill. It only reports: the card's Change button is the one way in. */
const Pill = ({ mark, name }: { mark: ReactNode; name: string }) => (
  <li className="dp-pill is-in">
    <span className="dp-pill-ic" aria-hidden="true">{mark}</span>
    {name}
    <Tick />
  </li>
);

/** A change the next update makes: green when something goes live, red when it goes off, neutral when it only changes. */
export type Pending = { text: string; tone: 'on' | 'off' | 'changed' };

/** One quiet line under a summary: what was left out, as a count. */
const Rest = ({ n, one, many }: { n: number; one: string; many: string }) => (n ? <p className="dp-rest">{n} {n === 1 ? one : many} not selected</p> : null);

/**
 * The closed "Digital workers" card: only the workers switched on, including one saved but not live yet (its "goes live on update" line
 * sits under the pills). A worker switched off is not shown, and not counted: as the crew grows, the closed card stays short.
 */
export function WorkersSummary({ included, pending = [], extra }: { included: WorkerId[]; /** After a deploy: what the next update will change, one line each. */ pending?: Pending[]; /** Quiet lines under them, such as other workers' updates waiting. */ extra?: ReactNode }) {
  return (
    <div className="dp-sum">
      <ul className="dp-pills" aria-label="Digital workers">
        {included.map((id) => <Pill key={id} mark={<WorkerGlyph worker={WORKER_SLUG[id]} height={20} />} name={short(id)} />)}
      </ul>
      {pending.map((p) => <p key={p.text} className={`dp-rest dp-pending is-${p.tone}`}><i aria-hidden="true" />{p.text}</p>)}
      {extra}
    </div>
  );
}

export type ChannelRow = { id: SetupChannel; name: string; app: LaunchAppKey; on: boolean; setup: ChannelSetup };

/** Who can ask, in two or three words: "Everyone", "4 people", "2 conditions". */
function who(s: ChannelSetup): string | null {
  if (s.audience === 'everyone') return 'Everyone';
  if (s.audience === 'pilot' && s.people.length) return `${s.people.length} ${s.people.length === 1 ? 'person' : 'people'}`;
  if (s.audience === 'rules' && s.rules.length) return `${s.rules.length} ${s.rules.length === 1 ? 'condition' : 'conditions'}`;
  return null;
}

/**
 * The finished "Channels you picked" card, as a settings list: one line per channel, its name on the left,
 * where and who on the right, and a chevron. Tapping a row opens that channel's setup, where the full detail lives.
 */
export function ChannelsSummary({ rows, onOpen, pending = {} }: { rows: ChannelRow[]; onOpen?: (id: SetupChannel) => void; /** After a deploy: what the next update does to a channel, shown on its row. */ pending?: Partial<Record<SetupChannel, Pending>> }) {
  const on = rows.filter((r) => r.on);
  return (
    <div className="dp-sum">
      <ul className="dp-chlist" aria-label="Channels in this deploy">
        {on.map((r) => {
          const w = who(r.setup);
          const done = channelComplete(r.setup);
          const names = r.setup.audience === 'pilot' ? r.setup.people.map((p) => resolvePerson(p).name).join(', ') : r.setup.audience === 'rules' ? r.setup.rules.map(ruleSentence).join(' ') : undefined;
          return (
            <li key={r.id}>
              {/* The row is the way into this channel's own setup: see what you chose, and change it there. */}
              <button type="button" className="dp-chlist-row" aria-label={`${r.name}: ${done ? [r.setup.where, w].filter(Boolean).join(', ') : 'setup not finished'}. Open its setup`} onClick={() => onOpen?.(r.id)}>
                <span className="dp-chlist-ic" aria-hidden="true"><AppMark app={LAUNCH_APP[r.app]} /></span>
                <b>{r.name}</b>
                {pending[r.id] ? <em className={`dp-chlist-chg is-${pending[r.id]!.tone}`}>{pending[r.id]!.text}</em> : null}
                <span className="dp-chlist-v" title={names}>{done ? [r.setup.where, w].filter(Boolean).join(' · ') : 'Setup not finished'}</span>
                <svg className="dp-chlist-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6l-6 6" /></svg>
              </button>
            </li>
          );
        })}
      </ul>
      <Rest n={rows.length - on.length} one="channel" many="channels" />
    </div>
  );
}
