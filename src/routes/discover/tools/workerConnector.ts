import { connectorItems, dispatchStudio, workers, type WorkerId } from '../../../lib/studio';

/**
 * A connector is connected once, for the whole Studio. Each worker then has it switched on or off. Switching it on gives that worker every
 * tool (it can trim them with Modify); switching it off keeps its picks and scopes for later.
 */
export function setConnectorForWorker(worker: WorkerId, app: string, on: boolean) {
  dispatchStudio({ type: 'connectorOn', worker, app, on });
  if (on) dispatchStudio({ type: 'picks', worker, app, ids: connectorItems(app).map((item) => item.id) });
}

/** Connecting from one worker's page switches it on for that worker only; the others see it connected and off, to switch on themselves. */
export function connectFromWorker(worker: WorkerId, app: string) {
  for (const other of workers) if (other.id !== worker) dispatchStudio({ type: 'connectorOn', worker: other.id, app, on: false });
  setConnectorForWorker(worker, app, true);
}
