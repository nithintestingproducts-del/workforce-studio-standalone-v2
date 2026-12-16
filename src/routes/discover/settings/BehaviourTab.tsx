import type { TrExpire } from '../../../lib/studio';
import { NumberRow, Section, SelectRow, SliderRow, Stack, ToggleRow } from './parts';
import type { TabProps } from './types';

const ON_EXPIRE: { value: TrExpire; label: string }[] = [
  { value: 'remind', label: 'Remind them' },
  { value: 'resolve', label: 'Mark it resolved' },
  { value: 'open', label: 'Leave it open' },
];

const percent = (n: number) => `${n}%`;

/** The two numbers that decide whether a request matches an app or a device. Software and Hardware share them. */
function Matching({ score, margin, onScore, onMargin }: { score: number; margin: number; onScore: (n: number) => void; onMargin: (n: number) => void }) {
  return (
    <Section title="Matching" description="How sure it must be before it picks an item for the employee.">
      <Stack>
        <NumberRow label="Match when the score is at least" value={score} min={0} max={100} unit="%" onChange={onScore} />
        <NumberRow label="and it leads the next best match by at least" value={margin} min={0} max={100} unit="points" onChange={onMargin} />
      </Stack>
    </Section>
  );
}

export function BehaviourTab({ settings, patch }: TabProps) {
  switch (settings.worker) {
    case 'tr': {
      const b = settings.behaviour;
      return (
        <div className="st-tabpanel">
          <Section title="Waiting for the employee" description="What it does when it has asked a question and nobody answers.">
            <Stack>
              <NumberRow label="Wait for an employee’s answer for up to" value={b.waitHours} min={1} max={720} unit="hours" onChange={(waitHours) => patch({ behaviour: { waitHours } })} />
              <SelectRow label="If they don’t answer" value={b.onExpire} options={ON_EXPIRE} onChange={(onExpire) => patch({ behaviour: { onExpire } })} />
            </Stack>
          </Section>
          <Section title="Service requests" description="Whether the employee sees a request before it is raised for them.">
            <ToggleRow label="Confirm with the employee first" description="It shows the request and waits for a yes before it raises it." checked={b.confirmServiceRequest} onChange={(confirmServiceRequest) => patch({ behaviour: { confirmServiceRequest } })} />
          </Section>
          <Section title="Handing back" description="When it gives a ticket back instead of pushing on.">
            <Stack>
              <SliderRow
                label="Hand back to Concierge early when SLA time left drops below"
                value={b.slaHandBackPercent}
                min={5}
                max={50}
                format={percent}
                onChange={(slaHandBackPercent) => patch({ behaviour: { slaHandBackPercent } })}
              />
              <SliderRow
                label="Hand back as inconclusive when its confidence is below"
                value={b.inconclusivePercent}
                min={30}
                max={95}
                format={percent}
                onChange={(inconclusivePercent) => patch({ behaviour: { inconclusivePercent } })}
              />
            </Stack>
          </Section>
        </div>
      );
    }
    case 'sh': {
      const b = settings.behaviour;
      return (
        <div className="st-tabpanel">
          <Section title="Limits" description="Keeps one person from filling the queue.">
            <NumberRow label="Requests per employee" description="Counted over the last 90 days." value={b.requestLimit} min={1} max={100} unit="requests" onChange={(requestLimit) => patch({ behaviour: { requestLimit } })} />
          </Section>
          <Section title="Closing" description="What happens to a request that stays quiet.">
            <NumberRow label="Close a request with no answer after" value={b.closeAfterDays} min={1} max={90} unit="days" onChange={(closeAfterDays) => patch({ behaviour: { closeAfterDays } })} />
          </Section>
          <Matching score={b.matchScore} margin={b.matchMargin} onScore={(matchScore) => patch({ behaviour: { matchScore } })} onMargin={(matchMargin) => patch({ behaviour: { matchMargin } })} />
        </div>
      );
    }
    case 'hh': {
      const b = settings.behaviour;
      return (
        <div className="st-tabpanel">
          <Section title="Limits" description="Keeps one person from filling the queue.">
            <Stack>
              <NumberRow label="Requests per employee" description="Counted over the last 90 days." value={b.requestLimit} min={1} max={100} unit="requests" onChange={(requestLimit) => patch({ behaviour: { requestLimit } })} />
              <ToggleRow label="Allow requests on behalf of someone else" description="A manager or agent can ask for a device for another employee." checked={b.onBehalf} onChange={(onBehalf) => patch({ behaviour: { onBehalf } })} />
            </Stack>
          </Section>
          <Section title="Reminders" description="So a handover does not sit unread.">
            <NumberRow label="Remind IT agents about an open handover after" value={b.remindHours} min={1} max={720} unit="hours" onChange={(remindHours) => patch({ behaviour: { remindHours } })} />
          </Section>
          <Matching score={b.matchScore} margin={b.matchMargin} onScore={(matchScore) => patch({ behaviour: { matchScore } })} onMargin={(matchMargin) => patch({ behaviour: { matchMargin } })} />
        </div>
      );
    }
    default:
      return null;
  }
}
