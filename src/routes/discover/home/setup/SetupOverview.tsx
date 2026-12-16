import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Toast } from '../../../../components/ui/Toast';
import './setup.css';
import './setup-overview.css';
import { ChapterProblem } from './ChapterProblem';
import { EndCta } from './EndCta';
import { GoLivePath } from './GoLivePath';
import { HANDOFF_AVATAR } from './mock';
import { MoreCards } from './MoreCards';
import { SetupHero } from './SetupHero';
import { SetupOverviewHeader } from './SetupOverviewHeader';
import { SetupOverviewError, SetupOverviewSkeleton } from './SetupOverviewStates';
import type { OverviewSetup } from './types';

export interface SetupOverviewProps {
  /** The return value of useOverviewSetup(). */
  setup: OverviewSetup;
}

/** The first view of the page fades its sections up in turn; later visits in the session show them at once. */
let revealed = false;

const delay = (index: number): CSSProperties => ({ ['--ps-i' as string]: index });

/** The Setup (before go-live) Overview: hero, three chapters and a closing bar. Everything comes from `setup`. */
export function SetupOverview({ setup }: SetupOverviewProps) {
  const { status, retry, data, derived, actions, toast } = setup;
  const { copy, labels, workers } = data;
  const reveal = useRef(!revealed).current;
  useEffect(() => {
    if (status === 'ready') revealed = true;
  }, [status]);
  const section = (index: number, node: ReactNode) => (
    <div className={reveal ? 'ps-reveal' : undefined} style={reveal ? delay(index) : undefined}>
      {node}
    </div>
  );

  return (
    <div className="ps">
      <SetupOverviewHeader exampleLabel={labels.text.example} />
      {status === 'loading' ? <SetupOverviewSkeleton label={copy.loadingLabel} /> : null}
      {status === 'error' ? <SetupOverviewError copy={data.errorCopy} onRetry={retry} /> : null}
      {status === 'ready' ? (
        <>
          {section(0, <SetupHero hero={data.hero} demo={data.demo} facts={data.facts} workers={workers} />)}
          {section(1, <ChapterProblem setup={setup} />)}
          {section(2, (
            <GoLivePath
              copy={copy.chapter2}
              workers={workers}
              relay={data.relay}
              config={data.config}
              handoffAvatar={HANDOFF_AVATAR}
              estimateLabel={labels.text.estimate}
              derived={derived}
              actions={actions}
            />
          ))}
          {section(3, <MoreCards copy={copy.chapter3} items={data.more} workers={workers} onAdd={actions.addAfter} />)}
          {section(4, <EndCta {...copy.endCta} onStart={actions.startSetup} />)}
        </>
      ) : null}
      {/* The live region stays mounted so each new message is announced. Toast clears itself via the store (TOAST_MS). */}
      <div aria-live="polite" className="ps-toast-region">
        <Toast message={toast.message} />
      </div>
    </div>
  );
}
