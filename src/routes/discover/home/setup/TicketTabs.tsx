import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import './setup-replay.css';
import { tabId, tabKeyTarget, tabPanelId } from './derive';
import type { ReplayTicket } from './types';

export interface TicketTabsProps {
  /** Accessible name of the tab list (COPY.replay.pickerLabel). */
  label: string;
  tickets: ReplayTicket[];
  selectedIndex: number;
  onPick: (index: number) => void;
}

/** WAI-ARIA tabs (automatic activation): arrows, Home and End move and pick. Only the picked tab is in the tab order. */
export function TicketTabs({ label, tickets, selectedIndex, onPick }: TicketTabsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const target = tabKeyTarget(index, event.key, tickets.length);
    if (target === null) return;
    event.preventDefault();
    onPick(target);
    refs.current[target]?.focus();
  };

  return (
    <div className="ps-rp__tabs" role="tablist" aria-label={label}>
      {tickets.map((ticket, index) => {
        const selected = index === selectedIndex;
        return (
          <button
            key={ticket.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={tabId(index)}
            className="ps-rp__tab"
            aria-selected={selected}
            aria-controls={tabPanelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onPick(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            <small>{ticket.id}</small>
            <b>{ticket.title}</b>
          </button>
        );
      })}
    </div>
  );
}
