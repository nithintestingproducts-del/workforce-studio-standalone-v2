import { useState } from 'react';
import { Checkbox, TextButton } from '@freshworks/dew-components';
import { Check } from './shared';
import { clearFeedback, dateLabel, sendFeedback, type Feedback, type Verdict } from './store';

/*
  V1: while SOP suggestions are in test, the one action on a recommendation is feedback. One question with three answers, then optional
  reasons (they change with the answer) and a note. Sending shows a green "Feedback sent" bar, and Change opens it again with the answers kept.
*/

const VERDICTS: { id: Verdict; title: string; hint: string }[] = [
  { id: 'yes', title: 'Yes, as it is', hint: 'The steps are right' },
  { id: 'change', title: 'Yes, with changes', hint: 'Close, but not quite' },
  { id: 'no', title: 'No', hint: 'Not for us' },
];

const REASONS: Record<Verdict, string[]> = {
  yes: ['Saves us real time', 'Steps match our process', 'Requesters will notice'],
  change: ['A step is missing', 'Wrong order', 'Needs another approval', 'Wrong team or worker'],
  no: ['Not a real problem for us', 'We already do this', 'Numbers look off', 'Too risky to automate'],
};

export const VERDICT_LABEL: Record<Verdict, string> = { yes: 'Yes, as it is', change: 'Yes, with changes', no: 'No' };

/** `own` is false when the answer is derived (connected or dismissed before the pilot), so there is nothing to clear. */
type Props = { id: string; finder: string; article: boolean; feedback?: Feedback; own?: boolean };

export function FeedbackPanel({ id, finder, article, feedback, own = true }: Props) {
  const [editing, setEditing] = useState(!feedback);
  const [verdict, setVerdict] = useState<Verdict | null>(feedback?.verdict ?? null);
  const [reasons, setReasons] = useState<string[]>(feedback?.reasons ?? []);
  const [note, setNote] = useState(feedback?.note ?? '');
  const [talk, setTalk] = useState(Boolean(feedback?.talk));
  const noun = article ? 'article' : 'workflow';

  if (feedback && !editing)
    return (
      <div className="wfx-ready is-connected" role="status">
        <span className="wfx-linkbadge" aria-hidden="true">
          <Check />
        </span>
        <div>
          <b>Feedback sent</b>
          <span>
            {VERDICT_LABEL[feedback.verdict]}
            {feedback.reasons.length ? ` · ${feedback.reasons.join(', ')}` : ''}. {feedback.talk ? 'Happy to talk. ' : ''}Sent {dateLabel(feedback.at)} by {feedback.by}. {finder} uses it to tune what it recommends next.
          </span>
        </div>
        <div className="wfx-actrow">
          <TextButton variant="secondary" type="button" onClick={() => setEditing(true)}>
            Change
          </TextButton>
        </div>
      </div>
    );

  const pick = (next: Verdict) => {
    if (next !== verdict) setReasons([]);
    setVerdict(next);
  };
  const toggle = (reason: string) => setReasons((now) => (now.includes(reason) ? now.filter((item) => item !== reason) : [...now, reason]));
  const send = () => {
    if (!verdict) return;
    sendFeedback(id, { verdict, reasons, note: note.trim() || undefined, talk });
    setEditing(false);
  };

  return (
    <section className="wfx-fb" aria-labelledby={`wfx-fb-${id}`}>
      <div>
        <h3 id={`wfx-fb-${id}`}>Would your team use this {noun}?</h3>
        <p>Your answer helps {finder} tune what it recommends next.</p>
      </div>

      <div className="wfx-fb-choice" role="radiogroup" aria-label="Your answer">
        {VERDICTS.map((item) => (
          <button key={item.id} type="button" role="radio" aria-checked={verdict === item.id} onClick={() => pick(item.id)}>
            <b>{item.title}</b>
            <span>{item.hint}</span>
          </button>
        ))}
      </div>

      {verdict ? (
        <div className="wfx-fb-more">
          <p className="wfx-fb-q">{verdict === 'yes' ? 'What makes it useful?' : verdict === 'change' ? 'What would you change?' : 'Why not?'} (optional)</p>
          <div className="wfx-fb-chips">
            {REASONS[verdict].map((reason) => (
              <button key={reason} type="button" aria-pressed={reasons.includes(reason)} onClick={() => toggle(reason)}>
                {reason}
              </button>
            ))}
          </div>
          <textarea id={`wfx-fb-note-${id}`} value={note} rows={2} placeholder="Anything else? (optional)" aria-label="Note" onChange={(event) => setNote(event.target.value)} />
        </div>
      ) : null}

      <Checkbox checked={talk} onChange={(checked) => setTalk(checked)} label="Happy to talk about this with the product team" />

      <div className="wfx-actrow">
        <TextButton variant="primary" type="button" disabled={!verdict} onClick={send}>
          Send feedback
        </TextButton>
        {feedback ? (
          <TextButton variant="link" type="button" onClick={() => setEditing(false)}>
            Cancel
          </TextButton>
        ) : null}
        {feedback && own ? (
          <TextButton
            variant="link"
            type="button"
            onClick={() => {
              clearFeedback(id);
              setVerdict(null);
              setReasons([]);
              setNote('');
            }}
          >
            Clear my feedback
          </TextButton>
        ) : null}
      </div>
    </section>
  );
}
