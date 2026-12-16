import { IDLE_WAIT_HOURS, type IdleAction } from '../../../lib/studio';
import { RadioCards, SelectRow, Stack, type CardOption } from './parts';

/*
  What a worker does when the employee stops replying. One control for all four workers that talk
  to employees (Concierge, Ticket Resolver, Software Handler, Hardware Handler), so the wait and the
  two outcomes read the same wherever you find them. Before this, each worker had its own wording,
  its own list of waits and its own set of outcomes.
*/

const hoursLabel = (hours: number) => (hours >= 48 && hours % 24 === 0 ? `${hours / 24} days` : `${hours} hours`);

export function InactivityBehaviour({ hours, then, group, onHours, onThen }: {
  hours: number;
  then: IdleAction;
  /** The human handover group, named in the second choice so it says where the conversation goes. */
  group: string;
  onHours: (hours: number) => void;
  onThen: (then: IdleAction) => void;
}) {
  // The waits teams pick, plus the saved one if it is not among them, so an older value never disappears.
  const waits = [...new Set([...IDLE_WAIT_HOURS, hours])].sort((a, b) => a - b).map((value) => ({ value: String(value), label: hoursLabel(value) }));
  const choices: CardOption<IdleAction>[] = [
    { value: 'resolve', label: 'Close the conversation', description: 'Sends a short note, then marks it resolved.' },
    { value: 'handover', label: `Hand it to ${group}`, description: 'A person picks it up, with everything that was said.' },
  ];
  return (
    <Stack>
      <SelectRow label="Wait for a reply for" description="Counted from its last message." value={String(hours)} options={waits} onChange={(next) => onHours(Number(next))} />
      <RadioCards legend="Then" name="st-idle" value={then} options={choices} onChange={onThen} />
    </Stack>
  );
}
