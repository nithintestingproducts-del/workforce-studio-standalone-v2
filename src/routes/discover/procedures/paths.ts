import { workerPath, type WorkerId } from '../../../lib/studio';

export const proceduresPath = (worker: WorkerId) => workerPath(worker, 'procedures');
export const newProcedurePath = (worker: WorkerId, job?: string) => `${proceduresPath(worker)}/new${job ? `?job=${encodeURIComponent(job)}` : ''}`;
export const editProcedurePath = (worker: WorkerId, id: string) => `${proceduresPath(worker)}/${id}/edit`;
