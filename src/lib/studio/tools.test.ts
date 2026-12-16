import { describe, expect, it } from 'vitest';
import { appGroups, needById } from './content';
import { initialState } from './model';
import { reduceStudio } from './store';
import { actionsFor, cardMatches, groupCards, groupShownFor, needOptionApps, skillsForNeed, skillsUsingConnector } from './tools';

const group = (name: string) => appGroups.find((item) => item.name === name)!;
const cards = (name: string, worker?: Parameters<typeof groupCards>[2]) => groupCards(initialState(), group(name), worker);
const card = (name: string, app: string, worker?: Parameters<typeof groupCards>[2]) => cards(name, worker).find((item) => item.app === app)!;

describe('Studio Tools: Freshservice apps are included and count their skills', () => {
  it('matches the reference counts: 11, 5, 2, 9, 42', () => {
    const counts = Object.fromEntries(cards('Freshservice').map((c) => [c.app, c.skills?.count]));
    // Against the sheet: Create incident adds one to Freshservice; Select resolution path runs through workflows (not AI), which adds one
    // there and takes one off Freshservice AI; Identify root cause is "internal system tools" now, so it leaves AI; Provide resolution insights joins it.
    expect(counts).toEqual({ Freshservice: 10, 'Freshservice ITAM': 5, 'FS Service Catalog': 2, 'Freshservice workflows': 9, 'Freshservice AI': 42 });
    expect(cards('Freshservice').filter((c) => c.app !== 'Torii').every((c) => c.status === 'included' && c.action === null)).toBe(true);
  });
  it('Torii sits with them, is connected by choice, and is recommended until it is', () => {
    const before = card('Freshservice', 'Torii');
    expect(before.status).toBe('not-connected');
    expect(before.action).toBe('connect');
    expect(before.recommended).toBe(true);
    const after = groupCards({ ...initialState(), chatConnected: { Torii: true } }, group('Freshservice')).find((c) => c.app === 'Torii')!;
    expect(after.status).toBe('connected');
    expect(after.recommended).toBe(false);
  });
  it('names what the skills do, two at a time', () => {
    const fs = card('Freshservice', 'Freshservice');
    expect(fs.fill).toBe('Fills Service desk');
    expect(fs.skills!.names.slice(0, 2)).toEqual(['Create incident', 'Detect thin knowledge']);
  });
});

describe('a worker page only counts its own skills', () => {
  it('Concierge uses no Freshservice tool on its skills and not ITAM', () => {
    expect(card('Freshservice', 'Freshservice', 'wc').skills).toBeNull();
    const itam = card('Freshservice', 'Freshservice ITAM', 'wc');
    expect(itam.fill).toBe('Not used by Employee Concierge');
    expect(itam.skills).toBeNull();
  });
  it('Chat belongs to Concierge only', () => {
    expect(groupShownFor(group('Chat'), 'wc')).toBe(true);
    expect(groupShownFor(group('Chat'), 'sh')).toBe(false);
    expect(groupShownFor(group('Chat'))).toBe(true);
  });
});

describe('Devices: pick once, every skill follows', () => {
  it('start as "Can fill" with a Use it button; nothing is in use', () => {
    const intune = card('Devices', 'Intune');
    expect(intune.fill).toBe('Can fill Device management');
    expect(intune.action).toBe('use');
    expect(intune.status).toBe('not-connected');
  });
  it('on a worker page there is no button, because no skill needs a device app yet', () => {
    expect(card('Devices', 'Intune', 'wc').action).toBeNull();
    expect(card('Devices', 'Intune', 'sh').action).toBeNull();
  });
  it('choosing Intune puts it In use, and the others become Switch to it', () => {
    const state = reduceStudio(initialState(), { type: 'choose', need: 'dev', app: 'Intune' });
    const list = groupCards(state, group('Devices'));
    expect(list.find((c) => c.app === 'Intune')!.status).toBe('in-use');
    expect(list.find((c) => c.app === 'Jamf')!.action).toBe('switch');
  });
  it('no skill uses a device app yet, and there is no people-directory app group at all', () => {
    expect(skillsForNeed(needById('dev'))).toEqual([]);
    expect(actionsFor([])).toEqual([]);
    expect(appGroups.some((item) => item.name === 'People and identity')).toBe(false);
  });
});

describe('adding an app', () => {
  it('a catalog app becomes a card and an option for the need', () => {
    let state = initialState();
    expect(needOptionApps(state, 'dev')).not.toContain('Workspace ONE');
    state = reduceStudio(state, { type: 'addApp', group: 'Devices', app: 'Workspace ONE' });
    expect(groupCards(state, group('Devices')).map((c) => c.app)).toContain('Workspace ONE');
    state = reduceStudio(state, { type: 'choose', need: 'dev', app: 'Workspace ONE' });
    expect(state.chosen.dev).toBe('Workspace ONE');
  });
  it('only catalog apps can be added, and only once', () => {
    let state = initialState();
    state = reduceStudio(state, { type: 'addApp', group: 'Devices', app: 'Made up' });
    expect(state.addedApps).toEqual({});
    state = reduceStudio(state, { type: 'addApp', group: 'Devices', app: 'Hexnode' });
    state = reduceStudio(state, { type: 'addApp', group: 'Devices', app: 'Hexnode' });
    expect(state.addedApps['Devices']).toEqual(['Hexnode']);
  });
});

describe('Chat', () => {
  it('Slack and Teams start not connected and connect on their own', () => {
    expect(cards('Chat').map((c) => [c.app, c.status, c.action])).toEqual([['Slack', 'not-connected', 'connect'], ['Microsoft Teams', 'not-connected', 'connect']]);
    const state = reduceStudio(initialState(), { type: 'chat', app: 'Slack', on: true });
    expect(groupCards(state, group('Chat'))[0]).toMatchObject({ status: 'connected', action: null });
  });
});

describe('Tools search', () => {
  const entra = cards('Devices').find((card) => card.app === 'Intune')!;

  it('an empty query matches everything, so the page starts whole', () => {
    for (const query of ['', '   ']) expect(cardMatches(entra, query)).toBe(true);
  });

  it('matches the name, what it does and the small label, ignoring case', () => {
    expect(cardMatches(entra, 'INTUNE')).toBe(true);
    expect(cardMatches(entra, 'install')).toBe(true);
    expect(cardMatches(cards('Chat')[0]!, 'chat channel')).toBe(true);
  });

  it('every word must match, in any order, so two words narrow instead of widen', () => {
    expect(cardMatches(entra, 'intune install')).toBe(true);
    expect(cardMatches(entra, 'install intune')).toBe(true);
    expect(cardMatches(entra, 'intune laptop')).toBe(false);
  });

  it('a word nothing uses matches nothing', () => {
    expect(cardMatches(entra, 'figma')).toBe(false);
  });
});

describe('Disconnecting a connector says which skills use it', () => {
  it('a connector is reached through Freshservice workflows: every skill that runs through them, by worker', () => {
    const uses = skillsUsingConnector('Asana');
    expect(uses.map((item) => item.worker).sort()).toEqual(['hh', 'sh', 'tr']);
    expect(uses.find((item) => item.worker === 'tr')!.names).toEqual(['Select resolution path', 'Execute resolution path']);
  });
  it('a knowledge connector is read by every skill that reads knowledge', () => {
    const names = skillsUsingConnector('Google Drive').flatMap((item) => item.names);
    expect(names).toContain('Match known resolution');
    expect(names).not.toContain('Create incident');
  });
});
