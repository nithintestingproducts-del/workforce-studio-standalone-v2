import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PATH_ID } from './derive';
import { CONFIG, TOASTS } from './mock';
import { getSnapshot, resetSetupStore, setConfigDone } from './store';
import type { OverviewSetup } from './types';
import { useOverviewSetup } from './useOverviewSetup';

/** Renders the hook once on the server and hands back what it returned. */
function read(): OverviewSetup {
  let out: OverviewSetup | undefined;
  const Probe = () => {
    out = useOverviewSetup();
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return out as OverviewSetup;
}

beforeEach(() => {
  vi.useFakeTimers();
  resetSetupStore();
});

afterEach(() => {
  resetSetupStore();
  vi.useRealTimers();
});

describe('useOverviewSetup: the frozen API', () => {
  it('exposes the data blocks by name', () => {
    const { data } = read();
    expect(Object.keys(data).sort()).toEqual([
      'config', 'copy', 'demo', 'errorCopy', 'facts', 'hero', 'labels', 'more', 'problem', 'relay', 'summary', 'tickets',
      'workerList', 'workers',
    ]);
    expect(data.tickets).toHaveLength(3);
    expect(data.config).toHaveLength(3);
    expect(data.more).toHaveLength(3);
    expect(Object.keys(data.copy).sort()).toEqual(['ask', 'chapter1', 'chapter2', 'chapter3', 'endCta', 'loadingLabel', 'replay']);
  });

  it('derives the numbers the components show', () => {
    const { derived, data } = read();
    expect(derived.doneCount).toBe(0);
    expect(derived.configTotal).toBe(3);
    expect(derived.configMinutes).toBe(11);
    expect(derived.allSet).toBe(false);
    expect(derived.progress).toBe('0 of 3 done');
    expect(derived.replaySummary).toBeNull();
    expect(derived.selectedTicket).toBe(data.tickets[0]);
  });

  it('allSet turns true at 3 of 3, and progress follows', () => {
    setConfigDone('tr');
    expect(read().derived.progress).toBe('1 of 3 done');
    expect(read().derived.allSet).toBe(false);
    CONFIG.forEach((item) => setConfigDone(item.id));
    const { derived } = read();
    expect(derived.doneCount).toBe(3);
    expect(derived.progress).toBe('3 of 3 done');
    expect(derived.allSet).toBe(true);
  });

  it('exposes the actions by name, and startSetup is the same scroll as scrollToPath', () => {
    const { actions } = read();
    for (const name of ['pickTicket', 'runReplay', 'setConfigDone', 'scrollToPath', 'startSetup', 'reviewTickets', 'addAfter', 'restart']) {
      expect(typeof actions[name as keyof typeof actions]).toBe('function');
    }
    expect(actions.startSetup).toBe(actions.scrollToPath);
  });
});

describe('useOverviewSetup: actions', () => {
  it('addAfter and reviewTickets show their toasts', () => {
    const { actions } = read();
    actions.addAfter();
    expect(getSnapshot().toast).toBe(TOASTS.addAfter);
    actions.reviewTickets();
    expect(getSnapshot().toast).toBe(TOASTS.reviewTickets);
  });

  it('setConfigDone toasts "{name} is set up (demo)." once', () => {
    const { actions } = read();
    actions.setConfigDone('hand');
    expect(getSnapshot().toast).toBe('Handoff is set up (demo).');
  });

  it('startSetup scrolls to chapter 2, smoothly, and focuses its heading', () => {
    const scrollIntoView = vi.fn();
    const focus = vi.fn();
    const target = { scrollIntoView } as unknown as HTMLElement;
    const heading = { focus } as unknown as HTMLElement;
    vi.stubGlobal('document', { getElementById: (id: string) => (id === PATH_ID ? target : id === 'ps-path-title' ? heading : null) });
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    try {
      read().actions.startSetup();
    } finally {
      vi.unstubAllGlobals();
    }
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('startSetup does not animate the scroll when the OS asks for reduced motion', () => {
    const scrollIntoView = vi.fn();
    vi.stubGlobal('document', { getElementById: (id: string) => (id === PATH_ID ? { scrollIntoView } : null) });
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    try {
      read().actions.startSetup();
    } finally {
      vi.unstubAllGlobals();
    }
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
  });
});
