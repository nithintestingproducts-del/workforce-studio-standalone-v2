import { useState } from 'react';
import { SliderPanel, TextButton, useToast } from '@freshworks/dew-components';
import circleCheck from '../../../../../assets/kc/circle-check.svg';
import copyIcon from '../../../../../assets/kc/copy.svg';
import arrowUp from '../../../../../assets/kc/arrow-up.svg';
import kbSmall from '../../../../../assets/kc/kb-small.svg';
import { BASE, type GroupArticle } from './kcSuggestions';
import type { Rec } from './kcRecs';
import './kc-conflict.css';

type Role = 'truth' | 'keep' | 'conflict' | 'duplicate';
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** What each article in the group is called on its card: the source of truth first, the others by what they do to it. */
function roleOf(article: GroupArticle, index: number, kind: Rec['kind']): Role {
  if (index === 0) return 'truth';
  return article.keep ? 'keep' : kind === 'duplicate' ? 'duplicate' : 'conflict';
}
const TAG: Record<Role, string> = { truth: 'Source of truth', keep: 'Keep', conflict: 'Conflict', duplicate: 'Duplicate' };

/** The article, written out so the part that matters can be marked. The marked part is what the card says, word for word. */
function bodyOf(article: GroupArticle, kind: Rec['kind']) {
  const topic = article.name.replace(/\s*\(\d{4}\)$/, '');
  return {
    intro: `We want you to get a clear answer the first time. Here is what “${topic}” covers today:`,
    sections: [
      { heading: '1. Who it applies to', body: 'Every employee, on a company device or a personal one that is enrolled.' },
      { heading: kind === 'duplicate' ? '2. The steps' : '2. What the policy says', body: article.lines.join(' '), mark: true },
      { heading: '3. How to ask', body: 'Raise a request with the IT Support team and add what you have already tried.' },
      { heading: '4. Still stuck', body: 'Reach IT Support from the portal, or call the help desk on 1800-000-0000.' },
    ],
  };
}

/**
 * Compare the articles in a conflict or a duplicate, as the Figma slider has it. The articles are listed on the left, source of truth
 * first; the one you pick opens on the right with the part that matters marked. Hover the mark to read why. One group, no pager.
 */
export function KcConflictSlider({ rec, onClose }: { rec: Rec; onClose: () => void }) {
  const group = rec.group!;
  const { addSuccessToast } = useToast();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const article = group.articles[index]!;
  const role = roleOf(article, index, rec.kind);
  const good = role === 'truth' || role === 'keep';
  const body = bodyOf(article, rec.kind);
  const url = `${BASE}/article/${rec.kind === 'conflict' ? 'conflict' : 'duplicate'}/${slug(article.name)}`;
  const category = (folder: string) => folder.split('›').pop()!.trim();

  const copy = () => {
    void navigator.clipboard?.writeText(article.lines.join(' ')).catch(() => undefined);
    addSuccessToast({ message: 'Copied the content.', autoClose: true, timeout: 3000 });
  };

  return (
    <SliderPanel open onOpenChange={(next) => { if (!next) onClose(); }}>
      <SliderPanel.Content size="wider" placement="right" portalTarget={document.body} onClose={onClose} aria-label={`See reasoning: ${group.title}`}>
        <SliderPanel.Content.Body className="kx">
          <div className="kx-pane">
            <aside className="kx-rail" aria-label="The articles">
              <div className="kx-rail-h">
                <h3>{group.title}</h3>
                <p>{rec.kind === 'duplicate' ? 'Following articles say the same thing. Keep one and merge the useful parts into it.' : 'Following articles have conflicting answers or solutions for the same question.'}</p>
                <p className="kx-decide"><b>What gets decided</b>{rec.kind === 'duplicate' ? 'Keep one article and merge the useful parts of the others into it. The rest move to trash.' : 'Pick the version people should trust. The others are deleted or changed to match it.'}</p>
              </div>
              <ul className="kx-docs">
                {group.articles.map((item, position) => {
                  const itemRole = roleOf(item, position, rec.kind);
                  const expanded = open.has(position);
                  const text = item.lines.join(' ');
                  return (
                    <li key={item.name} className={`kx-doc is-${itemRole}${position === index ? ' is-on' : ''}`}>
                      <button type="button" className="kx-doc-hit" aria-pressed={position === index} onClick={() => setIndex(position)}>
                        <span className={`kx-tag is-${itemRole}`}>
                          {itemRole === 'truth' ? <img src={circleCheck} alt="" width={14} height={14} /> : null}
                          {TAG[itemRole]}{item.match ? ` · ${item.match}% match` : ''}
                        </span>
                        <b>{item.name}</b>
                        <span className="kx-cat"><img src={kbSmall} alt="" width={14} height={14} />{category(item.folder)}</span>
                      </button>
                      <p className={`kx-snip${expanded ? ' is-open' : ''}`}>… {text}{expanded ? '' : '…'}
                        <button type="button" className="kx-more" onClick={() => setOpen((now) => { const next = new Set(now); if (next.has(position)) next.delete(position); else next.add(position); return next; })}>{expanded ? 'less' : 'more'}</button>
                      </p>
                    </li>
                  );
                })}
              </ul>
            </aside>

            <article className="kx-view" aria-label={article.name}>
              <h2 className="kx-h">{article.name}</h2>
              <p className="kx-meta">
                <span className="kx-cat"><img src={kbSmall} alt="" width={14} height={14} />{category(article.folder)}</span>
                <i aria-hidden="true" />
                <span>Last updated {article.updated}</span>
                <i aria-hidden="true" />
                <a className="kx-src" href={url} target="_blank" rel="noopener noreferrer">Go to source <img src={arrowUp} alt="" width={12} height={12} /></a>
              </p>
              <p className="kx-intro">{body.intro}</p>
              {body.sections.map((section) => (
                <div key={section.heading} className="kx-sec">
                  <h4>{section.heading}</h4>
                  {section.mark ? (
                    <div className={`kx-hit is-${good ? 'good' : 'bad'}`}>
                      <p className="kx-mark" tabIndex={0} aria-describedby="kx-why">{section.body}</p>
                      <div className="kx-pop" role="tooltip" id="kx-why">
                        <div className="kx-pop-b">
                          <b>{good ? 'See reasoning is the authoritative version' : rec.kind === 'duplicate' ? 'Duplicate content detected' : 'Conflicting content detected'}</b>
                          <p>{good
                            ? 'This guidance consistently resolved these questions across support tickets and lines up with what agents tell people.'
                            : rec.kind === 'duplicate'
                              ? 'This section repeats the article you keep. The useful parts are merged into it.'
                              : 'This section differs from the verified answer. Review it and apply the source of truth across the related articles.'}</p>
                          {good ? (
                            <div className="kx-pop-n"><small>Suggestion based on human response</small><b>{group.tickets} tickets</b></div>
                          ) : null}
                        </div>
                        <div className="kx-pop-f">
                          {good
                            ? <TextButton variant="secondary" size="mini" type="button" onClick={copy}><span className="kx-btn"><img src={copyIcon} alt="" width={12} height={12} />Copy content</span></TextButton>
                            : <TextButton variant="secondary" size="mini" type="button" onClick={() => setIndex(0)}><span className="kx-btn"><img src={arrowUp} alt="" width={12} height={12} />Go to source of truth</span></TextButton>}
                        </div>
                      </div>
                    </div>
                  ) : <p>{section.body}</p>}
                </div>
              ))}
            </article>
          </div>
        </SliderPanel.Content.Body>
      </SliderPanel.Content>
    </SliderPanel>
  );
}
