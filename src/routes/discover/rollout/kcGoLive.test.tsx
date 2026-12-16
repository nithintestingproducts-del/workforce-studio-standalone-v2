import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { dispatchStudio, getStudioState, workerLive } from '../../../lib/studio';
import { WorkerSetupOverview } from './WorkerSetupOverview';
import { KcDeploy } from './deploy/KcDeploy';
import { workerNav } from '../../../lib/studio';

const render = (node: ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
beforeEach(() => dispatchStudio({ type: 'reset' }));

describe('Knowledge Curator goes live on its own', () => {
  it('once it is ready, its Overview leads to its own Deploy page, not the crew’s', () => {
    dispatchStudio({ type: 'autofill', worker: 'kc' });
    dispatchStudio({ type: 'markReady', worker: 'kc' });
    const html = render(<WorkerSetupOverview worker="kc" />);
    expect(text(html)).toContain('It goes live on its own, not with the crew.');
    // The button is the primary action and leads to its own page (the route is checked in the navigation test below).
    expect(text(html)).toContain('Review and deploy');
    expect(text(html)).not.toContain('Go to Deploy');
  });

  it('has a Deploy section of its own in its navigation', () => {
    expect(workerNav('kc', false).find((section) => section.id === 'deploy')?.pages).toEqual(['go-live']);
    for (const id of ['tr', 'sh', 'hh', 'mc'] as const) expect(workerNav(id, false).some((section) => section.pages.includes('go-live'))).toBe(false);
  });

  it('its Deploy page is the same shape as Concierge’s: two steps, Summary then Go live, and the bar with Deploy', () => {
    const html = render(<KcDeploy />);
    const out = text(html);
    expect(html).toContain('class="lc dp"');
    expect(html).toContain('aria-label="Deploy in two steps"');
    expect(html.match(/class="dp-n/g)).toHaveLength(2);
    expect(out.indexOf('Summary')).toBeLessThan(out.indexOf('Go live'));
    for (const phrase of ['Reads', 'Learns from', 'Does', 'Waits for', 'Execution mode', 'Not deployed', 'Finish setup']) expect(out).toContain(phrase);
    // Nothing else: none of the long sections the first version had.
    for (const gone of ['What it reads', 'What waits for a person', 'Review jobs']) expect(out).not.toContain(gone);
    dispatchStudio({ type: 'autofill', worker: 'kc' });
    dispatchStudio({ type: 'markReady', worker: 'kc' });
    const ready = render(<KcDeploy />);
    // The switch is back, and the one button follows it: Deploy while it is off the air and on, Update deployment once live,
    // and Undeploy when it is live and switched off. Switched off while live is never Update deployment.
    expect(ready).toContain('aria-label="Knowledge Curator goes live"');
    expect(ready).toMatch(/>Deploy</);
    dispatchStudio({ type: 'goLive', worker: 'kc', on: true });
    const live = text(render(<KcDeploy />));
    expect(live).toContain('Update deployment');
    expect(live).not.toContain('Deploy changes');
    expect(live).toContain('Live now');
    dispatchStudio({ type: 'defer', worker: 'kc', on: true });
    const off = text(render(<KcDeploy />));
    expect(off).toContain('Undeploy');
    expect(off).not.toContain('Update deployment');
    expect(off).toContain('Goes off');
  });

  it('cannot go live before it is ready, and goes live by itself when it is', () => {
    dispatchStudio({ type: 'goLive', worker: 'kc', on: true });
    expect(workerLive(getStudioState(), 'kc')).toBe(false);
    dispatchStudio({ type: 'autofill', worker: 'kc' });
    dispatchStudio({ type: 'markReady', worker: 'kc' });
    dispatchStudio({ type: 'goLive', worker: 'kc', on: true });
    expect(workerLive(getStudioState(), 'kc')).toBe(true);
    expect(getStudioState().deployed).toBe(false);
  });
});

describe('white surfaces', () => {
  it('an open channel card is white, and the Crew cards carry only a soft tint of the worker colour inside a bordered card', () => {
    expect(readFileSync(new URL('./launch/launch.css', import.meta.url), 'utf8')).toContain('.lc-chcard.is-edit { border-color: var(--lc-line); background: var(--color-fill-surface); box-shadow: none; }');
    expect(readFileSync(new URL('../crew/crew.css', import.meta.url), 'utf8')).toMatch(/\.ct-art \{[^}]*color-mix\(in srgb, var\(--ct-tint, var\(--color-fill-surface\)\) 9%, var\(--color-fill-surface\)\)/);
  });
});
