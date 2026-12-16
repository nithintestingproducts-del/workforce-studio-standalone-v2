import { Modal, TextButton } from '@freshworks/dew-components';
import financeExportPreview from '../../../assets/discover/value/finance-export-preview.jpg';

export type ValueExportDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Shown instead of a file download when "Export for finance" is tapped. */
export function ValueExportDialog({ open, onOpenChange }: ValueExportDialogProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Content size="md" containerClassNames="val-export-dialog">
        {open ? (
          <>
            <Modal.Header title="Export for finance" />
            <Modal.Body className="val-export-body">
              <img src={financeExportPreview} alt="Finance export preview" className="val-export-image" />
            </Modal.Body>
            <Modal.Footer>
              <TextButton variant="primary" type="button" onClick={() => onOpenChange(false)}>Close</TextButton>
            </Modal.Footer>
          </>
        ) : null}
      </Modal.Content>
    </Modal>
  );
}
