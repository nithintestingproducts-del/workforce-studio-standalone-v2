import { useEffect, useRef, useState } from 'react';
import { Checkbox, Icon, IconButton, Modal, SliderPanel, Tag, TextButton, Tooltip, useToast } from '@freshworks/dew-components';
import { StickyFooter } from '../../../../../components/ui/StickyFooter';
import { BOOT_CATEGORIES, BOOT_CHECKS, bootBody, bootTotals, type BootArticle } from './kbStructure';
import './kc-bootstrap.css';

const BEAT_MS = 900;
const SHOWN = 3;

/** Publish all: the checks that were run, and one tick that a person has reviewed the structure. Then every article goes live at once. */
function PublishDialog({ total, onCancel, onPublished }: { total: number; onCancel: () => void; onPublished: () => void }) {
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const ready = reviewed && !busy;
  const publish = () => {
    if (!ready) return;
    setBusy(true);
    timer.current = window.setTimeout(onPublished, BEAT_MS);
  };
  return (
    <Modal open onOpenChange={(next) => { if (!next && !busy) onCancel(); }}>
      <Modal.Content size="md" placement="center">
        <Modal.Header title={`Publish ${total} ${total === 1 ? 'article' : 'articles'}`} description={total === 1 ? 'It goes live now.' : 'They go live together.'} />
        <Modal.Body className="kb-dlg">
          <section aria-labelledby="kb-chk">
            <h4 id="kb-chk" className="kb-dlg-h">Checked for you</h4>
            <ul className="kb-checks">
              {BOOT_CHECKS(total).map((check) => (
                <li key={check.id}>
                  <span className="kb-check-ic" aria-hidden="true"><Icon name="CircleCheck" size="md" color="currentColor" /></span>
                  <span><b>{check.label}</b><small>{check.detail}</small></span>
                </li>
              ))}
            </ul>
          </section>
          <label className="kb-review">
            <Checkbox checked={reviewed} onChange={() => setReviewed((now) => !now)} aria-label="I have reviewed the structure and the drafts" />
            <span>I have reviewed the structure and the drafts.</span>
          </label>
        </Modal.Body>
        <Modal.Footer>
          <TextButton variant="secondary" type="button" disabled={busy} onClick={onCancel}>Cancel</TextButton>
          <TextButton variant="primary" type="button" disabled={!ready} onClick={publish}>{busy ? 'Publishing…' : `Publish ${total} ${total === 1 ? 'article' : 'articles'}`}</TextButton>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
}

/** The gray tag with how many past tickets an article came from; its tooltip says what that means. The tooltip mounts on the client only. */
function TicketTag({ tickets }: { tickets: number }) {
  const [client, setClient] = useState(false);
  useEffect(() => setClient(true), []);
  const n = tickets.toLocaleString('en-US');
  const tag = <span className="kb-tix" tabIndex={0}><Tag variant="gray">From {n} tickets</Tag></span>;
  return client ? <Tooltip content={`Written from ${n} past tickets that asked the same question. More tickets means stronger evidence.`} placement="top">{tag}</Tooltip> : tag;
}

/** View article: the draft's proof. How many tickets it came from, which ones, and how it was written. */
function ArticleSlider({ article, category, onClose }: { article: BootArticle; category: string; onClose: () => void }) {
  return (
    <SliderPanel open onOpenChange={(next) => { if (!next) onClose(); }}>
      <SliderPanel.Content placement="right" portalTarget={document.body} onClose={onClose} aria-label={article.title}>
        <SliderPanel.Content.Body className="kb-view">
          <p className="kb-view-cat">{category}</p>
          <h3 className="kb-view-t">{article.title}</h3>
          <p className="kb-view-lead">{bootBody(article).intro}</p>
          <h4 className="kb-view-h">Steps</h4>
          <ol className="kb-how">
            {bootBody(article).steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <h4 className="kb-view-h">Still stuck?</h4>
          <p className="kb-view-lead">{bootBody(article).help}</p>
        </SliderPanel.Content.Body>
      </SliderPanel.Content>
    </SliderPanel>
  );
}

/**
 * Knowledge Curator's Recommendations for a customer with a low or no knowledge base (Figma "Preview KB structure"): the structure it
 * proposes from past tickets, with the articles inside each category and what each would answer, a summary of what changes, and one
 * button to publish everything at once, behind a check, a review and a confirmation of who is doing it.
 */
export function KcBootstrap() {
  const { addSuccessToast } = useToast();
  const totals = bootTotals();
  const [open, setOpen] = useState<Set<string>>(new Set([BOOT_CATEGORIES[0]!.id]));
  // A category shows its top three articles, by how many requests they would answer; the rest are one tap away.
  const [more, setMore] = useState<Set<string>>(new Set());
  const [publishing, setPublishing] = useState(false);
  // Articles that are live. The ones ticked are the ones the next Publish acts on.
  const [live, setLive] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [viewing, setViewing] = useState<{ article: BootArticle; category: string } | null>(null);
  const published = live.size === totals.articles;
  const toPublish = picked.size ? [...picked].filter((id) => !live.has(id)) : BOOT_CATEGORIES.flatMap((category) => category.articles.map((article) => article.id)).filter((id) => !live.has(id));
  const pickOne = (id: string) => setPicked((now) => flip(now, id));
  const pickMany = (ids: string[], on: boolean) => setPicked((now) => { const next = new Set(now); ids.forEach((id) => (on ? next.add(id) : next.delete(id))); return next; });

  const flip = (set: Set<string>, id: string) => { const next = new Set(set); if (next.has(id)) next.delete(id); else next.add(id); return next; };
  const toggle = (id: string) => setOpen((now) => flip(now, id));
  const done = () => {
    setPublishing(false);
    setLive((now) => new Set([...now, ...toPublish]));
    setPicked(new Set());
    addSuccessToast({ message: `${toPublish.length} ${toPublish.length === 1 ? 'article' : 'articles'} published. Your digital workers can use them now.`, autoClose: true, timeout: 6000 });
  };

  return (
    <div className="kb-page" aria-label="Knowledge Curator recommendations, bootstrapping">

      <div className="kb-main">
        <div className="kb-list" role="group" aria-label="Proposed structure">
          <header className="kb-head">
            <h3 className="kb-title">{published ? 'Your knowledge base is live' : 'We bootstrap your knowledge base for you'}</h3>
            <p className="kb-sub">
              {published
                ? `${totals.articles} articles in ${totals.categories} new categories.`
                : `Your knowledge base is small, so we drafted ${totals.articles} articles from ${totals.tickets.toLocaleString('en-US')} of your past tickets.`}
            </p>
          </header>
          {BOOT_CATEGORIES.map((category) => {
            const expanded = open.has(category.id);
            const ids = category.articles.map((article) => article.id).filter((id) => !live.has(id));
            const ticked = ids.filter((id) => picked.has(id)).length;
            return (
              <section key={category.id} className={`kb-cat${expanded ? ' is-open' : ''}`}>
                <div className="kb-cat-head">
                  <span className="kb-box"><Checkbox checked={ids.length > 0 && ticked === ids.length} isIndeterminate={ticked > 0 && ticked < ids.length} isDisabled={ids.length === 0} onChange={() => pickMany(ids, ticked !== ids.length)} aria-label={`Select all articles in ${category.name}`} /></span>
                  <span className="kb-ic" aria-hidden="true"><Icon name="Folder" size="md" color="currentColor" /></span>
                  <b>{category.name}</b>
                  <span className="kb-count">{category.articles.length} articles</span>
                  <IconButton size="mini" withBackground iconName={expanded ? 'ChevronUp' : 'ChevronDown'} aria-expanded={expanded} aria-controls={`kb-${category.id}`} aria-label={`${expanded ? 'Collapse' : 'Expand'} ${category.name}`} onClick={() => toggle(category.id)} />
                </div>
                {expanded ? (
                  <ul className="kb-articles" id={`kb-${category.id}`}>
                    {(more.has(category.id) ? category.articles : category.articles.slice(0, SHOWN)).map((article) => (
                      <li key={article.id} className={`kb-article${picked.has(article.id) ? ' is-picked' : ''}`}>
                        <span className="kb-box"><Checkbox checked={picked.has(article.id)} isDisabled={live.has(article.id)} onChange={() => pickOne(article.id)} aria-label={`Select ${article.title}`} /></span>
                        <span className="kb-ic is-sm" aria-hidden="true"><Icon name="Article" size="md" color="currentColor" /></span>
                        <span className="kb-article-t">{article.title}</span>
                        {live.has(article.id) ? <Tag variant="green">Published</Tag> : <TicketTag tickets={article.tickets} />}
                        <TextButton variant="secondary" size="mini" type="button" onClick={() => setViewing({ article, category: category.name })}>View article</TextButton>
                      </li>
                    ))}
                    {category.articles.length > SHOWN ? (
                      <li className="kb-more">
                        <TextButton variant="link" size="mini" type="button" onClick={() => setMore((now) => flip(now, category.id))}>
                          {more.has(category.id) ? 'Show fewer' : `Show ${category.articles.length - SHOWN} more`}
                        </TextButton>
                      </li>
                    ) : null}
                  </ul>
                ) : null}
              </section>
            );
          })}
        </div>

        <aside className="kb-summary" aria-label="Summary">
          <div className="kb-sum-top"><span className="kb-ic"><Icon name="AiResponse" size="md" color="currentColor" /></span><b>Summary</b></div>
          <p className="kb-sum-line"><b>{totals.articles} articles in {totals.categories} categories</b>, written from {totals.tickets.toLocaleString('en-US')} past tickets. Your digital workers use them as soon as you publish.</p>
          <b className="kb-after-h">Where the articles come from</b>
          <p className="kb-sum-line">Each article was written from the past tickets that asked the same question. The gray tag on an article, for example <span className="kb-sum-tag">From 820 tickets</span>, is how many tickets it used. The more tickets, the stronger the evidence.</p>
          <b className="kb-after-h">{published ? 'Your KB now' : 'After these changes'}</b>
          <dl className="kb-after">
            <div><dt>{totals.after - totals.articles} articles</dt><dd><Icon name="ArrowRight" size="sm" color="currentColor" /></dd><dd className="is-good">{totals.after} articles</dd></div>
            <div><dt>{totals.categoriesAfter - totals.categories} categories</dt><dd><Icon name="ArrowRight" size="sm" color="currentColor" /></dd><dd className="is-good">{totals.categoriesAfter} categories</dd></div>
          </dl>
        </aside>
      </div>


      {published ? null : (
        <StickyFooter label="Publish the KB structure" note={picked.size ? `${picked.size} of ${totals.articles} selected` : `${totals.articles - live.size} articles ready to publish`}>
          {picked.size ? (
            <>
              <TextButton variant="primary" type="button" prefixIcon="AiResponse" onClick={() => setPublishing(true)}>Publish {toPublish.length} selected</TextButton>
              <TextButton variant="secondary" type="button" onClick={() => setPicked(new Set())}>Clear selection</TextButton>
            </>
          ) : (
            <TextButton variant="primary" type="button" prefixIcon="AiResponse" onClick={() => setPublishing(true)}>Publish all {toPublish.length} articles</TextButton>
          )}
        </StickyFooter>
      )}
      {viewing ? <ArticleSlider article={viewing.article} category={viewing.category} onClose={() => setViewing(null)} /> : null}
      {publishing ? <PublishDialog total={toPublish.length} onCancel={() => setPublishing(false)} onPublished={done} /> : null}
    </div>
  );
}
