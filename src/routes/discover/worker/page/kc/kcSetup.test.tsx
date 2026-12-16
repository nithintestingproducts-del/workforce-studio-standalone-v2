import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorkerPageProvider } from '../context';
import { stepDone } from '../derive';
import { buildKcLive } from '../kcView';
import { KC_ESTIMATE_LABEL, KC_EXAMPLE_LABEL, KC_LIVE } from '../mocks/knowledgeCuratorLive';
import { curatorProfile } from '../mocks/curator';
import { reduceWorker } from '../reducer';
import { createSnapshot, type WorkerSnapshot } from '../state';
import { KcSetupChecklist } from './KcSetupChecklist';
import { KcSetupPeek } from './KcSetupPeek';
import { buildSetupSteps } from './KcSetupSteps';
import { leavesOf, SCOPE_SOURCES } from './scopeTree';

const kc = buildKcLive(KC_LIVE, '30', { example: KC_EXAMPLE_LABEL, estimate: KC_ESTIMATE_LABEL });
const FORBIDDEN = [/conversation/i, /channel/i, /\bteams\b/i, /slack/i, /portal/i, /520/, /1,240/, /employee rating/i, /\bsolved\b/i, /\banswers?\b/i];

function page(state: WorkerSnapshot) {
  const value = { profile: curatorProfile, state, dispatch: () => undefined, goto: () => undefined, show: () => undefined, withUndo: () => undefined };
  return renderToStaticMarkup(<WorkerPageProvider value={value}><KcSetupChecklist /></WorkerPageProvider>);
}

function allDone(state: WorkerSnapshot): WorkerSnapshot {
  return { ...state, done: { ...state.done, ...Object.fromEntries(curatorProfile.steps.map((step) => [step.id, true])) } };
}

describe('Knowledge Curator Setup', () => {
  const start = createSnapshot(curatorProfile, 'setup', false);

  it('shows the three steps with Knowledge Curator wording and a 0 of 3 ring', () => {
    const html = page(start);
    expect(html).toContain('Get Knowledge Curator ready');
    expect(html).toContain('Three short steps. Nothing is published without you.');
    expect(html).toContain('aria-label="0 of 3 steps ready"');
    for (const step of curatorProfile.steps) expect(html).toContain(step.title);
    expect(html).toContain('Nothing in scope yet');
    expect(html).not.toContain('categories in scope');
    expect(html).toContain(KC_LIVE.scope.evidencePolicy);
    expect(html).toContain('Every draft waits for you');
    expect(html).toContain('Example data');
    for (const job of KC_LIVE.jobs) expect(html).toContain(job.name);
    expect(html).toContain('Suggest only');
  });

  it('has no Concierge content', () => {
    for (const state of [start, allDone(start)]) {
      const html = page(state);
      for (const word of FORBIDDEN) expect(html).not.toMatch(word);
    }
  });

  it('marks the callout only when all three are done', () => {
    expect(page(start)).not.toContain('Ready to go live');
    const html = page(reduceWorker(allDone(start), { type: 'kn', id: 'it' }));
    expect(html).toContain('Ready to go live');
    expect(html).toContain('aria-label="3 of 3 steps ready"');
  });

  it('shows scope as not done, with a warning, when nothing is in scope', () => {
    const state = allDone(start);
    expect(stepDone(curatorProfile, state, curatorProfile.steps[0]!)).toBe(false);
    const views = buildSetupSteps(curatorProfile, state, kc);
    expect(views[0]).toMatchObject({ done: false, warn: true, summary: 'Nothing in scope yet' });
    const html = page(state);
    expect(html).toContain('Nothing in scope yet');
    expect(html).toContain('aria-label="2 of 3 steps ready"');
    expect(html).not.toContain('Ready to go live');
  });

  it('turning a collection on marks the scope step done and counts it', () => {
    const itLeaves = leavesOf(SCOPE_SOURCES[0]!.children![0]!).map((item) => item.id);
    const state = reduceWorker(start, { type: 'kc-scope', ids: itLeaves, on: true, label: 'IT help' });
    expect(stepDone(curatorProfile, state, curatorProfile.steps[0]!)).toBe(true);
    const views = buildSetupSteps(curatorProfile, state, kc);
    expect(views[0]).toMatchObject({ done: true, warn: false, summary: '186 items selected' });
    expect(page(state)).toContain('aria-label="1 of 3 steps ready"');
  });

  it('builds the peek from the data, not literals', () => {
    const html = renderToStaticMarkup(<KcSetupPeek kc={kc} open onToggle={() => undefined} />);
    for (const stat of kc.pipeline.stats) expect(html).toContain(`<b>${stat.value}</b><span>${stat.label}</span>`);
    expect(html).not.toContain('AI readiness');
    expect(html).toContain('Example data');
    expect(html).toContain('You review drafts and findings here. Nothing is published on its own.');
    for (const word of FORBIDDEN) expect(html).not.toMatch(word);
    const changed = buildKcLive({ ...KC_LIVE, pipeline: { ...KC_LIVE.pipeline, found: 77 } }, '30', { example: 'X', estimate: 'y' });
    expect(renderToStaticMarkup(<KcSetupPeek kc={changed} open onToggle={() => undefined} />)).toContain('<b>77</b><span>Found</span>');
  });
});
