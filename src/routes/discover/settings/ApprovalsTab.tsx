import type { NoPolicy } from '../../../lib/studio';
import { NumberRow, Section, SelectRow, Stack, ToggleRow } from './parts';
import type { TabProps } from './types';

const NO_POLICY: { value: NoPolicy; label: string }[] = [
  { value: 'person', label: 'Hand over to a person' },
  { value: 'approval', label: 'Ask for approval' },
];

export function ApprovalsTab({ settings, patch }: TabProps) {
  switch (settings.worker) {
    case 'tr':
      return (
        <div className="st-tabpanel">
          <Section title="What needs a person" description="Turn one on and a person approves it before Ticket Resolver goes ahead.">
            <Stack>
              {settings.approvals.needsPerson.map((item) => (
                <ToggleRow
                  key={item.id}
                  label={item.label}
                  checked={item.on}
                  onChange={(on) => patch({ approvals: { needsPerson: settings.approvals.needsPerson.map((row) => (row.id === item.id ? { ...row, on } : row)) } })}
                />
              ))}
            </Stack>
          </Section>
        </div>
      );
    case 'sh':
    case 'hh':
      return (
        <div className="st-tabpanel">
          <Section title="Cost approval" description="A request that costs more than this needs a person’s approval.">
            <NumberRow label="Ask for approval above" prefix="$" value={settings.approvals.costThreshold} min={0} onChange={(costThreshold) => patch({ approvals: { costThreshold } })} />
          </Section>
          <Section title="If no policy is found" description="What it does when nothing in your policies covers the request.">
            <SelectRow label="Then it will" value={settings.approvals.noPolicy} options={NO_POLICY} onChange={(noPolicy) => patch({ approvals: { noPolicy } })} />
          </Section>
        </div>
      );
    default:
      return null;
  }
}
