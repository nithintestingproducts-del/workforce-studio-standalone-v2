import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Tag } from '@freshworks/dew-components';
import './crew.css';

/*
 * The crew as a tree: Concierge on top, and the workers it hands work to below.
 * Two layouts of the same thing. `classic` is a spine with branches, one row per worker, for reading down.
 * `levels` is the root card over a row of portrait cards, for seeing the whole crew at once.
 * Supporting workers are not on the tree: they take no work from Concierge, so they sit on their own underneath.
 */

export type TreeNode = {
  id: string;
  title: string;
  line: string;
  /** The mark: a worker avatar, or a person glyph for the handover. */
  mark: ReactNode;
  /** The worker's colour, for the portrait card's art. */
  tint?: string;
  /** A short word on its role in the tree: Front door, A person. */
  tag?: string;
  /** A pending change on this node, beside its name: "Goes live on update", "Goes off on update". */
  badge?: string;
  /** Status as a dot and a word, when the tree shows it. */
  status?: { label: string; tone: 'live' | 'ready' | 'setup' };
  /** Greyed out, with this word on it ("Off", "Not set up"). */
  off?: string;
  /** Greyed out with no word, when something beside the node already says why. */
  dim?: boolean;
  /** Quiet but whole: the mark and words are muted, the card keeps its border and its action row stays in full colour. For "not ready yet". */
  muted?: boolean;
  /** The one you were sent here for: a ring that settles, and a data-worker mark so it can be found and scrolled to. */
  highlight?: boolean;
  /** A row under the card's own row, set off by a line: something this person has to do, with its link. */
  note?: ReactNode;
  /** A control that belongs to this node, such as a switch. A node with one is never a link. */
  action?: ReactNode;
  href?: string;
};

function NodeBody({ node, portrait }: { node: TreeNode; portrait: boolean }) {
  const dot = node.status ? <i className={`ct-dot is-${node.status.tone}`} aria-hidden="true" /> : null;
  if (portrait) {
    return (
      <>
        <span className="ct-art" data-w={node.id} aria-hidden="true">{node.mark}</span>
        <span className="ct-copy">
          <b>{node.title}</b>
          {node.line ? <small>{node.line}</small> : null}
        </span>
        <span className="ct-foot">
          {node.status ? <span className="ct-state">{dot}{node.status.label}</span> : <span />}
          {node.off ? <em className="ct-tag is-off">{node.off}</em> : node.tag ? <em className="ct-tag">{node.tag}</em> : null}
        </span>
      </>
    );
  }
  return (
    <>
      <span className="ct-mark" aria-hidden="true">{node.mark}{dot}</span>
      <span className="ct-copy">
        {/* A role sits right beside the name, as a Dew Tag, not out at the edge of the card. */}
        <b>{node.title}{node.tag && !node.off ? <Tag variant="gray">{node.tag}</Tag> : null}{node.badge ? <Tag variant="blue">{node.badge}</Tag> : null}</b>
        <small>{node.line}</small>
      </span>
      {node.off ? <em className="ct-tag is-off">{node.off}</em> : null}
      {node.action ? <span className="ct-act">{node.action}</span> : null}
      {node.note ? <div className="ct-more ct-action-row">{node.note}</div> : null}
      {node.status ? <span className="ct-sr">{node.status.label}</span> : null}
    </>
  );
}

/** One worker's card on its own, for a page that shows a single worker the way the tree does (Knowledge Curator's Deploy). */
export function CrewCard(props: { node: TreeNode; portrait?: boolean; className?: string }) {
  return <Card node={props.node} portrait={props.portrait ?? false} className={props.className} />;
}

