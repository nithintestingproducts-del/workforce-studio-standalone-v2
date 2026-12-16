import { Icon } from '@freshworks/dew-components'
import type { CSSProperties, ReactNode } from 'react';
import type { Block, WorkerDetail } from '../../../../lib/economics/workers';
import { PERIODS, type PeriodKey } from '../../../../lib/roi/periods';
import { WorkerCapacityTile } from '../home/CapacityTile';
import { WorkerMttrTile } from '../home/MttrTile';
import { DetailBlock } from './Blocks';
import { WorkerRecommendations } from './WorkerRecommendations';
import './grouped.css';

type Kpi = Extract<Block, { kind: 'kpi' }>;

/** "**bold**" markers in a worker sentence become <b>, so data text never needs raw HTML. */
function Sentence({ text }: { text: string }) {
  return <>{text.split('**').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}</>;
}

/** A change reads green when it moves the way this figure wants to (up by default, down for times and breaches). */
const isGood = (k: Kpi) => !k.delta || (k.delta.startsWith('▼') ? k.goodWhen === 'down' : k.goodWhen !== 'down');

function Section({ title, children, grow = 1 }: { title: string; children: ReactNode; grow?: number }) {
  return (
    <section className="wcv-sec" aria-label={title} style={{ '--grow': grow } as CSSProperties}>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/**
 * Every digit worker's Overview, grouped by the question each block answers: one hero band holds the sentence and the numbers it
 * is made of; below it, capacity and speed sit side by side with where the hours came from; Recommendations close the page.
 * It shows the same figures as the Value page and adds none.
 */
export function GroupedOverview({ d, period }: { d: WorkerDetail; period: PeriodKey }) {
  const compare = PERIODS[period].compare;
  const kpis = d.headline.filter((b): b is Kpi => b.kind === 'kpi');
  const hero = kpis.find((k) => k.hero);
  const strip = hero ? [hero, ...kpis.filter((k) => k !== hero)] : kpis;
  const tree = d.headline.find((b) => b.kind === 'tree');
  const wide = d.headline.filter((b) => b.kind !== 'kpi' && b !== tree);

  // Capacity and Speed share a row. With no capacity card, the topic map takes the second place beside Speed.
  const beside = !d.capacity && d.mttr ? tree : undefined;
  const below = tree && tree !== beside ? tree : undefined;
  const cells: { title: string; grow: number; node: ReactNode }[] = [];
  if (d.capacity) cells.push({ title: 'Capacity', grow: 2, node: <WorkerCapacityTile c={d.capacity} compare={compare} /> });
  if (d.mttr) cells.push({ title: 'Speed', grow: d.capacity ? 1 : 1, node: <WorkerMttrTile m={d.mttr} compare={compare} /> });
  if (beside) cells.push({ title: 'Where the hours came from', grow: 2, node: <div className="eco-wgrid"><DetailBlock b={beside} /></div> });

  return (
    <div className="wcv">
      <section className="wcv-hero" aria-label="Summary">
        <div className="wcv-hero-top">
          <span className="wcv-hero-mark" aria-hidden="true">
            <Icon name="Article" size="md" color="currentColor" />
          </span>
          {d.sentence ? <p className="wcv-hero-text" aria-live="polite"><Sentence text={d.sentence} /></p> : null}
        </div>
        {strip.length ? (
          <ul className="wcv-strip" style={{ '--n': strip.length } as CSSProperties}>
            {strip.map((k) => (
              <li key={k.label}>
                <span className="wcv-k">{k.label}</span>
                <b>{k.value}{k.unit ? <small>{k.unit}</small> : null}</b>
                {k.delta ? <span className={`wcv-d${isGood(k) ? '' : ' is-bad'}`}>{k.delta}</span> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {cells.length ? (
        <div className="wcv-row" style={{ gridTemplateColumns: cells.map((c) => `minmax(0, ${c.grow}fr)`).join(' ') }}>
          {cells.map((c) => <Section key={c.title} title={c.title} grow={c.grow}>{c.node}</Section>)}
        </div>
      ) : null}

      {below ? <Section title="Where the hours came from"><div className="eco-wgrid"><DetailBlock b={below} /></div></Section> : null}
      {wide.length ? <div className="eco-wgrid">{wide.map((b, i) => <DetailBlock key={i} b={b} />)}</div> : null}
      {d.sections.map((s) => (
        <Section key={s.title} title={s.title}><div className="eco-wgrid">{s.blocks.map((b, j) => <DetailBlock key={j} b={b} />)}</div></Section>
      ))}

      <WorkerRecommendations workerId={d.id} variant="list" />
    </div>
  );
}
