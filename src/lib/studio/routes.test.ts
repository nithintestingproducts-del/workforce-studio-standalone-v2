import { describe, expect, it } from 'vitest';
import { deployPath, hasPage, isWorkerPage, legacyPage, legacyRoute, PAGE_LABEL, PAGE_SUB, settingsPath, settingsTabFromQuery, workerIdFromSlug, workerNav, workerNavFor, workerPath } from './routes';

const pages = (worker: Parameters<typeof workerNav>[0], live: boolean) => workerNav(worker, live).flatMap((s) => s.pages);

describe('worker routes', () => {
  it('maps slugs both ways, with the new workers', () => {
    expect(workerIdFromSlug('software')).toBe('sh');
    expect(workerIdFromSlug('hardware')).toBe('hh');
    expect(workerIdFromSlug('resolver')).toBe('tr');
    expect(workerIdFromSlug('nobody')).toBeNull();
    expect(workerPath('hh', 'jobs')).toBe('/discover/agents/hardware/jobs');
  });
  it('Knowledge Curator has no Tools; nobody has Approvals or Handover in the nav', () => {
    expect(pages('kc', true)).not.toContain('tools');
    for (const id of ['wc', 'tr', 'sh', 'hh', 'kc'] as const) {
      expect(pages(id, true)).not.toContain('approvals');
      expect(pages(id, true)).not.toContain('handover');
      expect(hasPage(id, true, 'approvals')).toBe(false);
      expect(hasPage(id, true, 'handover')).toBe(false);
      expect(isWorkerPage('approvals')).toBe(false);
      expect(isWorkerPage('handover')).toBe(false);
    }
  });
  it('Freshworker has a slug, Knowledge, Jobs and App actions, and no Monitor, Settings or Tools', () => {
    expect(workerIdFromSlug('my-concierge')).toBe('mc');
    expect(workerPath('mc', 'jobs')).toBe('/discover/agents/my-concierge/jobs');
    // Overview is always there; then Knowledge, Jobs and App actions. Freshworker has no Performance or Logs.
    expect(pages('mc', false)).toEqual(['knowledge', 'jobs', 'app-actions']);
    expect(pages('mc', true)).toEqual(['knowledge', 'jobs', 'app-actions']);
    expect(pages('mc', false)).not.toContain('performance');
    expect(pages('mc', false)).not.toContain('logs');
    expect(pages('mc', false)).not.toContain('settings');
    expect(pages('mc', false)).not.toContain('tools');
    expect(PAGE_SUB.jobs('Freshworker')).toContain('Help for your agents');
    expect(PAGE_SUB.jobs('Ticket Resolver')).toContain('The jobs it can use');
    // Every worker's Knowledge page says the same one generic line.
    for (const name of ['Freshworker', 'Ticket Resolver', 'Knowledge Curator']) expect(PAGE_SUB.knowledge(name)).toBe('Train your agent on your content.');
    expect(PAGE_SUB.settings('Employee Concierge')).toContain('looks to employees');
  });
  it('Resolver and the Handlers have everything before Monitor, and Monitor in every state', () => {
    for (const id of ['tr', 'sh', 'hh'] as const) expect(pages(id, false)).toEqual(['knowledge', 'tools', 'jobs', 'settings', 'logs']);
  });
  it('Go live is a section of Concierge only, with one item: Deploy', () => {
    expect(workerNav('wc', false).map((section) => section.id)).toEqual(['configure', 'deploy', 'monitor']);
    expect(workerNav('wc', false).find((section) => section.id === 'deploy')).toEqual({ id: 'deploy', label: 'Go live', pages: ['channels'] });
    expect(PAGE_LABEL.channels).toBe('Deploy');
    expect(PAGE_LABEL['go-live']).toBe('Deploy');
    expect(workerNav('wc', true).map((section) => section.id)).toEqual(['configure', 'deploy', 'monitor']);
    for (const id of ['tr', 'sh', 'hh', 'kc'] as const) expect(pages(id, true)).not.toContain('channels');
    expect(isWorkerPage('channels')).toBe(true);
    expect(workerPath('wc', 'channels')).toBe('/discover/agents/concierge/channels');
    expect(PAGE_SUB.channels('Concierge')).toContain('Concierge');
  });
  it('shows Monitor, with Performance and Logs (and Recommendations for Knowledge Curator only), for every worker in every state, live or not', () => {
    for (const id of ['wc', 'tr', 'sh', 'hh', 'kc'] as const) {
      for (const live of [false, true]) {
        // Knowledge Curator has no Performance tab; everyone else has all three.
        expect(pages(id, live)).toEqual(expect.arrayContaining(id === 'kc' ? ['improve', 'logs'] : ['logs']));
        // Recommendations (the improve page) is only Knowledge Curator's for now.
        if (id !== 'kc') expect(pages(id, live)).not.toContain('improve');
        expect(pages(id, live)).not.toContain('performance');
        expect(workerNav(id, live).map((s) => s.id)).toContain('monitor');
      }
    }
    expect(hasPage('wc', false, 'logs')).toBe(true);
    expect(hasPage('wc', true, 'logs')).toBe(true);
  });
  it('old tab names land on the new pages', () => {
    expect(legacyPage('wc', 'know')).toBe('knowledge');
    expect(legacyPage('wc', 'flow')).toBe('settings');
    expect(legacyPage('kc', 'flow')).toBe('settings');
    expect(legacyPage('tr', 'authority')).toBe('settings');
    expect(legacyPage('tr', 'scope')).toBe('knowledge');
    expect(legacyPage('wc', 'deploy')).toBe('deploy');
    expect(legacyPage('wc', 'jobs')).toBeNull();
  });
  it('old Approvals and Handover links land on the matching Settings tab', () => {
    // The three working workers show one page and no tabs, so an old link lands on that page itself.
    expect(legacyRoute('tr', 'handover')).toEqual({ page: 'settings', tab: undefined });
    expect(legacyRoute('sh', 'approvals')).toEqual({ page: 'settings', tab: undefined });
    // Knowledge Curator has no tabs now, so its old Approvals links land on its one Settings page.
    expect(legacyRoute('kc', 'approvals')).toEqual({ page: 'settings', tab: undefined });
    expect(legacyRoute('kc', 'flow')).toEqual({ page: 'settings', tab: undefined });
    // Ticket Resolver and Hardware Handler have no Approvals tab for now, so their old links fall back to the first tab.
    expect(legacyRoute('tr', 'authority')).toEqual({ page: 'settings', tab: undefined });
    expect(legacyRoute('hh', 'approvals')).toEqual({ page: 'settings', tab: undefined });
    // A tab the worker does not have falls back to the first one.
    expect(legacyRoute('wc', 'approvals')).toEqual({ page: 'settings', tab: undefined });
    expect(legacyRoute('kc', 'handover')).toEqual({ page: 'settings', tab: undefined });
    expect(legacyRoute('wc', 'flow')).toEqual({ page: 'settings', tab: undefined });
    expect(legacyRoute('wc', 'know')).toEqual({ page: 'knowledge' });
    expect(legacyRoute('wc', 'jobs')).toBeNull();
    expect(legacyPage('hh', 'handover')).toBe('settings');
    expect(legacyPage('wc', 'approvals')).toBe('settings');
  });
  it('builds Settings paths, with the tab when given', () => {
    expect(settingsPath('tr')).toBe('/discover/agents/resolver/settings');
    // Ticket Resolver has no tabs, so a tab asked for is left off rather than put in the address.
    expect(settingsPath('tr', 'handover')).toBe('/discover/agents/resolver/settings');
    expect(settingsPath('wc', 'handover')).toBe('/discover/agents/concierge/settings?tab=handover');
    // Knowledge Curator has no tabs either: a tab asked for is left off.
    expect(settingsPath('kc', 'about')).toBe('/discover/agents/curator/settings');
    expect(settingsTabFromQuery('kc', 'approvals')).toBeUndefined();
    // No tabs on the working workers, so no ?tab= value is one of theirs.
    for (const id of ['tr', 'sh', 'hh'] as const) expect(settingsTabFromQuery(id, 'approvals')).toBeUndefined();
    expect(settingsTabFromQuery('wc', 'approvals')).toBeUndefined();
    expect(settingsTabFromQuery('wc', 'nonsense')).toBeUndefined();
    expect(settingsTabFromQuery('wc', null)).toBeUndefined();
  });
  it('the Settings page says what it holds, without em-dashes', () => {
    // The three working workers have no approvals here, so their line does not promise them.
    for (const name of ['Ticket Resolver', 'Software Handler', 'Hardware Handler']) {
      const line = PAGE_SUB.settings(name);
      expect(line, name).toContain('hands over');
      expect(line, name).toContain('goes quiet');
      expect(line, name).not.toContain('approval');
      expect(line, name).not.toContain('—');
    }
    // Knowledge Curator still has them.
    expect(PAGE_SUB.settings('Knowledge Curator')).toContain('the language it writes in');
  });
});

