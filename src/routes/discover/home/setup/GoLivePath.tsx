import './setup-path.css';
import './setup-path-list.css';
import './setup-path-relay.css';
import './setup-path-skeleton.css';
import { AllSetNote } from './AllSetNote';
import { ChapterHeading } from './ChapterHeading';
import { PATH_ID, PATH_TITLE_ID } from './derive';
import { QuestionHeader } from './QuestionHeader';
import { RelayDiagram } from './RelayDiagram';
import { SetupCounter, SetupList } from './SetupList';
import type { OverviewSetup } from './types';

export { GoLivePathSkeleton } from './GoLivePathSkeleton';

type Data = OverviewSetup['data'];
type Derived = OverviewSetup['derived'];

export interface GoLivePathProps {
  /** copy.chapter2 */
  copy: Data['copy']['chapter2'];
  workers: Data['workers'];
  relay: Data['relay'];
  config: Data['config'];
  /** HANDOFF_AVATAR from mock.ts. The hook does not expose it yet, so the page passes it. */
  handoffAvatar: { name: string; glyph: string };
  /** labels.text.estimate */
  estimateLabel: string;
  derived: Pick<Derived, 'doneCount' | 'configTotal' | 'progress' | 'allSet' | 'isConfigDone'>;
  actions: Pick<OverviewSetup['actions'], 'setConfigDone'>;
}

/** Chapter 2: set up Ticket Resolver. Question A (how the pieces work together) and B (what to set up). */
export function GoLivePath({ copy, workers, relay, config, handoffAvatar, estimateLabel, derived, actions }: GoLivePathProps) {
  const { allSet: note } = copy.config;
  return (
    <section id={PATH_ID} className="ps-chapter ps-path" aria-labelledby={PATH_TITLE_ID}>
      <ChapterHeading copy={copy} titleId={PATH_TITLE_ID} focusable />

      <QuestionHeader letter={copy.relay.letter} title={copy.relay.title} lead={copy.relay.lead} />
      <RelayDiagram steps={relay} workers={workers} loop={copy.relay.loop} youLabel={copy.relay.youLabel} />

      <QuestionHeader
        letter={copy.config.letter}
        title={copy.config.title}
        lead={copy.config.lead}
        aside={<SetupCounter doneCount={derived.doneCount} total={derived.configTotal} progress={derived.progress} />}
      />
      <SetupList
        items={config}
        workers={workers}
        handoffAvatar={handoffAvatar}
        isDone={derived.isConfigDone}
        onSetUp={actions.setConfigDone}
        doneLabel={copy.config.doneLabel}
        setUpLabel={copy.config.setUpLabel}
        estimateLabel={estimateLabel}
      />
      <AllSetNote show={derived.allSet} note={note} />
    </section>
  );
}
