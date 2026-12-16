import type { ReactNode } from 'react';
import { PERIOD_META, isWorse, type EcoPeriod, type WorkerPageData } from './ecoData';
import { BlockView, CapacityInfo, Sentence } from './EcoParts';
import './value.css';
import './eco.css';

/*
  The two pieces of one worker's Value page, shared so the Value page and the live worker pages cannot drift.
  Both need an `.eco-page` ancestor (its tokens and the `eco` container the layout reads).
*/

/** The hero band: capacity created, the change, the one-sentence summary and the worker's own mini metrics. `aside` sits at the end of the label row. */
export function EcoHeroBand({ f, period, aside }: { f: WorkerPageData; period: EcoPeriod; aside?: ReactNode }) {
  const hero = f.headline.find((b) => b.kind === 'kpi' && b.hero);
  const heroKpi = hero && hero.kind === 'kpi' ? hero : null;
  const compare = PERIOD_META[period].compare;
  return (
    <section className="eco-hband" aria-label={`${f.name} at a glance`}>
      <div className="eco-hband-main">
        <div className="eco-hband-k"><span>Capacity created {'·'} {PERIOD_META[period].label.toLowerCase()}</span><CapacityInfo />{aside}</div>
        <p className="eco-hband-v num">{heroKpi ? heroKpi.value : '–'}<span>hrs</span></p>
        {heroKpi?.delta ? <span className={`eco-kpi-delta${isWorse(heroKpi.delta) ? ' is-down' : ''}`}>{heroKpi.delta} {compare}</span> : null}
        {f.sentence ? <p className="eco-hband-s"><Sentence text={f.sentence} /></p> : null}
      </div>
      <ul className="eco-hband-minis">
        {f.minis?.map((m) => (
          <li key={m.label}>
            <span>{m.label}</span><b className="num">{m.value}</b>
            {m.note ? <small className={m.note.startsWith('▲') ? 'is-up' : isWorse(m.note) ? 'is-down' : undefined}>{m.note}</small> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Every block of the worker's Value page below the hero band: the headline blocks, then each section. */
export function EcoWorkerBody({ f }: { f: WorkerPageData }) {
  const rest = f.headline.filter((b) => b.kind !== 'kpi');
  return (
    <>
      {rest.length ? <div className="eco-wgrid">{rest.map((b, i) => <BlockView key={i} b={b} />)}</div> : null}
      {f.sections.map((s) => (
        <section key={s.title} className="eco-wsec" aria-label={s.title}>
          <h3>{s.title}</h3>
          <div className="eco-wgrid">{s.blocks.map((b, i) => <BlockView key={i} b={b} />)}</div>
        </section>
      ))}
    </>
  );
}
