import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { workerIdByName } from './WorkerLabel';
import WorkerAvatar, { hasDigit, isBuiltWorker, workerAvatarName, workerRouteId } from './WorkerAvatar';

describe('WorkerAvatar id mapping', () => {
  it('maps every id spelling to the route id and the printed name', () => {
    expect(workerRouteId('conc')).toBe('concierge');
    expect(workerRouteId('tr')).toBe('resolver');
    expect(workerRouteId('kc')).toBe('curator');
    expect(workerRouteId('curator')).toBe('curator');
    expect(workerAvatarName('conc')).toBe('Employee Concierge');
    expect(workerAvatarName('resolver')).toBe('Ticket Resolver');
    expect(workerAvatarName('kc')).toBe('Knowledge Curator');
  });

  it('only treats the three built workers as built', () => {
    expect(isBuiltWorker('tr')).toBe(true);
    expect(isBuiltWorker('sh')).toBe(false);
  });

  it('answers the art question apart from the built-page question', () => {
    expect(hasDigit('sh')).toBe(true);
    expect(hasDigit('software')).toBe(true);
    expect(hasDigit('vendor')).toBe(true);
    expect(hasDigit('cmdb')).toBe(false);
    expect(isBuiltWorker('software')).toBe(false);
    expect(workerRouteId('sh')).toBeUndefined();
    expect(workerAvatarName('sh')).toBeUndefined();
  });

  it('renders the inline character (for ids with no icon art yet) with named and numeric sizes', () => {
    const named = renderToString(<WorkerAvatar worker="ir" size="xl" />);
    expect(named).toContain('is-xl');
    expect(named).toContain('wa-eye');
    expect(named).not.toContain('--wa-size');
    const px = renderToString(<WorkerAvatar worker="ir" size={52} />);
    expect(px).toContain('--wa-size:52px');
    expect(px).not.toContain('is-52');
  });

  it('renders the gradient icon art for ids that have it, in place of the Digit character', () => {
    const out = renderToString(<WorkerAvatar worker="tr" size="xl" />);
    expect(out).toContain('is-icon');
    expect(out).toContain('<img');
    expect(out).not.toContain('wa-eye');
    // Every id spelling of a worker with icon art renders the same image.
    const srcOf = (markup: string) => markup.match(/src="([^"]+)"/)?.[1];
    expect(srcOf(renderToString(<WorkerAvatar worker="tr" />))).toBe(srcOf(renderToString(<WorkerAvatar worker="resolver" />)));
    // Software Handler now has icon art too.
    expect(renderToString(<WorkerAvatar worker="sh" size="xl" />)).toContain('is-icon');
    // Workers that only have a Digit character still render it unchanged.
    expect(renderToString(<WorkerAvatar worker="ir" size="xl" />)).not.toContain('is-icon');
  });

  it('Freshworker wears its own icon from the design, by worker id or by route slug, and not the Agent Enabler character', () => {
    const srcOf = (markup: string) => markup.match(/src="([^"]+)"/)?.[1];
    const mc = renderToString(<WorkerAvatar worker="mc" size="xl" />);
    expect(mc).toContain('is-icon');
    expect(mc).not.toContain('wa-eye');
    // The updated icon set is SVG (inlined as a data URI in the test build, a file in the app).
    expect(srcOf(mc)).toMatch(/my-concierge|svg/);
    expect(srcOf(renderToString(<WorkerAvatar worker="my-concierge" />))).toBe(srcOf(mc));
    // It is its own art: Agent Enabler, the Digit it borrows a name from, keeps its character.
    expect(srcOf(mc)).not.toBe(srcOf(renderToString(<WorkerAvatar worker="sh" />)));
    expect(renderToString(<WorkerAvatar worker="ae" size="xl" />)).not.toContain('is-icon');
  });

  it('applies the motion mode and a stable stagger delay', () => {
    expect(renderToString(<WorkerAvatar worker="tr" />)).toContain('is-bob');
    expect(renderToString(<WorkerAvatar worker="tr" motion="hover" />)).toContain('is-hover');
    expect(renderToString(<WorkerAvatar worker="tr" motion="none" />)).toContain('is-none');
    expect(renderToString(<WorkerAvatar worker="tr" />)).toContain('--wa-delay:-1s');
    expect(renderToString(<WorkerAvatar worker="conc" />)).toContain('--wa-delay:-2s');
  });

  it('sets no title attribute', () => {
    expect(renderToString(<WorkerAvatar worker="tr" label="Ticket Resolver" />)).not.toContain('title=');
  });

  it('is decorative by default and named when given a label', () => {
    expect(renderToString(<WorkerAvatar worker="tr" />)).toContain('aria-hidden="true"');
    const named = renderToString(<WorkerAvatar worker="tr" label="Ticket Resolver" />);
    expect(named).toContain('role="img"');
    expect(named).toContain('aria-label="Ticket Resolver"');
  });

  it('finds the built worker a printed name refers to', () => {
    expect(workerIdByName('Concierge')).toBe('conc');
    expect(workerIdByName('Employee Concierge')).toBe('conc');
    expect(workerIdByName('Ticket Resolver')).toBe('tr');
    expect(workerIdByName('Knowledge Curator')).toBe('kc');
    expect(workerIdByName('Software Handler')).toBeUndefined();
    expect(workerIdByName('Priya S.')).toBeUndefined();
  });
});
