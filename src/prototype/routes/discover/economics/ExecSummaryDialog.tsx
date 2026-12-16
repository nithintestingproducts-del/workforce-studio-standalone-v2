import { Modal, TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { hrs, num, pct } from '../../../lib/roi/format';
import { PERIODS, type PeriodKey } from '../../../lib/roi/periods';
import type { CrewEconomics, WorkerEconomics } from '../../../lib/economics/engine';

/** Preview of the one-page executive summary for the CIO or CFO. Scope follows the open tab. */
export function ExecSummaryDialog({
  open,
  onOpenChange,
  crew,
  worker,
  period,
  onExport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  crew: CrewEconomics;
  worker: WorkerEconomics | null;
  period: PeriodKey;
  onExport: () => void;
}) {
  const scope = worker ?? crew;
  const rows = worker ? [worker] : [...crew.workers].sort((a, b) => b.hours - a.hours);
  const max = Math.max(...rows.map((r) => r.hours));
  const who = worker ? worker.name : 'Your digit workers';
  const rate = scope.attempted ? (scope.realized / scope.attempted) * 100 : 0;

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Content size="md" containerClassNames="eco-dialog">
        <Modal.Header title="Executive summary" description={`One-page PDF · ${worker ? worker.name : 'Crew'} · ${PERIODS[period].label}`} />
        <Modal.Body>
          <div className="eco-paper">
            <p className="eco-paper-eyebrow">Digital workforce value · Acme · {PERIODS[period].label}</p>
            <h2>{who} freed {hrs(scope.hours)} of team capacity</h2>
            <div className="eco-kpis is-3">
              <div className="eco-kpi is-hero"><span className="eco-kpi-label">Capacity freed</span><p className="eco-kpi-value num">{num(scope.hours)}<span className="eco-kpi-unit">hrs</span></p></div>
              <div className="eco-kpi is-tint"><span className="eco-kpi-label">{worker ? `${worker.meta.artefact.many} impacted` : 'Artefacts impacted'}</span><p className="eco-kpi-value num">{num(scope.artefacts)}</p></div>
              <div className="eco-kpi is-tint"><span className="eco-kpi-label">Jobs confirmed</span><p className="eco-kpi-value num">{pct(rate)}</p></div>
            </div>
            <ul className="eco-bars">
              {rows.map((r) => (
                <li key={r.id} className="eco-bar is-static">
                  <span className="eco-bar-name"><WorkerAvatar worker={r.routeId} size="sm" />{r.name}</span>
                  <span className="eco-track"><i className="is-brand" style={{ transform: `scaleX(${r.hours / max})` }} /></span>
                  <b className="eco-bar-value num">{hrs(r.hours)}</b>
                </li>
              ))}
            </ul>
            <p className="val-muted val-small">
              Method: a job counts only when it was completed and confirmed by an independent check, and no person reversed it.
              Hours use Freshworks standard minutes per job. {hrs(scope.pendingHours)} are still pending confirmation and are not included.
            </p>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <TextButton variant="secondary" type="button" onClick={() => onOpenChange(false)}>Cancel</TextButton>
          <TextButton variant="primary" type="button" onClick={onExport}>Download PDF</TextButton>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
}
