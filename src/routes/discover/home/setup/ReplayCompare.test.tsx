import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ReplayCompare } from './ReplayCompare';
import { STEP_GAP_MS, stepDelayMs } from './ReplayTimeline';
import { tabId, tabPanelId } from './derive';
import { COPY, REPLAY_TICKETS, WORKERS } from './mock';

const html = (selectedIndex: number, replayKey = 0) =>
  renderToStaticMarkup(
    <ReplayCompare tickets={REPLAY_TICKETS} workers={WORKERS} selectedIndex={selectedIndex} replayKey={replayKey} copy={COPY.replay} />,
  );

/** The visible layer of each card: ghosts are the other tickets' copies kept only to reserve height. */
const visible = (out: string) => out.split('<div class="ps-rp__layer">').slice(1).map((part) => part.split('<div class="ps-rp__layer is-ghost"')[0]);

describe('stepDelayMs', () => {
  it('is index * 350', () => {
    expect(STEP_GAP_MS).toBe(350);
    expect([0, 1, 2, 3, 4].map(stepDelayMs)).toEqual([0, 350, 700, 1050, 1400]);
  });
});

describe('ReplayCompare', () => {
  it('is the tabpanel of the picked tab', () => {
    const out = html(2);
    expect(out).toContain('role="tabpanel"');
    expect(out).toContain(`id="${tabPanelId}"`);
    expect(out).toContain(`aria-labelledby="${tabId(2)}"`);
  });

  it('resolved ticket: both cards, time, pill, caption, steps, used chips, green end node', () => {
    const out = html(0);
    for (const text of ['What happened', 'Your team', 'With Ticket Resolver', 'Resolves it', '2 h 14 min', '3 min', 'Priya, Sales · last Tuesday',
      'Same outcome, no waiting.', 'Knowledge base · “Fix VPN drops”', 'Ticket logged from Slack']) {
      expect(out).toContain(text);
    }
    const [team, worker] = visible(out);
    expect(team).not.toContain('is-end');
    expect(worker).toContain('class="is-end"');
    expect(worker).not.toContain('is-hand');
    expect(out).toContain('ps-pill ps-pill--ok');
  });

  it('handover ticket: amber pill, note and end node', () => {
    const out = html(2);
    const [, worker] = visible(out);
    expect(out).toContain('Hands over');
    expect(out).toContain('ps-pill ps-pill--warn');
    expect(worker).toContain('It knows when to stop. Your team starts with the full picture.');
    expect(worker).toContain('class="is-hand"');
    expect(worker).not.toContain('is-end');
    expect(out).toContain('4 min to a person');
  });

  it('reserves height: every other ticket is an aria-hidden ghost in the same cell', () => {
    const out = html(0);
    expect(out.match(/ps-rp__layer is-ghost" aria-hidden="true"/g)).toHaveLength((REPLAY_TICKETS.length - 1) * 2);
    expect(out).toContain('Checks who is asking with Entra ID');
  });

  it('replayKey 0 shows every step at once; above 0 delays each step', () => {
    expect(html(0, 0)).not.toContain('is-anim');
    const out = html(0, 1);
    expect(out).toContain('ps-rp__tl is-anim');
    expect(out).toContain('animation-delay:0ms');
    expect(out).toContain('animation-delay:1050ms');
  });
});
