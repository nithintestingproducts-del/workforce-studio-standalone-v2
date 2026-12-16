import { TextButton } from '@freshworks/dew-components';
import { LAUNCH_ARTICLES } from '../../../../lib/studio';
import { SHOW_ASSISTANT } from '../../assistantFlag';

const Chev = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5.5l6.5 6.5L9 18.5" /></svg>;
const icon = (d: string) => <span className="lc-hicon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0066CC" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg></span>;

/** Talk to a person, read up, or ask AI. The same three wide cards on the Overview and in the setup flow. */
export function TalkToUs({ title, lede, id, onNote, onAskAi }: { title: string; lede: string; id: string; onNote: (text: string) => void; onAskAi: () => void }) {
  return (
    <section aria-labelledby={id} className="lc-sec">
      <h2 id={id} className="lc-h2">{title}</h2>
      <p className="lc-lead">{lede}</p>
      <div className="lc-help">
        <div>
          {icon('M12 11.5a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7M5 20a7 7 0 0 1 14 0')}
          <div><p className="lc-ht">Talk to our support team</p><p className="lc-hd">Get help, or let someone walk you through going live.</p></div>
          <div className="lc-hbtns">
            <TextButton variant="primary" type="button" onClick={() => onNote('Opening chat with support')}>Chat with support</TextButton>
            <TextButton variant="secondary" type="button" onClick={() => onNote('Booking a 20-minute setup call')}>Book a setup call</TextButton>
          </div>
        </div>
        <div className="lc-hlinks">
          {icon('M4 5.5c2.7-1 5.4-.8 8 .8c2.6-1.6 5.3-1.8 8-.8V19c-2.7-1-5.4-.8-8 .8c-2.6-1.6-5.3-1.8-8-.8zM12 6.3v13.5')}
          <p className="lc-ht">Learn how digital workers work</p>
          <ul>{LAUNCH_ARTICLES.map((label) => <li key={label}><button type="button" onClick={() => onNote(`Opening: ${label}`)}>{label}<Chev /></button></li>)}</ul>
        </div>
        {SHOW_ASSISTANT ? (
        <div>
          {icon('M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM9 9.5a3 3 0 1 1 3 3v1M12 15.5h.01')}
          <div><p className="lc-ht">Ask AI</p><p className="lc-hd">Ask anything, like “What can Ticket Resolver fix on its own?”</p></div>
          <div className="lc-hbtns"><TextButton variant="secondary" type="button" onClick={onAskAi}>Ask a question</TextButton></div>
        </div>
        ) : null}
      </div>
    </section>
  );
}
