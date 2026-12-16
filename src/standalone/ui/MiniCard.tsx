import type { ReactNode } from 'react';
import { IconButton, Menu, Tag } from '@freshworks/dew-components';
import './mini-card.css';

export type Dot = 'green' | 'amber' | 'red' | 'blue' | 'gray';
export type MiniTag = { label: string; dot?: Dot; variant?: 'normal' | 'blue' | 'yellow' | 'red' | 'green' };

/** A small Dew tag, as the agents grid draws them: an optional status dot, then one or two words. */
export function MiniTagView({ tag }: { tag: MiniTag }) {
  return (
    <Tag variant={tag.variant ?? 'normal'}>
      {tag.dot ? <i className={`mc-dot is-${tag.dot}`} aria-hidden="true" /> : null}
      {tag.label}
    </Tag>
  );
}

/**
 * The one card for lists of things (Integrations, Digits), after the AI Agent Studio agents grid (Figma 5219:65551):
 * a 40px mark, the name, a row of small tags, one muted line, and a ⋮ menu in the top right. The whole card opens it.
 */
export function MiniCard({ mark, title, tags, meta, menu, onOpen, label, onMenu }: {
  mark: ReactNode; title: string; tags: MiniTag[]; meta?: ReactNode; menu?: { value: string; label: string }[]; onOpen: () => void; label?: string; onMenu?: (value: string) => void;
}) {
  return (
    <li className="mc-card">
      <button type="button" className="mc-open" onClick={onOpen}><span className="mc-sr">{label ?? `Open ${title}`}</span></button>
      <span className="mc-mark">{mark}</span>
      <span className="mc-title">{title}</span>
      {tags.length ? <span className="mc-tags">{tags.map((t) => <MiniTagView key={t.label} tag={t} />)}</span> : null}
      {meta ? <span className="mc-meta">{meta}</span> : null}
      {menu?.length ? (
        <span className="mc-more">
          <Menu
            options={menu}
            onClick={(o) => onMenu?.(o.value)}
            positioner={{ side: 'bottom', align: 'end', sideOffset: 4 }}
            aria-label={`More for ${title}`}
            slots={{ trigger: <IconButton size="mini" iconName="MoreVertical" aria-label={`More for ${title}`} /> }}
          />
        </span>
      ) : null}
    </li>
  );
}
