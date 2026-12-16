import { describe, expect, it } from 'vitest';
import { pageForTab, tabForPage } from './pagemap';

describe('worker page map', () => {
  it('Knowledge is the old Knowledge tab', () => {
    expect(tabForPage('knowledge')).toBe('know');
  });
  it('Settings is a page of its own: no older tab shows it, and the old Workflows, Authority and Simulations tabs land there', () => {
    expect(tabForPage('settings')).toBeNull();
    expect(pageForTab('flow')).toBe('settings');
    expect(pageForTab('sim')).toBe('settings');
  });
  it('Deployment moved to the Studio', () => {
    expect(pageForTab('deploy')).toBe('deploy');
  });
  it('pages with no older tab are placeholders for now', () => {
    for (const page of ['tools', 'performance'] as const) expect(tabForPage(page)).toBeNull();
  });
});
