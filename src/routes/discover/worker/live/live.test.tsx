import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const scenarioNow = vi.hoisted(() => ({ value: 'live' as 'live' | 'issue' }));
vi.mock('../../demo/scenario', async (orig) => ({ ...(await orig<typeof import('../../demo/scenario')>()), useScenario: () => scenarioNow.value }));

import { workerNav, type WorkerId } from '../../../../lib/studio';
import { CONCEPT_TEXT } from './ConceptBanner';
import { KcInsightsSetup } from '../page/kc/KcInsightsSetup';
import { WorkerLiveOverview } from './WorkerLiveOverview';
import { WorkerLivePerformance } from './WorkerLivePerformance';
import { perfSummary, valueSummary } from './data';
import { overview9 } from './overview9/data9';
import { setImproveVersion } from '../../../../prototype/routes/discover/improve/workflows/version';

const WORKERS: WorkerId[] = ['wc', 'tr', 'sh', 'hh', 'kc', 'mc', 'aa'];

const html = (el: JSX.Element, url = '/discover/agents/x/overview?period=7') =>
  renderToStaticMarkup(<MemoryRouter initialEntries={[url]}>{el}</MemoryRouter>);
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const clean = (t: string) => {
  for (const bad of ['NaN', 'undefined', 'Infinity', '[object', '—']) expect(t).not.toContain(bad);
};

// These checks are the full experience, Improve V2. V1 has its own test below.
beforeEach(() => { setImproveVersion('v2'); });
afterEach(() => { scenarioNow.value = 'live'; setImproveVersion('v1'); });

