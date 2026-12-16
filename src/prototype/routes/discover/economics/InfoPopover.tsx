import './economics.css';
import type { ReactNode } from 'react';
import { Icon, Popover } from '@freshworks/dew-components';

/**
 * Solution article behind each metric. Placeholder until the real Freshworks solution articles exist:
 * replace these URLs with the published article links.
 */
export const METRIC_ARTICLES = {
  capacity: 'https://support.freshservice.com/support/solutions',
  ticketScore: 'https://support.freshservice.com/support/solutions',
} as const;

/**
 * An info button that opens a small popover pointing at it: what the metric means, the key rules,
 * and a "Learn more" link to the solution article.
 */
export function InfoPopover({ label, title, children, href, mode = 'click' }: { label: string; title: string; children: ReactNode; href?: string; mode?: 'click' | 'hover' }) {
  return (
    <Popover mode={mode} placement="bottom-start" showArrow>
      <Popover.Trigger asChild>
        <button type="button" className="eco-info" aria-label={label}>
          <Icon name="CircleInfo" size="sm" color="currentColor" />
        </button>
      </Popover.Trigger>
      <Popover.Content showArrow>
        {/* The popover is portalled outside .proto, where the prototype CSS is scoped, so it carries the scope itself. */}
        <div className="proto"><div className="eco-pop">
        <p className="eco-pop-title">{title}</p>
        <div className="eco-pop-body">{children}</div>
        {href ? (
          <a className="eco-pop-link" href={href} target="_blank" rel="noopener noreferrer">
            Learn more
            <Icon name="ArrowRight" size="sm" color="currentColor" />
          </a>
        ) : null}
        </div></div>
      </Popover.Content>
    </Popover>
  );
}

/** What Capacity created means, in four lines. */
export function CapacityInfo() {
  return (
    <InfoPopover label="What capacity created means" title="Capacity created" href={METRIC_ARTICLES.capacity}>
      <p>Human-equivalent hours your digit workers took off your team: the time a person would have spent on the same jobs.</p>
      <ul>
        <li>Counts only jobs that were done, and done right (confirmed by an independent check).</li>
        <li>Uses Freshworks standard minutes per job until there is enough of your own data.</li>
        <li>Never counts test runs, a person's own work, or partly done jobs.</li>
      </ul>
    </InfoPopover>
  );
}

/** What Work handled and its score mean. The detail that used to sit in the card as text. */
export function WorkInfo() {
  return (
    <InfoPopover label="What work handled means" title="Work handled" mode="hover">
      <p>Items that Digit Workers or people finished in this period.</p>
      <ul>
        <li>Digit Workers alone: finished with no person involved.</li>
        <li>Human involved: a person approved it, or it was routed to one.</li>
      </ul>
    </InfoPopover>
  );
}

/** What MTTR (mean time to resolution) means here, and how the digit worker is compared to humans. */
export function MttrInfo() {
  return (
    <InfoPopover label="What MTTR means" title="Average resolution time (MTTR)">
      <p>Mean time to resolution: how long it takes, on average, to close a request end to end.</p>
      <ul>
        <li>The digit worker's time is measured from the same requests, start to close.</li>
        <li>Humans is the average for the same request types before a digit worker took them on.</li>
        <li>Faster-than-humans compares the two averages on the same scale.</li>
      </ul>
    </InfoPopover>
  );
}
