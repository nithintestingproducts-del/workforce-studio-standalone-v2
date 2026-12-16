import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { moveItem } from './reorder';
import { addWidget, hasWidget, moveWidget, removeWidget, renameWidget, resetWidgets, resizeWidget, type WidgetBlock } from './store';

const chart: WidgetBlock = {
  kind: 'chart',
  chart: { type: 'bar', title: 'Tickets by group', subtitle: 'Last 7 days', unit: 'count', rows: [{ label: 'Network', value: 4 }] },
};
const tiles: WidgetBlock = { kind: 'metrics', items: [{ label: 'SLA met', value: '91%', foot: 'target 95%' }] };

describe('moveItem', () => {
  it('moves one item and leaves the rest in order', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c']);
  });
  it('ignores a move that goes nowhere or off the list', () => {
    const list = ['a', 'b'];
    expect(moveItem(list, 0, 0)).toBe(list);
    expect(moveItem(list, 0, -1)).toBe(list);
    expect(moveItem(list, 1, 2)).toBe(list);
  });
});

describe('My dashboard store', () => {
  beforeAll(() => {
    const mem = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) });
  });
  beforeEach(() => resetWidgets([]));

  it('adds a widget once, titled after its chart, half width', () => {
    addWidget(chart);
    addWidget(chart);
    expect(hasWidget(chart)).toBe(true);
    const saved = JSON.parse(localStorage.getItem('dsc.overview.dashboard.v1') ?? '[]');
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ title: 'Tickets by group', size: 'half' });
  });

  it('lets a widget be renamed, resized, reordered and removed', () => {
    addWidget(chart);
    addWidget(tiles);
    const read = () => JSON.parse(localStorage.getItem('dsc.overview.dashboard.v1') ?? '[]') as { id: string; title: string; size: string }[];
    expect(read().map((w) => w.title)).toEqual(['Tickets by group', 'Key numbers']);
    expect(read()[1]!.size).toBe('full');

    moveWidget(1, 0);
    expect(read().map((w) => w.title)).toEqual(['Key numbers', 'Tickets by group']);

    const id = read()[1]!.id;
    renameWidget(id, 'Groups');
    resizeWidget(id, 'full');
    expect(read()[1]).toMatchObject({ title: 'Groups', size: 'full' });

    removeWidget(id);
    expect(read().map((w) => w.title)).toEqual(['Key numbers']);
    expect(hasWidget(chart)).toBe(false);
  });
});
