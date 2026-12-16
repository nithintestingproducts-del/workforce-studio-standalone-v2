import type { ReactNode } from 'react';
import { AGENT_GROUPS } from '../../../lib/studio';
import { Section, SelectRow, Stack } from './parts';

/*
  "If it can't answer": who picks a conversation up when a worker cannot. One block for every worker that hands over, so
  Concierge, Ticket Resolver, Software Handler and Hardware Handler read the same: the agent group, and a line that it is
  tagged to the IT workspace (set for you, so there is nothing to choose). A worker can put its own row after the group.
*/
export function CantFinish({ group, onGroup, children }: { group: string; onGroup: (group: string) => void; children?: ReactNode }) {
  const groups = AGENT_GROUPS.includes(group) ? AGENT_GROUPS : [group, ...AGENT_GROUPS];
  return (
    <Section title="If it can’t answer" description="It hands the conversation to a person, with everything that was said.">
      <Stack>
        <SelectRow label="Hand over to" description="The team that picks it up. Every handover is tagged to your IT workspace." value={group} options={groups.map((item) => ({ value: item, label: item }))} onChange={onGroup} />
        {children}
      </Stack>
    </Section>
  );
}
