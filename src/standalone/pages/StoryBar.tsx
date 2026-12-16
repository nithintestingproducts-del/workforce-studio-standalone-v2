import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import '../story.css';

/** Guided story mode: #/standalone/home?story=1. One floating Next button walks the pitch through the
 *  existing states (the same ?s1 / ?s2 / ?s3 deep links), so every real animation plays. */
export const STORY: { q: string; label: string }[] = [
  { q: 's1=start', label: 'Pick a helpdesk' },
  { q: 's1=auth', label: 'Connect Zendesk' },
  { q: 's1=reading', label: 'Reading your helpdesk' },
  { q: 's1=done', label: 'Helpdesk decoded' },
  { q: 's2=recommend', label: 'Where your answers live' },
  { q: 's2=reading', label: 'Reading Confluence and SharePoint' },
  { q: 's2=done', label: 'Knowledge connected' },
  { q: 's3=recommend', label: 'Recommended Digits' },
  { q: 's3=recommend&d3=concierge&v3=about', label: 'Meet Employee Concierge' },
  { q: 's3=recommend&d3=concierge&v3=ticket', label: 'A sample ticket' },
  { q: 's3=recommend&d3=concierge&v3=run', label: 'Digits work it together' },
  { q: 's3=recommend&d3=concierge&v3=resolved', label: 'Resolved in test mode' },
  { q: 's3=recommend', label: 'Hire the workforce' },
  { q: 's3=done', label: 'Hired, in test mode' },
  { q: 's4=proposal', label: 'Test run on your tickets' },
  { q: 's4=running', label: 'Replaying 200 tickets' },
  { q: 's4=result', label: 'Test run results' },
  { q: 's4=complete', label: 'Get started complete' },
  { q: 's5=clean', label: 'Approvals: your Digits learn' },
  { q: 's6=solved', label: 'A ticket solved in Zendesk' },
  { q: 's7=progress', label: 'Your progress' },
];

export default function StoryBar({ onRestart }: { onRestart: () => void }) {
  const [params, setParams] = useSearchParams();
  const raw = Number(params.get('story'));
  const i = Number.isFinite(raw) && raw >= 1 ? Math.min(raw, STORY.length) : 1;
  const go = (n: number) => {
    const next = Math.max(1, Math.min(STORY.length, n));
    if (next === 1) onRestart();
    setParams(new URLSearchParams('story=' + next + '&' + STORY[next - 1].q), { replace: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const last = i === STORY.length;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') go(last ? 1 : i + 1);
      if (e.key === 'ArrowLeft' && i > 1) go(i - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return createPortal(
    <nav className="story-bar" aria-label="Story">
      <button type="button" className="story-back" onClick={() => go(i - 1)} disabled={i === 1} aria-label="Back">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4" /></svg>
      </button>
      <span className="story-meta"><span className="story-n">{i} / {STORY.length}</span><span className="story-l">{STORY[i - 1].label}</span></span>
      <button type="button" className="story-next" onClick={() => go(last ? 1 : i + 1)}>
        {last ? 'Replay' : 'Next'}
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
      </button>
    </nav>,
    document.body,
  );
}
