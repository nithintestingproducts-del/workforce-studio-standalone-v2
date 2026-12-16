import './setup-hero.css';
import { DemoStrip } from './DemoStrip';
import { FactList } from './FactList';
import type { DemoCopy, Fact, HeroCopy, Worker, WorkerKey } from './types';

export const HERO_TITLE_ID = 'ps-hero-title';

export interface SetupHeroProps {
  hero: HeroCopy;
  demo: DemoCopy;
  facts: Fact[];
  /** All workers; the demo looks up demo.worker.worker in it. */
  workers: Record<WorkerKey, Worker>;
}

/** The top of the page: a pill, the page's one h1, a three-step demo and three facts. */
export function SetupHero({ hero, demo, facts, workers }: SetupHeroProps) {
  return (
    <section className="ps-card ps-hero" aria-labelledby={HERO_TITLE_ID}>
      <span className="ps-pill ps-pill--blue">{hero.pill}</span>
      <h1 id={HERO_TITLE_ID} className="ps-hero__title">
        {hero.title}
      </h1>
      <p className="ps-hero__lead">{hero.lead}</p>
      <DemoStrip demo={demo} worker={workers[demo.worker.worker]} />
      <FactList facts={facts} />
    </section>
  );
}
