import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { liveExampleState } from '../../../lib/studio';

vi.mock('./NavBits', async (original) => ({ ...(await original<typeof import('./NavBits')>()), SidebarFoot: () => null }));
let mode: 'pre' | 'live' = 'pre';
vi.mock('../DiscoverShell', async (original) => ({ ...(await original<typeof import('../DiscoverShell')>()), useDiscoverMaybe: () => ({ home: { mode } }) }));
vi.mock('./useNavLive', () => ({ useNavLive: () => true, useNavStudio: () => liveExampleState() }));
import StudioSidebar from './StudioSidebar';

const labels = (path: string) => {
  const html = renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><StudioSidebar /></MemoryRouter>);
  const group = html.split('aria-label="Digits"')[0];
  return [...group.matchAll(/<span class="dsc-nav-link-label"(?: data-trunc="")?>([^<]*)<\/span>/g)].map((m) => m[1]);
};

describe('Studio sidebar order', () => {
  it('in Setup shows Setup first, then Value, Monitor, Service Quality, Improve', () => {
    mode = 'pre';
    expect(labels('/discover/overview').slice(0, 5)).toEqual(['Setup', 'Value', 'Monitor', 'Service Quality', 'Improve']);
  });
  it('once live Setup stays: it opens the Studio landing page', () => {
    mode = 'live';
    const items = labels('/discover/value');
    expect(items.slice(0, 5)).toEqual(['Setup', 'Value', 'Monitor', 'Service Quality', 'Improve']);
    expect(items).not.toContain('Overview');
  });
});
