import { useState, type ReactNode } from 'react';
import { InputField, Modal, TextButton } from '@freshworks/dew-components';
import WorkerLabel from '../../../components/WorkerLabel';
import { WORKER_IDS, type Assumptions, type WorkerId } from '../../../lib/roi/config';
import { logWhen } from '../../../lib/roi/format';
import { workerById } from '../../../lib/roi/mock';
import { useCanEditAssumptions } from '../../../lib/roi/access';
import { saveAssumptions, useAssumptionLog, useAssumptions } from '../../../lib/roi/store';
import { ASSUMPTIONS_SAVED_TOAST } from './api';

export type AssumptionsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after a save with the toast copy to show. */
  onSaved?: (message: string) => void;
};

type Draft = { rate: string; hoursPerMonth: string; costs: Record<WorkerId, string> };

const toDraft = (a: Assumptions): Draft => ({
  rate: String(a.rate),
  hoursPerMonth: String(a.hoursPerMonth),
  costs: { conc: String(a.costs.conc), tr: String(a.costs.tr), kc: String(a.costs.kc) },
});

/** Blank or unreadable keeps the old number: the store ignores NaN. */
const read = (text: string) => (text.trim() === '' ? Number.NaN : Number(text));

function Field({ id, label, unit, value, disabled, onChange }: {
  id: string; label: ReactNode; unit: string; value: string; disabled: boolean; onChange: (value: string) => void;
}) {
  return (
    <div className="val-field">
      <label htmlFor={id}>{label}</label>
      <InputField id={id} disabled={disabled} className="val-input">
        <InputField.Field>
          <InputField.Input type="number" inputMode="decimal" min={0} value={value} onChange={(_, e) => onChange(e.target.value)} />
        </InputField.Field>
      </InputField>
      <span>{unit}</span>
    </div>
  );
}

function DialogBody({ onClose, onSaved }: { onClose: () => void; onSaved?: (message: string) => void }) {
  const assumptions = useAssumptions();
  const log = useAssumptionLog();
  const canEdit = useCanEditAssumptions();
  const [draft, setDraft] = useState<Draft>(() => toDraft(assumptions));

  const save = () => {
    saveAssumptions({
      rate: read(draft.rate),
      hoursPerMonth: read(draft.hoursPerMonth),
      costs: { conc: read(draft.costs.conc), tr: read(draft.costs.tr), kc: read(draft.costs.kc) },
    });
    onClose();
    onSaved?.(ASSUMPTIONS_SAVED_TOAST);
  };

  return (
    <>
      <Modal.Header title="How we calculate this" description="Change the numbers to match your team. Every figure updates, and past months recalculate." />
      <Modal.Body className="val-dialog-body" tabIndex={0} role="region" aria-label="Numbers, formulas and recent changes">
        <Field id="a_rate" label="What an hour of your team’s time costs" unit="$ an hour" value={draft.rate} disabled={!canEdit}
          onChange={(rate) => setDraft({ ...draft, rate })} />
        <Field id="a_hpm" label="Hours in a working month" unit="hours" value={draft.hoursPerMonth} disabled={!canEdit}
          onChange={(hoursPerMonth) => setDraft({ ...draft, hoursPerMonth })} />
        {WORKER_IDS.map((id) => (
          <Field key={id} id={`a_${id}`} label={<WorkerLabel worker={id}>{`What ${workerById(id).name} costs`}</WorkerLabel>} unit="$ a month" value={draft.costs[id]} disabled={!canEdit}
            onChange={(cost) => setDraft({ ...draft, costs: { ...draft.costs, [id]: cost } })} />
        ))}
        {canEdit ? null : <p className="val-muted val-small">Only admins can change these numbers.</p>}

        <ul className="val-formulas">
          <li><b>Hours saved</b> = how many × minutes your team would have spent on each</li>
          <li><b>Saved</b> = hours × hourly cost</li>
          <li><b>Net</b> = saved − spend. <b>ROI</b> = net ÷ spend</li>
          <li><b>Full-time people</b> = hours ÷ hours in a working month</li>
        </ul>

        <p className="val-eyebrow">Recent changes</p>
        <ul className="val-log">
          {log.slice(0, 5).map((entry) => (
            <li key={entry.id}>
              <span>{`${logWhen(entry.at)} · ${entry.who}`}</span>
              <span>{entry.text}</span>
            </li>
          ))}
        </ul>
      </Modal.Body>
      <Modal.Footer>
        <TextButton variant="secondary" type="button" onClick={onClose}>Cancel</TextButton>
        <TextButton variant="primary" type="button" disabled={!canEdit} onClick={save}>Update</TextButton>
      </Modal.Footer>
    </>
  );
}

/** "How we calculate this". Saving recalculates every screen and adds one log entry per changed number. */
export function AssumptionsDialog({ open, onOpenChange, onSaved }: AssumptionsDialogProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Content size="sm" containerClassNames="val-dialog">
        {open ? <DialogBody onClose={() => onOpenChange(false)} onSaved={onSaved} /> : null}
      </Modal.Content>
    </Modal>
  );
}
