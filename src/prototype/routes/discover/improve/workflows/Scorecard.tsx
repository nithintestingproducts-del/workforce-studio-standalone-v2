import { useEffect, useState } from 'react';
import { range, weekRange } from './data';
import { useImproveVersion } from './version';
import { feedbackOf } from './store';
import type { Item } from './shared';

/*
  The scorecard at the top of Improve: the hours the improvements you approved gave back in the last
  7 days, split by the digital worker each one belongs to, and what is still possible from the
  insights you have not acted on. Select a worker to see the improvements behind its hours.
*/

export function InfoTip({ text, label }: { text: string; label: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  return (
    <span className="wfx-tip">
      <button type="button" className="wfx-q" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)} onBlur={() => setOpen(false)}>
        ?
      </button>
      {open ? (
        <span className="wfx-tip-box" role="tooltip">
          {text}
        </span>
      ) : null}
    </span>
  );
}

export function Scorecard({ items, onGo }: { items: Item[]; onGo: (tab: 'open' | 'tracking' | 'reviewed') => void }) {
  const [version] = useImproveVersion();
  const live = items.filter((item) => item.stage === 'published' && item.run);
  const building = items.filter((item) => item.stage === 'drafting' || item.stage === 'drafted');
  const ready = items.filter((item) => item.stage === 'drafted');
  const open = items.filter((item) => item.stage === 'open');
  const given = live.reduce((sum, item) => sum + (item.run?.hoursSaved7 ?? 0), 0);
  const weekly = (list: Item[]) => Math.round(list.reduce((sum, item) => sum + (weekRange(item.insight)[0] + weekRange(item.insight)[1]) / 2, 0));
  // What waiting costs: the sum of the cards' own weekly ranges, so a reader can add them up.
  const losing = open.reduce<[number, number]>((sum, item) => [sum[0] + weekRange(item.insight)[0], sum[1] + weekRange(item.insight)[1]], [0, 0]);
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

  // Each digital worker's share of the hours won back, shown on hover.
  const perWorker = new Map<string, number>();
  live.forEach((item) => perWorker.set(item.insight.worker, (perWorker.get(item.insight.worker) ?? 0) + (item.run?.hoursSaved7 ?? 0)));
  const split = [...perWorker.entries()].sort((a, b) => b[1] - a[1]).map(([name, hours]) => `${name}  ${hours} h`).join('\n');

  if (version === 'v1') {
    // V1 pilot: feedback is the only action, so the scorecard shows review progress. Nothing is built from here, so there is no time won back.
    const waitingList = items.filter((item) => !feedbackOf(item.record, item.stage));
    const reviewed = items.length - waitingList.length;
    const stake = waitingList.reduce<[number, number]>((sum, item) => [sum[0] + weekRange(item.insight)[0], sum[1] + weekRange(item.insight)[1]], [0, 0]);
    const share = items.length ? Math.round((reviewed / items.length) * 100) : 0;
    return (
      <section className="wfx-card wfx-score" aria-label="Your review progress">
        <div className="wfx-score-head">
          <h2>Your review progress</h2>
          <InfoTip
            label="How is this calculated?"
            text="Could save is an estimate: the tickets each recommendation would cover, times the handling time we measured, as hours a week. Feedback given counts the recommendations you or your team answered."
          />
        </div>
        <div className="wfx-three is-two">
          <button type="button" className="is-open" onClick={() => onGo('open')} aria-label={`${waitingList.length} waiting for your feedback. Show them`}>
            <h3>Waiting for your feedback</h3>
            <b className="num">{waitingList.length}</b>
            <span>{waitingList.length ? `could save ${range(stake)} h a week` : 'nothing waiting'}</span>
          </button>
          <button type="button" onClick={() => onGo('reviewed')} aria-label={`Feedback given on ${reviewed} of ${items.length}. Show reviewed`}>
            <h3>Feedback given</h3>
            <b className="num">
              {reviewed} <small className="wfx-of">of {items.length}</small>
            </b>
            <span className="wfx-progress" aria-hidden="true">
              <i style={{ width: `${share}%` }} />
            </span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="wfx-card wfx-score" aria-label="Impact of the improvements you approved">
      <div className="wfx-score-head">
        <h2>Impact of the improvements you approved</h2>
        <InfoTip
          label="How is this calculated?"
          text="Won back is agent time measured on your published workflows and articles over the last 7 days. The other two are estimates: the tickets each one would cover, times the handling time we measured, as hours a week."
        />
      </div>
      <div className="wfx-three">
        <button type="button" className="is-given" data-tip={split || undefined} onClick={() => onGo('tracking')} aria-label={`Time won back, ${given} hours. Show tracking`}>
          <h3>Time won back</h3>
          <b className="num">{given} h</b>
          <span>last 7 days · {plural(live.length, 'improvement')}</span>
        </button>
        <button type="button" className={ready.length ? 'is-ready' : ''} onClick={() => onGo('tracking')} aria-label={`${ready.length ? 'Waiting for you' : 'On its way'}. Show tracking`}>
          <h3>{ready.length ? 'Waiting for you' : 'On its way'}</h3>
          <b className="num">{building.length ? `+${weekly(building)} h` : '0 h'}</b>
          <span>{ready.length ? `a week once you publish ${plural(ready.length, 'draft')}` : building.length ? `a week · ${plural(building.length, 'improvement')} being built` : 'nothing in draft'}</span>
        </button>
        <button type="button" className="is-open is-lose" onClick={() => onGo('open')} aria-label={`Time you are losing, ${range(losing)} hours a week. Show open recommendations`}>
          <h3>Time you are losing</h3>
          <b className="num">{range(losing)} h</b>
          <span>a week · until these {open.length} are fixed</span>
        </button>
      </div>
    </section>
  );
}
