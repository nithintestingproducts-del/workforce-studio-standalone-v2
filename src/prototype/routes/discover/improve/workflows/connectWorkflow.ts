import { WORKFLOWS_APP, addConnectorItem, dispatchStudio, getStudioState, selectedIds, type WorkerId } from '../../../../../lib/studio';
import type { WorkflowInsight } from './data';
import { markCreated, unmarkCreated } from './store';

/*
  V1: the last step of the guided set-up. You paste the link to the workflow you built and activated in Workflow Automator. Improve keeps the
  link so it can follow the workflow (that is what brings time won back and Tracking), and the workflow is added to the digital worker's
  Freshservice workflows so the worker can use it.
*/

export const WORKER_ID: Record<WorkflowInsight['worker'], WorkerId> = {
  'Hardware Handler': 'hh',
  'Software Handler': 'sh',
  'Ticket Resolver': 'tr',
  Freshworker: 'mc',
};

const idOf = (insight: WorkflowInsight) => `improve-${insight.id}`;

/** Does it look like a link to a page: a web address, or an address inside the product. */
export const isLink = (text: string) => /^(https?:\/\/\S+|\/\S+)$/.test(text.trim());

export function connectWorkflow(insight: WorkflowInsight, link: string) {
  const worker = WORKER_ID[insight.worker];
  addConnectorItem(WORKFLOWS_APP, { id: idOf(insight), name: insight.title, does: insight.problem, kind: 'act' });
  dispatchStudio({ type: 'picks', worker, app: WORKFLOWS_APP, ids: [...new Set([...selectedIds(getStudioState(), worker, WORKFLOWS_APP), idOf(insight)])] });
  markCreated(insight.id, insight.worker, link.trim());
}

/** Stop following it, take it off the worker's list, and put the recommendation back to open. */
export function disconnectWorkflow(insight: WorkflowInsight) {
  const worker = WORKER_ID[insight.worker];
  dispatchStudio({ type: 'picks', worker, app: WORKFLOWS_APP, ids: selectedIds(getStudioState(), worker, WORKFLOWS_APP).filter((id) => id !== idOf(insight)) });
  unmarkCreated(insight.id);
}
