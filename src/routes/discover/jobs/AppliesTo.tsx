import { useState } from 'react';
import { Checkbox, Popover, TextButton, type IconName } from '@freshworks/dew-components';
import { workerById, type WorkerId } from '../../../lib/studio';

type Value = 'all' | readonly string[];
/** "All jobs" only when it covers every job the worker has. Anything less says how many: "1 job", "2 jobs", "3 jobs". */
export const jobsPill = (picked: number, total: number) => (picked === 0 ? 'No jobs' : picked >= total ? 'All jobs' : `${picked} ${picked === 1 ? 'job' : 'jobs'}`);

/**
 * Where something applies, as one Dew button that opens a short list of jobs. "All jobs" is a select-all for the jobs it applies to: ticking it
 * picks every one of them, unticking it picks none. Ticking the last job on its own turns "All jobs" on again. Jobs it does not apply to
 * sit under their own heading, off, with the reason. Used on a procedure and on each tool of a connector (Figma 574:7248 and 574:7679).
 * Without `allowNone`, clearing everything goes back to all (a procedure always has a job).
 */
export function AppliesSelect({ worker, value, onChange, label = 'Applies to', icon, unavailable = [], allowNone = false }: { worker: WorkerId; value: Value; onChange: (next: 'all' | string[]) => void; label?: string; /** The icon before the label, on a procedure. */ icon?: IconName; /** Jobs this does not apply to: listed apart, off, with a note. */ unavailable?: readonly string[]; /** Whether "no jobs" is a choice. */ allowNone?: boolean }) {
  const [open, setOpen] = useState(false);
  /** Inside a side panel (a top-layer dialog) the list has to open inside it, or the panel hides it. */
  const [host, setHost] = useState<HTMLElement | null>(null);
  const jobs = workerById(worker).jobs.filter((job) => !job.addon).map((job) => job.name);
  const applicable = jobs.filter((job) => !unavailable.includes(job));
  const notApplicable = jobs.filter((job) => unavailable.includes(job));
  const picked = value === 'all' ? applicable : value.filter((job) => applicable.includes(job));
  const everyJob = picked.length === applicable.length;
  const set = (next: string[]) => onChange(next.length === applicable.length ? 'all' : next.length || allowNone ? next : 'all');
  const toggle = (job: string) => set(picked.includes(job) ? picked.filter((item) => item !== job) : applicable.filter((item) => item === job || picked.includes(item)));
  const pill = jobsPill(picked.length, jobs.length);
  return (
    <Popover open={open} onOpenChange={setOpen} placement="bottom-start" showArrow={false} mainAxisDistance={4}>
      <Popover.Trigger asChild>
        <TextButton className="at-btn" variant="secondary" size="default" type="button" prefixIcon={icon} suffixIcon="ChevronDown" aria-label={`${label}: ${pill}`} aria-haspopup="listbox" aria-expanded={open} onClick={(e) => { setHost(e.currentTarget.closest('dialog')); setOpen(!open); }}>{pill}</TextButton>
      </Popover.Trigger>
      <Popover.Content className="at-pop" portalTarget={host ?? undefined}>
        <ul role="listbox" aria-label={label} aria-multiselectable="true">
          <li><label><Checkbox checked={everyJob} aria-label="All jobs" onChange={() => (everyJob ? set([]) : onChange('all'))} /><span>All jobs</span></label></li>
          {applicable.map((job) => <li key={job}><label><Checkbox checked={picked.includes(job)} aria-label={job} onChange={() => toggle(job)} /><span>{job}</span></label></li>)}
          {notApplicable.length ? <li className="at-group" role="presentation">Not applicable</li> : null}
          {notApplicable.map((job) => <li key={job}><label className="is-off"><Checkbox checked={false} isDisabled aria-label={`${job}, not applicable`} onChange={() => undefined} /><span>{job}<small>Not applicable to this tool</small></span></label></li>)}
        </ul>
      </Popover.Content>
    </Popover>
  );
}

/** The button with its label, for places that give it a line of its own. */
export function AppliesTo({ worker, value, onChange, label = 'Applies to' }: { worker: WorkerId; value: 'all' | string[]; onChange: (next: 'all' | string[]) => void; label?: string }) {
  return (
    <section className="at" aria-label={label}>
      <h4>{label}</h4>
      <AppliesSelect worker={worker} value={value} onChange={onChange} label={label} />
    </section>
  );
}