function Card({ node, portrait, className = '' }: { node: TreeNode; portrait: boolean; className?: string }) {
  const cls = `ct-card${portrait ? ' is-portrait' : ''}${node.off || node.dim ? ' is-off' : ''}${node.muted ? ' is-muted' : ''}${node.highlight ? ' is-pick' : ''}${className ? ` ${className}` : ''}`;
  const style = node.tint ? ({ '--ct-tint': node.tint } as CSSProperties) : undefined;
  // The one you were sent here for carries its border trace: three strokes along the card's own outline (a faint tail, a middle, a bright
  // head), so the light moves at one speed all the way round. It only runs while the crew is in its focus moment.
  const body = <>{node.highlight ? (
    <svg className="ct-trace" aria-hidden="true" focusable="false">
      <rect className="is-tail" pathLength={100} />
      <rect className="is-mid" pathLength={100} />
      <rect className="is-head" pathLength={100} />
    </svg>
  ) : null}<NodeBody node={node} portrait={portrait} /></>;
  return node.href && !node.action
    ? <Link to={node.href} className={cls} style={style} data-worker={node.id}>{body}</Link>
    : <div className={cls} style={style} data-worker={node.id}>{body}</div>;
}

const Arrow = () => (
  <svg className="ct-arrow" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2l5 4l-5 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** Supporting workers: a heading, one line on what they do, and their cards with no wire to the tree. */
function Supporting({ nodes, line, portrait, from }: { nodes: TreeNode[]; line: string; portrait: boolean; from: number }) {
  const id = useId();
  return (
    <section className="ct-support" aria-labelledby={id}>
      <p className="ct-support-h"><b id={id}>Supporting</b><span>{line}</span></p>
      <ul className="ct-support-row">
        {nodes.map((node, i) => <li key={node.id} style={{ '--ct-i': from + i } as CSSProperties}><Card node={node} portrait={portrait} /></li>)}
      </ul>
    </section>
  );
}

export function CrewTree({ layout, root, kids, support = [], supportLine = '', label, collapsible = true }: {
  layout: 'classic' | 'levels';
  root: TreeNode;
  kids: TreeNode[];
  /** Workers that support the crew rather than take its work. Shown apart, below. */
  support?: TreeNode[];
  supportLine?: string;
  /** What the tree is, for screen readers. */
  label: string;
  collapsible?: boolean;
}) {
  const [open, setOpen] = useState(true);
  const id = useId();

  if (layout === 'levels') {
    return (
      <div className="ct-levels" role="group" aria-label={label}>
        <div className="ct-level is-root"><Card node={root} portrait /></div>
        <ul className="ct-level is-kids" style={{ '--ct-n': kids.length } as CSSProperties}>
          {kids.map((kid, i) => (
            <li key={kid.id} style={{ '--ct-i': i } as CSSProperties}>
              <Card node={kid} portrait />
            </li>
          ))}
        </ul>
        {support.length ? <Supporting nodes={support} line={supportLine} portrait from={kids.length} /> : null}
      </div>
    );
  }

  return (
    <div className="ct-classic" role="group" aria-label={label}>
      <Card node={root} portrait={false} className="is-root" />
      <div className="ct-spine-top">
        {collapsible ? (
          <button type="button" className="ct-toggle" aria-expanded={open} aria-controls={id} aria-label={open ? `Hide the ${kids.length} below ${root.title}` : `Show the ${kids.length} below ${root.title}`} onClick={() => setOpen(!open)}>
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d={open ? 'M2 5h6' : 'M2 5h6M5 2v6'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        ) : <span className="ct-knot" aria-hidden="true" />}
        {open ? null : <span className="ct-hidden-note">{kids.length} below</span>}
      </div>
      <ul id={id} className="ct-branches" hidden={!open}>
        {kids.map((kid, i) => (
          <li key={kid.id} style={{ '--ct-i': i } as CSSProperties}>
            <span className="ct-elbow" aria-hidden="true"><Arrow /></span>
            <Card node={kid} portrait={false} />
          </li>
        ))}
      </ul>
      {support.length ? <Supporting nodes={support} line={supportLine} portrait={false} from={kids.length} /> : null}
    </div>
  );
}
