import { useSyncExternalStore } from 'react';

/**
 * The two ways a conversation log can be read, to show side by side from the demo card.
 * `timeline`: every moment on one rail, the work as its own line between messages (ConversationLogView).
 * `chat`: only the messages; the work that led to a reply sits as a small pill under that reply and opens in place (ConversationChatView).
 */
export type LogView = 'timeline' | 'chat';
const KEY = 'studio-log-view';
const listeners = new Set<() => void>();

const read = (): LogView => {
  try { return window.localStorage.getItem(KEY) === 'chat' ? 'chat' : 'timeline'; } catch { return 'timeline'; }
};
let current: LogView = typeof window === 'undefined' ? 'timeline' : read();

export const setLogView = (next: LogView) => {
  current = next;
  try { window.localStorage.setItem(KEY, next); } catch { /* the choice just is not remembered */ }
  listeners.forEach((listener) => listener());
};

/** The timeline unless the demo card says otherwise. Shared, so the demo card and the log page always agree. */
export function useLogView(): [LogView, (next: LogView) => void] {
  const view = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [view, setLogView];
}
