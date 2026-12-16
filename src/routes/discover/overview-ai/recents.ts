import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { workerById, workerIdFromSlug } from '../../../lib/studio';

/** Pages the person worked in lately, newest first. They show on the Overview as one-click shortcuts. */
export type Recent = { path: string; label: string };

const KEY = 'dsc.recent.v1';
const KEEP = 6;
export const SHOWN = 3;

/** [path, heading, kind]. The kind is the small tag shown beside the heading, so each link says what sort of page it is. */
const TITLES: [RegExp, string, string][] = [
  [/^\/discover\/monitor/, 'Monitor', 'Performance'],
  [/^\/discover\/improve/, 'Improve', 'Suggestions'],
  [/^\/discover\/value/, 'Value', 'Report'],
  [/^\/discover\/roster/, 'All Digits', 'Directory'],
  [/^\/discover\/knowledge/, 'Knowledge', 'Library'],
  [/^\/discover\/tools/, 'Connectors', 'Setup'],
  [/^\/discover\/escalation/, 'Handoff', 'Settings'],
  [/^\/discover\/get-started/, 'Get started', 'Setup'],
  [/^\/discover\/conversations\//, 'Conversation log', 'Log'],
];

/** The heading and kind for a page, or null when it is not worth a shortcut (the Overview itself, redirects, stubs). */
export function recentMeta(pathname: string): { label: string; kind: string } | null {
  const agent = /^\/discover\/agents\/([^/]+)/.exec(pathname);
  if (agent) {
    const id = workerIdFromSlug(agent[1]!);
    return id ? { label: workerById(id).name, kind: 'Digit' } : null;
  }
  const hit = TITLES.find(([re]) => re.test(pathname));
  return hit ? { label: hit[1], kind: hit[2] } : null;
}

export const recentLabel = (pathname: string) => recentMeta(pathname)?.label ?? null;

export function readRecents(): Recent[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Recent[];
    return Array.isArray(raw) ? raw.filter((r) => r && typeof r.path === 'string' && typeof r.label === 'string') : [];
  } catch {
    return [];
  }
}

/** Mounted once in the Discover shell: notes each page as it opens, keeping one entry per heading. */
export function useTrackRecent() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    const label = recentLabel(pathname);
    if (!label) return;
    try {
      const next = [{ path: pathname + search, label }, ...readRecents().filter((r) => r.label !== label)].slice(0, KEEP);
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch { /* storage can be blocked; shortcuts just do not appear */ }
  }, [pathname, search]);
}
