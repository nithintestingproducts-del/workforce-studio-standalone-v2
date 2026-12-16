import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Home, { greeting } from './Home';
import { navItems } from '../data';

const html = renderToStaticMarkup(<MemoryRouter><Home /></MemoryRouter>);

describe('standalone Home', () => {
  it('shows the four setup steps in order, with the step names as asked', () => {
    const at = ['Set up helpdesk', 'Connect knowledge sources', 'Hire Digital workers', 'Test run'].map((t) => html.indexOf(t));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(html).toContain('0 of 3 ready');
    expect(html).toContain('Coming soon');
    expect(html).toContain('How Digits work');
    expect(html).not.toContain('What your Digits can access');
  });

  it('opens on the helpdesk only, and says why the rest wait', () => {
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(html.match(/Set up your helpdesk first\./g)).toHaveLength(2);
    expect(html).toContain('Connect Freshservice');
  });

  it('has no em-dashes and never calls a Digit an agent or a bot', () => {
    expect(html).not.toContain('—');
    expect(html.replace(/<[^>]+>/g, ' ')).not.toMatch(/\b(agent|bot)s?\b/i);
  });

  it('greets by the hour', () => {
    expect(greeting(8)).toBe('Good morning');
    expect(greeting(13)).toBe('Good afternoon');
    expect(greeting(19)).toBe('Good evening');
  });
});

describe('standalone navigation', () => {
  it('has exactly the seven places, in order', () => {
    expect(navItems.map((n) => n.label)).toEqual(['Chat', 'Home', 'Monitor', 'Approvals', 'Integrations', 'Digits', 'Automations', 'Admin', 'Settings']);
  });
  it('seeds an example crew with Digits live, ready and still setting up', async () => {
    const { seedExampleCrew } = await import('../seed');
    const { getStudioState, workerStatus } = await import('../../lib/studio');
    seedExampleCrew();
    const s = getStudioState();
    expect(['wc', 'tr', 'kc', 'sh'].map((id) => workerStatus(s, id as never))).toEqual(['live', 'live', 'ready', 'setting-up']);
  });
});