describe('workerNavFor', () => {
  const ids = ['wc', 'tr', 'sh', 'hh', 'kc', 'aa', 'if', 'mc'] as const;
  it('is exactly workerNav in the Development version', () => {
    for (const id of ids) expect(workerNavFor(id, true, false)).toEqual(workerNav(id, true));
  });
  it('adds Procedures straight after Jobs in the Future state and changes nothing else', () => {
    for (const id of ids) {
      const flat = workerNavFor(id, true, true).flatMap((s) => s.pages);
      expect(flat[flat.indexOf('jobs') + 1]).toBe('procedures');
      expect(flat.filter((p) => p !== 'procedures')).toEqual(workerNav(id, true).flatMap((s) => s.pages));
    }
  });
});

describe('deployPath', () => {
  it('is Concierge\'s Deploy page, and says which worker you came from', () => {
    expect(deployPath()).toBe('/discover/agents/concierge/channels');
    expect(deployPath('sh')).toBe('/discover/agents/concierge/channels?from=software');
    expect(deployPath('hh')).toBe('/discover/agents/concierge/channels?from=hardware');
    expect(deployPath('tr')).toBe('/discover/agents/concierge/channels?from=resolver');
    for (const id of ['tr', 'sh', 'hh', 'wc'] as const) expect(workerIdFromSlug(new URLSearchParams(deployPath(id).split('?')[1]).get('from') ?? undefined)).toBe(id);
  });
});

