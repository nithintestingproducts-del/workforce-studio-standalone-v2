import { useState } from 'react';
import { Search, TextButton } from '@freshworks/dew-components';
import { ViewSwitch } from '../../../../components/ui/ViewSwitch';
import { EmptyState } from '../../../../components/ui/StateViews';
import { useDiscoverMaybe } from '../../DiscoverShell';
import { PRESET_MODE } from '../../home/overview/mock';
import { LevelUpCard } from './overview9/Overview9';
import { InsightTiles } from '../../../../prototype/routes/discover/pages/InsightTiles';
import { aaSteps } from './overview9/data9';
import { insightOf } from '../../../../prototype/routes/discover/improve/workflows/data';
import '../page/kc/kc-recs.css';

/**
 * Automation Architect's Recommendations once it is live, laid out like Knowledge Curator's: three curated insights first, then every
 * other insight below. The three are the same cards the Overview shows, and every card opens its full page with Review fix.
 */
export function AaRecommendations() {
  const steps = aaSteps();
  const curated = steps.slice(0, 3);
  const rest = steps.slice(3);
  const [view, setView] = useState<'cards' | 'rows'>('cards');
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const shown = needle ? rest.filter((step) => { const i = insightOf(step.id); return `${i?.problem ?? ''} ${i?.title ?? ''} ${i?.short ?? ''}`.toLowerCase().includes(needle); }) : rest;
  return (
    <div className="o9">
      <LevelUpCard tiles title="Curated insights" lede="Three to act on first, most time saved first." steps={curated} total={steps.length} allLink="/discover/agents/architect/improve" />
      {rest.length ? (
        <section className="kr-avail" aria-labelledby="aa-rest-h">
          <header className="kr-head">
            <div>
              <h3 id="aa-rest-h" className="kr-h">Available insights <span className="kr-n num">{rest.length}</span></h3>
              <p className="kr-lead">The rest, in the same order.</p>
            </div>
            <div className="kr-tools">
              <Search className="kr-search" aria-label="Search insights" placeholder="Search insights" value={query} onValueChange={setQuery} />
              <ViewSwitch value={view} onChange={setView} />
            </div>
          </header>
          {shown.length ? (
            <InsightTiles view={view} ids={shown.map((step) => step.id)} reviewTo={(id) => steps.find((step) => step.id === id)?.to ?? '/discover/agents/architect/improve'} />
          ) : (
            <p className="kr-empty">{`No insights match “${query.trim()}”.`}</p>
          )}
        </section>
      ) : null}
    </div>
  );
}

/** What Automation Architect's Recommendations say before go-live: nothing has been found yet, and the one button that changes that. */
export function AaRecommendationsEmpty() {
  const shell = useDiscoverMaybe();
  const goLive = () => {
    if (!shell) return;
    shell.home.setMode(PRESET_MODE.live);
    shell.dispatchOverview({ type: 'applyPreset', preset: 'live' });
  };
  return (
    <EmptyState
      title="Switch to live to see the recommendations"
      body="Automation Architect reads your tickets once it is live, and its recommendations appear here. Until then there is nothing to show."
      action={<TextButton variant="primary" type="button" onClick={goLive}>Switch to live</TextButton>}
    />
  );
}
