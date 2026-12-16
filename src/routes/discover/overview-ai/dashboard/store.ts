/* My dashboard: the widgets someone pinned from a conversation. Kept in localStorage, so it survives a reload.
   A widget holds the answer block it came from (a chart, tiles or a ticket table), so it draws exactly as it did in the chat. */
import { useSyncExternalStore } from 'react';
import type { Block } from '../ask/types';
import { moveItem } from './reorder';

export type WidgetBlock = Extract<Block, { kind: 'chart' | 'metrics' | 'tickets' | 'heatmap' }>;
export type Widget = { id: string; title: string; block: WidgetBlock; size: 'half' | 'full' };

const KEY = 'dsc.overview.dashboard.v1';
const MAX_ROWS = 25;

export const isWidgetBlock = (b: Block): b is WidgetBlock => b.kind === 'chart' || b.kind === 'metrics' || b.kind === 'tickets' || b.kind === 'heatmap';

export function defaultTitle(b: WidgetBlock): string {
  return b.kind === 'chart' ? b.chart.title : b.kind === 'tickets' || b.kind === 'heatmap' ? b.title : 'Key numbers';
}

/** What makes two blocks "the same widget", so the chat can show Added instead of adding it twice. */
export function blockKey(b: WidgetBlock): string {
  if (b.kind === 'chart') return `chart|${b.chart.title}|${b.chart.subtitle}`;
  if (b.kind === 'tickets') return `tickets|${b.title}|${b.total}`;
  if (b.kind === 'heatmap') return `heatmap|${b.title}`;
  return `metrics|${b.items.map((m) => m.label).join(',')}`;
}

const isWidget = (w: unknown): w is Widget => {
  const x = w as Widget | null;
  return !!x && typeof x.id === 'string' && typeof x.title === 'string' && (x.size === 'half' || x.size === 'full')
    && !!x.block && isWidgetBlock(x.block);
};

/** Starter widgets from earlier builds. My dashboard now starts empty, so any saved copy of them is dropped. */
const RETIRED = new Set(['default-human-only', 'default-unresolved']);

function load(): Widget[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return Array.isArray(v) ? v.filter((w) => isWidget(w) && !RETIRED.has(w.id)) : [];
  } catch { return []; }
}

let widgets: Widget[] = load();
const listeners = new Set<() => void>();

function commit(next: Widget[]) {
  widgets = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked: the dashboard lasts for this visit */ }
  listeners.forEach((l) => l());
}

export function useWidgets(): Widget[] {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => widgets,
    () => widgets,
  );
}

let seq = 0;
const newId = () => `w${Date.now().toString(36)}${(seq++).toString(36)}`;

export function addWidget(block: WidgetBlock) {
  if (widgets.some((w) => blockKey(w.block) === blockKey(block))) return;
  const slim: WidgetBlock = block.kind === 'tickets' ? { ...block, rows: block.rows.slice(0, MAX_ROWS) } : block;
  commit([...widgets, { id: newId(), title: defaultTitle(block), block: slim, size: block.kind === 'metrics' ? 'full' : 'half' }]);
}
export const hasWidget = (block: WidgetBlock) => widgets.some((w) => blockKey(w.block) === blockKey(block));
export const removeWidget = (id: string) => commit(widgets.filter((w) => w.id !== id));
export const renameWidget = (id: string, title: string) => commit(widgets.map((w) => (w.id === id ? { ...w, title } : w)));
export const resizeWidget = (id: string, size: Widget['size']) => commit(widgets.map((w) => (w.id === id ? { ...w, size } : w)));
export const moveWidget = (from: number, to: number) => commit(moveItem(widgets, from, to));

/** For tests: start from a known list. */
export const resetWidgets = (next: Widget[] = []) => commit(next);
