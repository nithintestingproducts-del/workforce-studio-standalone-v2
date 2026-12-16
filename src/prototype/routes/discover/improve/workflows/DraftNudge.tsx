import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import { DRAFT_MS, WORKFLOW_INSIGHTS, isArticle } from './data';
import { stageLabel } from './SopCard';
import { stageOf, useTick, useWorkflowStore } from './store';
import { useImproveVersion } from './version';
import './workflows.css';

/*
  A draft takes a couple of minutes to build, and people leave the page while they wait. This follows them: on any Studio page, a small card
  shows how far the build is and takes them back, and when it finishes a card says so until they open it. It does not show on the insight
  page of the draft itself, where the build is already on screen. The tab title also says when a draft is ready.
*/

const ACK_KEY = 'improve.draftNudge.acked';
const loadAcked = (): string[] => {
  try {
    return JSON.parse(window.sessionStorage.getItem(ACK_KEY) ?? '[]') as string[];
  } catch {
    return [];
  }
};

export function DraftNudge() {
  const [version] = useImproveVersion();
  const recordOf = useWorkflowStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [acked, setAcked] = useState<string[]>(loadAcked);
  const seenBuilding = useRef(new Set<string>());

  const building = WORKFLOW_INSIGHTS.filter((insight) => stageOf(recordOf(insight.id)) === 'drafting');
  const now = useTick(building.length > 0, 400);
  building.forEach((insight) => seenBuilding.current.add(insight.id));

  // Only a draft that finished while this visit was open counts as news.
  const ready = WORKFLOW_INSIGHTS.filter((insight) => {
    const record = recordOf(insight.id);
    return seenBuilding.current.has(insight.id) && stageOf(record, now) === 'drafted' && !acked.includes(`${insight.id}:${record.approvedAt}`);
  });

  const ack = (id: string) => {
    const record = recordOf(id);
    const next = [...acked, `${id}:${record.approvedAt}`];
    setAcked(next);
    try {
      window.sessionStorage.setItem(ACK_KEY, JSON.stringify(next));
    } catch {
      /* private mode: the card just closes for this visit */
    }
  };

  const here = (id: string) => pathname.endsWith(`/improve/${id}`);
  const shownReady = ready.filter((insight) => !here(insight.id));
  const shownBuilding = building.filter((insight) => !here(insight.id));

  // Opening the draft's page counts as seeing it.
  useEffect(() => {
    ready.filter((insight) => here(insight.id)).forEach((insight) => ack(insight.id));
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // The tab says so too, for the person who is in another tab.
  const readyCount = ready.length;
  useEffect(() => {
    if (!readyCount) return;
    const original = document.title;
    document.title = `(Draft ready) ${original}`;
    return () => {
      document.title = original;
    };
  }, [readyCount]);

  // V1 builds nothing, so there is nothing to follow you.
  if (version === 'v1' || (!shownReady.length && !shownBuilding.length)) return null;

  return (
    <div className="wfx-nudges" aria-live="polite">
      {shownReady.slice(0, 2).map((insight) => (
        <div key={`r-${insight.id}`} className="wfx-nudge is-ready" role="status">
          <span className="wfx-nudge-tick" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3.5 8.4 3 3 6-6.4" />
            </svg>
          </span>
          <div className="wfx-nudge-body">
            <b>Your {isArticle(insight) ? 'article' : 'workflow'} draft is ready</b>
            <span>{insight.problem}</span>
          </div>
          <TextButton
            variant="primary"
            type="button"
            onClick={() => {
              ack(insight.id);
              navigate(`/discover/improve/${insight.id}`);
            }}
          >
            Review draft
          </TextButton>
          <button type="button" className="wfx-nudge-x" aria-label="Dismiss" onClick={() => ack(insight.id)}>
            ×
          </button>
        </div>
      ))}
      {shownBuilding.slice(0, 1).map((insight) => {
        const record = recordOf(insight.id);
        const progress = Math.min(1, Math.max(0, (now - (record.approvedAt ?? now)) / DRAFT_MS));
        const minutes = Math.max(1, Math.ceil((1 - progress) * 3));
        return (
          <div key={`b-${insight.id}`} className="wfx-nudge" role="status">
            <span className="wfx-nudge-ring" aria-hidden="true" />
            <div className="wfx-nudge-body">
              <b>Building your {isArticle(insight) ? 'article' : 'workflow'} draft</b>
              <span>{insight.problem}</span>
              <div className="wfx-pbar" aria-hidden="true">
                <i style={{ transform: `scaleX(${progress})` }} />
              </div>
              <small>
                {stageLabel(progress)} About {minutes} min left
                {shownBuilding.length > 1 ? ` · ${shownBuilding.length - 1} more building` : ''}
              </small>
            </div>
            <TextButton variant="secondary" type="button" onClick={() => navigate(`/discover/improve/${insight.id}`)}>
              View
            </TextButton>
          </div>
        );
      })}
    </div>
  );
}
