import { describe, expect, it } from 'vitest';
import { GROUPS, INTEGRATIONS, byId } from './data';
import { countBadge, digitsLine } from './parts';
import { integrationStore, statusOf, toolMode } from './store';
import { setupStore } from '../store';

describe('integrations content', () => {
  it('has the six tabs worth of groups and the spec counts', () => {
    const count = (g: string) => INTEGRATIONS.filter((i) => i.group === g).length;
    expect(GROUPS.map((g) => g.label)).toEqual(['Helpdesk', 'Knowledge', 'Channels', 'Actions', 'Custom']);
    expect([count('helpdesk'), count('knowledge'), count('channels'), count('actions'), count('custom')]).toEqual([3, 6, 4, 10, 3]);
  });

  it('writes the Digits line as Unlocks before, Used by after', () => {
    const okta = byId('okta')!;
    expect(digitsLine(byId('jira')!, false)).toBe('Unlocks Ticket Resolver: Create an incident, Update an issue');
    expect(digitsLine(okta, true)).toBe('Used by 2 Digits: Reset password, Unlock account, +1');
    expect(countBadge(okta)).toBe('55 tools');
    expect(countBadge(byId('confluence')!)).toBe('120 pages');
  });

  it('reads the helpdesk and Help Center from Home setup, both ways', () => {
    setupStore.reset();
    expect(statusOf(integrationStore.get(), setupStore.get(), 'zendesk')).toBe('off');
    integrationStore.setStatus('zendesk', 'connected');
    expect(setupStore.get().helpdesk).toBe('zendesk');
    integrationStore.setStatus('helpcenter', 'connected');
    expect(statusOf(integrationStore.get(), setupStore.get(), 'helpcenter')).toBe('connected');
    integrationStore.setStatus('zendesk', 'off');
    expect(setupStore.get().helpdesk).toBeNull();
  });

  it('starts read tools On and write tools on Ask first', () => {
    const s = integrationStore.get();
    expect(toolMode(s, 'okta', 'Read user', false)).toBe('on');
    expect(toolMode(s, 'okta', 'Reset password', true)).toBe('ask');
  });
});
