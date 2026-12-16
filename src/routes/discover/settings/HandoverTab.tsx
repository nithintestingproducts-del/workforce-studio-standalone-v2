import { type ConciergeSettings, type HardwareSettings, type ResolverSettings, type SoftwareSettings } from '../../../lib/studio';
import { CantFinish } from './CantFinish';
import { InactivityBehaviour } from './InactivityBehaviour';
import { CheckList, Section } from './parts';
import type { TabProps } from './types';

const WHAT_THE_AGENT_GETS = [
  'The full conversation',
  'What it tried, and why it couldn’t finish',
  'A reason code, such as step failed, blocked or low confidence',
  'A ticket tagged to the IT workspace',
];

type HandoverWorker = ConciergeSettings | ResolverSettings | SoftwareSettings | HardwareSettings;

export function HandoverTab({ settings, patch }: TabProps) {
  if (settings.worker === 'kc' || settings.worker === 'mc' || settings.worker === 'aa' || settings.worker === 'if') return null;
  const s: HandoverWorker = settings;
  const h = s.handover;
  const concierge = s.worker === 'wc' ? s : null;

  return (
    <div className="st-tabpanel">
      {/* Concierge reads like the other workers: what it does when it cannot answer, then what it does when the employee goes quiet. */}
      <CantFinish group={h.group} onGroup={(group) => patch({ handover: { group } })} />

      {concierge ? (
        <Section title="If the requester doesn’t reply" description="What happens when the requester goes quiet.">
          <InactivityBehaviour
            hours={concierge.conversations.autoResolveHours}
            then={concierge.conversations.onIdle}
            group={h.group}
            onHours={(autoResolveHours) => patch({ conversations: { autoResolveHours } })}
            onThen={(onIdle) => patch({ conversations: { onIdle } })}
          />
        </Section>
      ) : null}

      {/*
        Concierge's "Hand over through" is hidden: it routes straight to the agent group above.
        The `via` setting and its options are kept underneath.

        "When it hands over" (the triggers), Concierge's "Questions before handing over", and
        "Message to the employee" are hidden for launch (kept, not deleted: the settings, their
        patch handlers and the draft fields they write to are all still live underneath).
      */}

      {/* Outside-business-hours handover is not offered for any worker, so Concierge has nothing to set for it. Its settings stay in the draft. */}

      {/* Hidden for Concierge: its human handover needs only the team and the hours. */}
      {concierge ? null : (
        <Section title="What the agent gets" description="Every handover carries a brief, so nobody starts from scratch.">
          <CheckList label="What the agent gets" items={WHAT_THE_AGENT_GETS} />
        </Section>
      )}
    </div>
  );
}
