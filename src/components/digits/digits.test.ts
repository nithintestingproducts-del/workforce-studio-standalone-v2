import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FALLBACK_ICON, NO_DIGIT, WORKER_ICONS, digitSlug } from '../../lib/workers/digits';
import { CREW_WORKERS } from '../../routes/discover/crew/flow';
import { enterpriseWorkers, workingWorkers } from '../../routes/discover/roster/data';
import { workers as routeWorkers } from '../../routes/onboarding/data';
import { workers as explainerWorkers } from '../../routes/onboarding/tour/explainer/story.config';
import { ACTORS } from '../../routes/onboarding/tour/watch/stories';
import { CREW } from '../../routes/discover/home/studio';
import { DIGIT_SLUGS, DIGIT_SVG } from './digitSvg';
import WorkerAvatar from '../WorkerAvatar';

const idSets: Record<string, string[]> = {
  crewGraph: CREW_WORKERS.map((w) => w.id),
  routes: routeWorkers.map((w) => w.id),
  home: CREW.map((w) => w.id),
  watch: Object.keys(ACTORS),
  explainer: [...explainerWorkers.map((w) => w.id), 'concierge', 'customer'],
  roster: [...workingWorkers, ...enterpriseWorkers].map((w) => w.id),
};

describe('digit id mapping', () => {
  it('resolves every id in every set, or lists it in NO_DIGIT', () => {
    for (const [set, ids] of Object.entries(idSets)) {
      expect(ids.length, set).toBeGreaterThan(0);
      for (const id of ids) {
        const ok = digitSlug(id) !== undefined || NO_DIGIT.includes(id);
        expect(ok, `${set}: ${id}`).toBe(true);
      }
    }
  });

  it('keeps NO_DIGIT exact, and never lists an id that has art', () => {
    expect([...NO_DIGIT].sort()).toEqual(
      ['asset', 'ben', 'cmdb', 'compliance', 'customer', 'idt', 'lena', 'lib', 'many', 'sam'].sort(),
    );
    for (const id of NO_DIGIT) expect(digitSlug(id), id).toBeUndefined();
  });

  it('maps the spellings the spec names', () => {
    expect(digitSlug('cycler')).toBe('asset-lifecycle-orchestrator');
    expect(digitSlug('software')).toBe('software-handler');
    expect(digitSlug('vendor')).toBe('vendor-coordinator');
    expect(digitSlug('toString')).toBeUndefined();
  });

  it('has the 22 characters and every mapped slug resolves to one', () => {
    expect(Object.keys(DIGIT_SVG)).toHaveLength(22);
    expect(DIGIT_SLUGS).toHaveLength(22);
    for (const ids of Object.values(idSets)) {
      for (const id of ids) {
        const slug = digitSlug(id);
        if (slug) expect(DIGIT_SVG[slug], id).toContain('<svg');
      }
    }
  });

  it('renders the Dew icon, and no digit svg, for an id without art', () => {
    const html = renderToString(createElement(WorkerAvatar, { worker: 'cmdb' }));
    expect(html).toContain('is-fallback');
    expect(html).not.toContain('wa-eye');
    // The Dew Icon is lazy, so server output holds only its placeholder: no digit art either way.
    expect(html).not.toContain('viewBox="0 0 24 24"');
    expect(html).toContain('fw-inline-block');
    expect(WORKER_ICONS.cmdb ?? FALLBACK_ICON).toBe(FALLBACK_ICON);
  });
});

describe('digit art is safe to inline', () => {
  it.each(Object.entries(DIGIT_SVG))('%s is clean and normalised', (_slug, svg) => {
    expect(svg).not.toMatch(/<script/i);
    expect(svg).not.toMatch(/\son\w+\s*=/i);
    expect(svg).not.toMatch(/href/i);
    const root = svg.match(/<svg[^>]*>/)?.[0] ?? '';
    expect(root).not.toMatch(/\s(width|height)=/);
    expect(svg.match(/class="wa-eye"/g)).toHaveLength(2);
  });
});
