import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * The one page header: optional mark, eyebrow, title, lede, meta row, actions.
 * Flat on the page surface; whitespace and the tab bar below do the separating.
 */
export function PageHeader({
  title,
  lede,
  eyebrow,
  mark,
  meta,
  actions,
  id,
  compact = false,
}: {
  title: ReactNode;
  lede?: ReactNode;
  eyebrow?: string;
  mark?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  id?: string;
  /** Detail screens (a single conversation, a record) use the smaller title step. */
  compact?: boolean;
}) {
  return (
    <header className={`ui-page-head${mark ? ' has-mark' : ''}${compact ? ' is-compact' : ''}`}>
      {mark ? <div className="ui-page-mark">{mark}</div> : null}
      <div className="ui-page-copy">
        {eyebrow ? <p className="ui-page-eyebrow">{eyebrow}</p> : null}
        <h1 id={id} className="ui-page-title">
          {title}
        </h1>
        {lede ? <p className="ui-page-lede">{lede}</p> : null}
        {meta ? <div className="ui-page-meta">{meta}</div> : null}
      </div>
      {actions ? <div className="ui-page-actions">{actions}</div> : null}
    </header>
  );
}

/**
 * The one page layout: header, optional tab bar, content, optional side panel.
 * The side panel sits beside the content on wide screens and below it on narrow ones.
 */
export function Page({
  header,
  tabs,
  stickyLead,
  aside,
  children,
}: {
  header?: ReactNode;
  tabs?: ReactNode;
  /** A small card shown at the left of the tab bar once the page header has scrolled away. */
  stickyLead?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="ui-page">
      {header}
      {tabs || stickyLead ? <StickyTabs lead={stickyLead}>{tabs}</StickyTabs> : null}
      <div className={`ui-page-body${aside ? ' has-aside' : ''}`}>
        <div className="ui-page-main">{children}</div>
        {aside ? <aside className="ui-page-aside">{aside}</aside> : null}
      </div>
    </div>
  );
}

/**
 * Keeps the tab bar at the top of the scroll area, so you can change section from anywhere on the page.
 * A one-pixel marker above it tells us when it is stuck, so the bar only gets its edge once content is behind it.
 */
/** Height of the slim worker row. Keep in step with `--lead-h` in ui.css. */
const LEAD_HEIGHT = 40;

function StickyTabs({ lead, children }: { lead?: ReactNode; children?: ReactNode }) {
  const marker = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  const hasLead = Boolean(lead);
  const leadRef = useRef<HTMLDivElement>(null);

  // While the row is hidden, nothing in it can take focus or be read out.
  useEffect(() => {
    const node = leadRef.current;
    if (!node) return;
    if (stuck) node.removeAttribute('inert');
    else node.setAttribute('inert', '');
  }, [stuck, hasLead]);

  useEffect(() => {
    const node = marker.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    // The marker sits where the tabs would be unstuck. With a worker row the bar pins 40px earlier, so watch from 40px down.
    let scroller: HTMLElement | null = node.parentElement;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    const observer = new IntersectionObserver(([entry]) => setStuck(!entry!.isIntersecting), {
      root: scroller,
      rootMargin: `${hasLead ? -LEAD_HEIGHT : 0}px 0px 0px 0px`,
      threshold: 0,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasLead]);

  return (
    <>
      <div ref={marker} className="ui-page-marker" aria-hidden="true" />
      <div className={`ui-page-tabs${lead ? ' has-lead' : ''}${stuck ? ' is-stuck' : ''}`}>
        {lead ? <div ref={leadRef} className="ui-page-lead" role="group" aria-label="Worker">{lead}</div> : null}
        {children}
      </div>
    </>
  );
}
