/* Chats with the AI Assistant, kept in this browser only (localStorage, with an in-memory fallback). There is no backend:
   a chat is its turns, and every reply is plain data the Conversation thread can draw again on reload. */
import { useSyncExternalStore } from 'react';
import type { SavedTurn } from '../overview-ai/ask/Conversation';

export type { SavedTurn };
export type Chat = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  turns: SavedTurn[];
  /** A question to ask as soon as the chat opens (a follow-up typed in the search). Cleared once it is asked. */
  pending?: string;
};

const KEY = 'dw.askChats.v1';
let chats: Chat[] = load();
const listeners = new Set<() => void>();

function load(): Chat[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Chat[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function commit(next: Chat[]) {
  chats = [...next].sort((a, b) => b.updatedAt - a.updatedAt);
  try { window.localStorage.setItem(KEY, JSON.stringify(chats)); } catch { /* storage blocked: keep it in memory */ }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

export function useChats(): Chat[] {
  return useSyncExternalStore(subscribe, () => chats, () => chats);
}

const titleOf = (q: string) => { const t = q.trim().replace(/\s+/g, ' '); return t.length > 60 ? `${t.slice(0, 57)}...` : t; };

/** Starts a chat. Its title is the first question it was asked. */
export function createChat({ turns = [], pending }: { turns?: SavedTurn[]; pending?: string }): string {
  const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const first = turns[0]?.question ?? pending ?? 'New conversation';
  const now = Date.now();
  commit([{ id, title: titleOf(first), createdAt: now, updatedAt: now, turns, pending }, ...chats]);
  return id;
}

/** Saves the thread as it stands. The pending question is asked by now, so it is cleared. */
export function saveTurns(id: string, turns: SavedTurn[]) {
  commit(chats.map((c) => (c.id === id ? { ...c, turns, pending: undefined, updatedAt: Date.now(), title: c.turns.length || !turns[0] ? c.title : titleOf(turns[0].question) } : c)));
}

/** "Just now", "12 min ago", "3:40 PM", "Yesterday", "2 Nov". */
export function whenText(ts: number, now = Date.now()): string {
  const mins = Math.floor((now - ts) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const d = new Date(ts);
  const today = new Date(now);
  if (d.toDateString() === today.toDateString()) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const y = new Date(now - 86400000);
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
