import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { workers } from '../data';
import LineupFlat from './LineupFlat';

const noop = () => undefined;

describe('LineupFlat spotlight', () => {
  const html = renderToString(<LineupFlat workers={workers} selectedId="resolver" onSelect={noop} onConfirm={noop} />);

  it('keeps all 7 workers in the picker, each with an accessible name', () => {
    expect(workers).toHaveLength(7);
    expect(html.match(/role="option"/g)).toHaveLength(7);
    for (const w of workers) expect(html).toContain(`<span class="onb-spot-sr">${w.name}</span>`);
  });

  it('marks exactly one option selected and makes only it tabbable', () => {
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html.match(/aria-selected="false"/g)).toHaveLength(6);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html.match(/tabindex="-1"/g)).toHaveLength(6);
    expect(html).toMatch(/<li[^>]*aria-selected="true"[^>]*>(?:(?!<\/li>).)*Ticket Resolver/);
  });

  it('prints the selected name and job exactly once, in the spotlight copy', () => {
    expect(html.match(/<h2 class="onb-spot-name">/g)).toHaveLength(1);
    expect(html).toContain('<h2 class="onb-spot-name">Ticket Resolver</h2>');
    expect(html.match(/class="onb-spot-job"/g)).toHaveLength(1);
    expect(html.match(/class="onb-spot-name"/g)).toHaveLength(1);
  });

  it('announces the selection politely', () => {
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('Ticket Resolver selected. Works your queue end to end, following your SOPs.');
  });

  it('falls back to the first worker when the selected id is unknown', () => {
    const fallback = renderToString(<LineupFlat workers={workers} selectedId="nope" onSelect={noop} onConfirm={noop} />);
    expect(fallback.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(fallback).toContain('<h2 class="onb-spot-name">Employee Concierge</h2>');
  });

  it('with canvases, draws the hero and the row over the same seven options', () => {
    const gl = renderToString(
      <LineupFlat
        workers={workers}
        selectedId="vendor"
        onSelect={noop}
        onConfirm={noop}
        heroCanvas={<canvas aria-hidden="true" className="onb-spot-canvas" />}
        rowCanvas={<canvas aria-hidden="true" className="onb-spot-rowcanvas" />}
      />,
    );
    expect(gl.match(/<canvas[^>]*aria-hidden="true"/g)).toHaveLength(2);
    expect(gl.match(/role="option"/g)).toHaveLength(7);
    expect(gl.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(gl).not.toContain('class="wa ');
  });
});
