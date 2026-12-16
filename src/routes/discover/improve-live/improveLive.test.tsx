import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { FIXES, fteRange } from './data';
import ImproveLive from './ImproveLive';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('Improve (Live)', () => {
  it('its summary adds up: 0.7–1.0 live and 4.2–5.8 still possible', () => {
    expect(fteRange(FIXES.filter((f) => f.status === 'live')).text).toBe('0.7–1.0');
    expect(fteRange(FIXES.filter((f) => f.status === 'new' || f.status === 'shadow')).text).toBe('4.2–5.8');
  });

  it('shows the filters, the status tabs and the new fixes, with our crew and no NaN', () => {
    const out = text(renderToStaticMarkup(<MemoryRouter><ImproveLive /></MemoryRouter>));
    for (const phrase of ['Your Digit Workers found these fixes in your tickets.', 'Saved by live fixes', 'Still possible', 'New', 'Shadow mode', 'Live', 'Dismissed', 'Archived', 'Employee Concierge', 'Ticket Resolver', 'Software Handler', 'Hardware Handler', 'Knowledge Curator', 'Grant Figma access the moment a manager approves', 'Software Handler found this', 'FTE saved', 'tickets a month']) expect(out).toContain(phrase);
    expect(out).not.toContain('NaN');
    expect(out).not.toContain('Insights Finder');
    expect(out).not.toContain('Automation Architect');
  });
});
