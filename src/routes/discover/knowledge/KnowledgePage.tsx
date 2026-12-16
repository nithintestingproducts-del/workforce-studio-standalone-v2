import type { WorkerId } from '../../../lib/studio';
import { KnowledgeLibrary } from './KnowledgeLibrary';
import '../tools/tools.css';
import './knowledge.css';

/**
 * Knowledge for one worker: the one library (KnowledgeLibrary.tsx), for every worker, Knowledge Curator included. What differs for the
 * Curator is only what it offers to choose from: the IT Support workspace, selected by default.
 */
export function KnowledgePage({ worker }: { worker: WorkerId }) {
  return <KnowledgeLibrary worker={worker} />;
}
