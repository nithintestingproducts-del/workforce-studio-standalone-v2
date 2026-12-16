import type { ReactNode } from 'react';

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
  aside,
  children,
}: {
  header: ReactNode;
  tabs?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="ui-page">
      {header}
      {tabs}
      <div className={`ui-page-body${aside ? ' has-aside' : ''}`}>
        <div className="ui-page-main">{children}</div>
        {aside ? <aside className="ui-page-aside">{aside}</aside> : null}
      </div>
    </div>
  );
}
