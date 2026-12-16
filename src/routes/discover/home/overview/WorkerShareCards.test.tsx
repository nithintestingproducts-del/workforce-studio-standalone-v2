import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { WorkerShareCards, type WorkerShare } from './WorkerShareCards';

const WORKERS: WorkerShare[] = [
  { id: 'conc', name: 'Employee Concierge', hours: 219, sharePct: 45, status: 'live', volume: '1,420 conversations', quality: '72% solved without a person' },
  { id: 'tr', name: 'Ticket Resolver', hours: 204, sharePct: 42, status: 'limits', volume: '1,240 tickets', quality: '94% routed right first time' },
  { id: 'kc', name: 'Knowledge Curator', hours: 64, sharePct: 13, status: 'live', volume: '52 proposals', quality: '64% accepted as is or with small edits' },
];

const html = (props: Partial<Parameters<typeof WorkerShareCards>[0]> = {}) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <WorkerShareCards workers={WORKERS} onOpen={() => undefined} {...props} />
    </MemoryRouter>,
  );

describe('WorkerShareCards', () => {
  it('keeps the copy: heading, one action per worker, status labels, stats phrases', () => {
    const out = html();
    expect(out).toContain('Who saved what');
    expect(out).toContain('Each worker’s share of the hours.');
    for (const worker of WORKERS) {
      expect(out).toContain(`Open ${worker.name}`);
      expect(out).toContain(worker.volume);
      expect(out).toContain(worker.quality);
    }
    expect(out).toContain('Live · with limits');
  });

  it('draws each share as a transform, never a width', () => {
    const out = html();
    expect(out).toContain('translateX(-55%)');
    expect(out).toContain('translateX(-58%)');
    expect(out).toContain('translateX(-87%)');
    expect(out).not.toMatch(/ovw-share[^>]*>\s*<i style="width/);
  });

  it('plays the entrance only when asked, and stacks every head when one worker has limits', () => {
    expect(html()).not.toContain('is-intro');
    expect(html({ intro: true })).toContain('is-intro');
    expect(html()).toContain('has-limits');
    expect(html({ workers: WORKERS.map((w) => ({ ...w, status: 'live' as const })) })).not.toContain('has-limits');
  });
});
