import { Modal, TextButton } from '@freshworks/dew-components';
import type { KcBulkPublishView } from '../kcTypes';
import { useKc } from './useKc';
import './kc-authority.css';

/** The articles about to be published. Presentational, so it can be rendered on its own. */
export function BulkPublishList({ bulk }: { bulk: KcBulkPublishView }) {
  return (
    <div className="kca-bulk-list kca-table-wrap">
      <table className="kca-table">
        <caption>Accepted articles that will be published</caption>
        <thead>
          <tr>
            <th scope="col">Article</th>
            <th scope="col">Job</th>
            <th scope="col">Approved by</th>
            <th scope="col" className="is-num">Evidence</th>
            <th scope="col">Edit</th>
          </tr>
        </thead>
        <tbody>
          {bulk.articles.map((item) => (
            <tr key={item.id}>
              <th scope="row">{item.article}</th>
              <td className="is-muted">{item.jobLabel}</td>
              <td>{item.approvedBy}</td>
              <td className="is-num">{item.evidence} {item.evidence === 1 ? 'ticket' : 'tickets'}</td>
              <td className="is-muted">{item.editLabel}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Asks for one explicit confirmation before accepted drafts are published together. */
export function BulkPublishDialog() {
  const { kc, state, dispatch } = useKc();
  const bulk = kc.bulkPublish;
  const close = () => dispatch({ type: 'sheet', sheet: null });
  const label = bulk.count === 1 ? 'article' : 'articles';

  return (
    <Modal open={state.sheet === 'bulkPublish'} onOpenChange={(open) => { if (!open) close(); }}>
      <Modal.Content size="lg">
        <Modal.Header title={`Publish ${bulk.count} accepted ${label}?`} description={bulk.confirmation} />
        <Modal.Body>
          <BulkPublishList bulk={bulk} />
        </Modal.Body>
        <Modal.Footer>
          <TextButton variant="secondary" type="button" onClick={close}>Cancel</TextButton>
          <TextButton variant="primary" type="button" onClick={() => dispatch({ type: 'kc-bulk-confirm', count: bulk.count })}>
            Publish {bulk.count} {label}
          </TextButton>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
}