describe('Live worker Overview', () => {
  it.each(WORKERS)('%s shows the four cards: the top card, Recommendations, Topics where it has them, and Help', (w) => {
    for (const period of ['7', '30', '90']) {
      const h = html(<WorkerLiveOverview worker={w} />, `/discover/agents/x/overview?period=${period}`);
      const t = text(h);
      clean(t);
      for (const title of ['Last updated at', 'Data is 30 minutes delayed', 'Capacity created', 'Recommendations', 'Help and resources']) expect(t).toContain(title);
      // Nothing else: the old cards are gone from a digit's Overview.
      for (const gone of ['Who did the work', 'Where it went', 'Where the hours came from', 'Handed to a person', 'Insight usage']) expect(t).not.toContain(gone);
      // Only these widgets: none of the old blocks.
      for (const gone of ['How it performed', 'Needs your attention', 'Where its work comes from', 'Time given back', 'Nothing measured yet']) expect(t).not.toContain(gone);
      expect(t).not.toContain('What the work was about');
      expect(t.includes('Average resolution time (MTTR)')).toBe(['tr', 'sh', 'hh'].includes(w));
      expect(t).not.toContain('Speed');
      expect(t).not.toContain('Live ·');
    }
  });

  it.each(WORKERS)('%s: a fix opens inside the worker, with Back to the Overview; the other steps keep their own page', (w) => {
    const steps = overview9({ worker: w, period: '7', scn: 'live', statusOf: () => 'new' }).level.steps.slice(0, 3);
    for (const s of steps) {
      // Every Improve fix carries its id, so the Overview opens it in place; setup steps (a channel, a tool) have none.
      // Automation Architect's recommendations open their own full page (Review fix), so they carry no in-place id.
      // Automation Architect's Review fix stays inside the worker: its own Recommendations page, with ?insight.
      if (w === 'aa') { expect(s.to.startsWith('/discover/agents/architect/improve?insight=')).toBe(true); continue; }
      expect(Boolean(s.insight)).toBe(s.to.startsWith('/discover/improve/'));
      if (s.insight) {
        const t = text(html(<WorkerLiveOverview worker={w} />, `/discover/agents/x/overview?period=7&insight=${s.insight}`));
        expect(t).toContain('Back');
        expect(t).not.toContain('All insights');
        expect(t).not.toContain('Help and resources');
      }
    }
  });

  it('follows the meeting: the widgets each digit shows, nothing redundant, the data delay stated', () => {
    const txt = (w: WorkerId) => text(html(<WorkerLiveOverview worker={w} />));
    const wc = txt('wc');
    for (const s of ['Conversations by flow', 'Conversations by channel', 'See details']) expect(wc).toContain(s);
    for (const gone of ['Routed to human', 'Slack', 'Teams', 'Portal', 'Deflected', 'Average resolution time', 'SLA breached', 'hrs now,', 'hrs before', 'Since ', 'running']) expect(wc).not.toContain(gone);
    for (const w of ['tr', 'sh', 'hh'] as const) {
      const t = txt(w);
      for (const s of [w === 'tr' ? 'Incidents' : 'Service requests', 'See details', 'Average resolution time (MTTR)', 'First response time (MTTA)', 'SLA breached']) expect(t).toContain(s);
      expect(t).not.toContain('Jobs usage');
    }
    const kc = txt('kc');
    for (const s of ['Articles drafted', 'Articles published', 'Articles used in tickets', 'Article statistics', 'Views', 'Helpful']) expect(kc).toContain(s);
  });

  it('the hero agrees with Value', () => {
    const v = valueSummary('tr', '7', 'live')!;
    expect(text(html(<WorkerLiveOverview worker="tr" />))).toContain(String(Math.round(v.capacity.hours)));
  });

  it('Recommendations come from the worker’s own fixes in Improve, opening the fix', () => {
    const tr = text(html(<WorkerLiveOverview worker="tr" />));
    expect(tr).toContain('Review fix');
    expect(tr).toContain('FTE possible');
    // Never more than three ideas on the page; the rest are a link away.
    for (const w of WORKERS) {
      const d = overview9({ worker: w, period: '7', scn: 'live', statusOf: () => 'new' });
      for (const s of d.level.steps) expect(s.to.startsWith('/discover/')).toBe(true);
      const h = html(<WorkerLiveOverview worker={w} />);
      expect((h.match(/<li><span class="o9-mark/g) ?? []).length).toBeLessThanOrEqual(3);
    }
  });

  it('Freshworker shows the same cards with example numbers', () => {
    const t = text(html(<WorkerLiveOverview worker="mc" />));
    clean(t);
    expect(t).toContain('Capacity created');
    expect(t).toContain('Acceptance rate');
    expect(valueSummary('mc', '7', 'live')).toBeNull();
  });

  it('the overview’s stylesheet uses Dew tokens, not hex colours', () => {
    const css = readFileSync(new URL('./overview9/overview9.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  // Knowledge Curator's Overview is built from its own example data, which has no Issue variant, so it is not compared here.
  it.each(WORKERS.filter((w) => w !== 'kc'))('Issue differs from Live for %s', (w) => {
    const live = text(html(<WorkerLiveOverview worker={w} />));
    scenarioNow.value = 'issue';
    const issue = text(html(<WorkerLiveOverview worker={w} />));
    clean(issue);
    expect(issue).not.toBe(live);
  });

  it('Issue: the Resolver slips (lower score, slower MTTR)', () => {
    const a = perfSummary('tr', '7', 'live')!;
    const b = perfSummary('tr', '7', 'issue')!;
    expect(b.score).toBeLessThan(a.score);
    expect(b.mttr!.worker).toBe('3.9 hrs');
  });
});

describe('Live Performance and the Curator Recommendations', () => {
  it.each(['wc', 'tr', 'sh', 'hh', 'mc'] as WorkerId[])('%s Performance has no metrics for now', (w) => {
    const t = text(html(<WorkerLivePerformance worker={w} />));
    clean(t);
    expect(t).toContain('Performance is being rebuilt');
    for (const gone of ['Capacity created', 'Quality and jobs', 'The five questions', 'Worker score', 'MTTR trend']) expect(t).not.toContain(gone);
  });

  it('before go-live the Curator Recommendations page only says when they start', () => {
    const t = text(html(<KcInsightsSetup />));
    expect(t).toContain('Recommendations are on their way');
    expect(t).toContain('Knowledge Curator starts reading conversations once it is live.');
    expect(t).not.toContain('Example data');
  });

  it('Curator has Recommendations in its navigation and no Performance', () => {
    const pages = workerNav('kc', true).flatMap((s) => s.pages);
    expect(pages).toContain('improve');
    expect(pages).not.toContain('performance');
  });
});

describe('the concept banner', () => {
  it('is gone from every live Overview and Performance page: everything here is live', () => {
    for (const w of ['wc', 'tr', 'sh', 'hh', 'kc', 'mc'] as const) {
      expect(html(<WorkerLiveOverview worker={w} />)).not.toContain('wl-concept');
      expect(text(html(<WorkerLiveOverview worker={w} />))).not.toContain(CONCEPT_TEXT);
    }
    for (const w of ['wc', 'tr', 'sh', 'hh', 'mc'] as const) expect(html(<WorkerLivePerformance worker={w} />)).not.toContain('wl-concept');
  });
});

describe('Insights Finder, live', () => {
  it('shows no numbers: its logo, where the insights are, and a way there', () => {
    const t = text(html(<WorkerLiveOverview worker="if" />));
    clean(t);
    for (const phrase of ['Live', 'Your insights are in Reports and Insights', 'To view all insights, go to AI Insights.', 'Open AI Insights']) expect(t).toContain(phrase);
    for (const gone of ['Capacity created', 'Recommendations', 'Help and resources', '7 days', 'hrs']) expect(t).not.toContain(gone);
  });
});

describe('Knowledge Curator live Overview', () => {
  it('is the same overview as every other worker, with the Curator\'s own figures', () => {
    const t = text(html(<WorkerLiveOverview worker="kc" />, '/discover/agents/curator/overview?period=7'));
    clean(t);
    for (const phrase of ['Last updated at', 'Data is 30 minutes delayed', 'Articles drafted', 'Articles published', 'Articles used in tickets', 'Article statistics', 'Views', 'Helpful', 'Recommendations']) expect(t).toContain(phrase);
    // The old Curator-only page (its activity list, next run and "Drafts only") is gone from here.
    for (const gone of ['Tickets analysed', 'Next run', 'Drafts only', 'Recommendations accepted']) expect(t).not.toContain(gone);
  });
});

describe('See details', () => {
  it('is one blue link (Dew\'s link button) everywhere, and its pop-up is centred', () => {
    const o9 = readFileSync(new URL('./overview9/Overview9.tsx', import.meta.url), 'utf8');
    expect(o9).toContain('<TextButton variant="link" size="mini" type="button" className={k.plain || bottom ? \'o9-see-link\' : \'o9-see\'}');
    expect(o9).toContain('<Modal.Content size="md" placement="center" containerClassNames="proto vh-cap-dialog">');
    const cap = readFileSync(new URL('../../../../prototype/routes/discover/economics/home/CapacityTile.tsx', import.meta.url), 'utf8');
    expect(cap).toContain('<TextButton variant="link" size="mini" type="button" className="vh-see"');
    expect(cap).toContain('<Modal.Content size="md" placement="center" containerClassNames="proto vh-cap-dialog">');
    // No second look for it (the old white box).
    expect(readFileSync(new URL('./overview9/overview9.css', import.meta.url), 'utf8')).not.toContain('o9-see-box');
  });
});

describe('the drill modal that opens from any number', () => {
  it('is centred on the screen (Dew placement center, not its 64px top margin) and fits short windows', () => {
    const modal = readFileSync(new URL('../../../../prototype/routes/discover/economics/drill/DrillModal.tsx', import.meta.url), 'utf8');
    expect(modal).toContain('<Modal.Content size="lg" placement="center" containerClassNames="eco-drill">');
    // The rules that take effect live in eco.css (the prototype's copy is scoped and never reaches this portalled modal).
    const css = readFileSync(new URL('../../value/eco.css', import.meta.url), 'utf8');
    expect(css).toContain('max-height:calc(100dvh - 64px)!important');
    expect(css).toContain('.eco-drill-table{max-height:min(52vh,calc(100dvh - 330px));');
  });
});

describe('the Custom period panel', () => {
  it('is Dew all the way down: Dew buttons for the four quick ranges, Dew\'s DateRangePicker for the dates, no native date inputs', () => {
    const src = readFileSync(new URL('../../value/EcoHeader.tsx', import.meta.url), 'utf8');
    const panel = src.slice(src.indexOf('export function PeriodControl'), src.indexOf('/* ---- Page header with filters'));
    expect(src).toContain("import { DateRangePicker, Modal, Select, TextButton } from '@freshworks/dew-components';");
    expect(panel).toContain('<DateRangePicker');
    expect(panel).not.toContain('type="date"');
    // The four quick ranges stay, as Dew buttons.
    for (const label of ['Last 14 days', 'Last 60 days', 'Last 6 months', 'Year to date']) expect(src).toContain(label);
    expect(panel).toContain('<TextButton key={q.label} variant="secondary" size="mini"');
    // The same limits as before: nothing after the last day of data, and the same range rules.
    expect(panel).toContain('maxDate={parseDay(DATA_END)}');
    expect(panel).toContain('const problem = rangeProblem(from, to);');
  });

  it('keeps the date field and its calendar inside the card: the field takes the card\'s content width, and the calendar is part of the card\'s layout', () => {
    const src = readFileSync(new URL('../../value/EcoHeader.tsx', import.meta.url), 'utf8');
    expect(src).toContain('className="eco-period-field"');
    const css = readFileSync(new URL('../../value/eco.css', import.meta.url), 'utf8');
    // Dew\'s picker is 340px wide at least; the card\'s content is narrower.
    expect(css).toContain('.eco-period-panel .eco-period-field { min-width: 0; width: 100%; max-width: 100%; }');
    // The calendar is placed in the flow (right under the field) instead of floating below the card.
    expect(css).toContain('.eco-period-panel > div:not([class]) > [style*="position: absolute"] { position: static !important; transform: none !important;');
    expect(css).toContain('.eco-period-panel > div:not([class]) { order: 2; width: 100%; }');
  });
});

