import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TicketTabs } from './TicketTabs';
import { tabId, tabPanelId } from './derive';
import { COPY, REPLAY_TICKETS } from './mock';

const html = (selectedIndex: number) =>
  renderToStaticMarkup(
    <TicketTabs label={COPY.replay.pickerLabel} tickets={REPLAY_TICKETS} selectedIndex={selectedIndex} onPick={() => undefined} />,
  );

describe('TicketTabs', () => {
  it('is a labelled tablist with one tab per ticket, wired to the panel', () => {
    const out = html(0);
    expect(out).toContain('role="tablist"');
    expect(out).toContain('aria-label="Pick a ticket to replay"');
    expect(out.match(/role="tab"/g)).toHaveLength(REPLAY_TICKETS.length);
    REPLAY_TICKETS.forEach((_, index) => expect(out).toContain(`id="${tabId(index)}"`));
    expect(out.match(new RegExp(`aria-controls="${tabPanelId}"`, 'g'))).toHaveLength(REPLAY_TICKETS.length);
  });

  it('marks only the picked tab selected and puts only it in the tab order', () => {
    const out = html(1);
    const tabs = out.split('<button').slice(1);
    expect(tabs.map((t) => t.includes('aria-selected="true"'))).toEqual([false, true, false]);
    expect(tabs.map((t) => t.includes('tabindex="0"'))).toEqual([false, true, false]);
    expect(tabs.map((t) => t.includes('tabindex="-1"'))).toEqual([true, false, true]);
  });

  it('shows the ticket id (small) and the title only, no worker name', () => {
    const out = html(0);
    for (const ticket of REPLAY_TICKETS) expect(out).toContain(`<small>${ticket.id}</small><b>${ticket.title}</b>`);
    expect(out).not.toContain('Ticket Resolver');
    expect(out).not.toContain('·');
  });
});
