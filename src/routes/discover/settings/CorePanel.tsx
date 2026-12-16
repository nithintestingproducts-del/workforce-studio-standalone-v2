import { type HardwareSettings, type ResolverSettings, type SoftwareSettings } from '../../../lib/studio';
import { CantFinish } from './CantFinish';
import { RequestFilters } from './RequestFilters';
import { InactivityBehaviour } from './InactivityBehaviour';
import { Section } from './parts';
import type { TabProps } from './types';

/*
  The whole of a working worker's settings, on one page: what it does when the employee goes quiet, then
  what it does when it cannot finish. Ticket Resolver, Software Handler and Hardware Handler all show this same page.
  Working hours and outside-hours handover are not offered, so there is no setting for either; their values stay in
  the draft, hidden, so they can come back.
*/

export function CorePanel({ settings, patch }: TabProps) {
  if (settings.worker !== 'tr' && settings.worker !== 'sh' && settings.worker !== 'hh') return null;
  const s: ResolverSettings | SoftwareSettings | HardwareSettings = settings;
  const core = s.core;

  return (
    <div className="st-tabpanel">
      {/* Ticket Resolver picks which tickets it takes; Software Handler and Hardware Handler have theirs set in the backend. */}
      {s.worker === 'tr' ? <RequestFilters rules={s.requests.rules} onChange={(rules) => patch({ requests: { rules } })} /> : null}
      <div id="st-cant-finish">
      {/* "How it hands over" is not asked on any of the three: they all hand over to a person, as Ticket Resolver does. */}
      <CantFinish group={s.handover.group} onGroup={(group) => patch({ handover: { group } })} />
      </div>

      <Section title="If the requester doesn’t reply" description="What happens when the requester goes quiet.">
        <InactivityBehaviour
          hours={core.inactivity.hours}
          then={core.inactivity.then}
          group={s.handover.group}
          onHours={(hours) => patch({ core: { inactivity: { ...core.inactivity, hours } } })}
          onThen={(then) => patch({ core: { inactivity: { ...core.inactivity, then } } })}
        />
      </Section>
    </div>
  );
}
