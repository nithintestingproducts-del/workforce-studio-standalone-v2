/** What Knowledge Curator may read: one tree for the knowledge base and every connected source. Example data. */

export type ScopeNode = {
  id: string;
  name: string;
  /** Items (articles or files) in a leaf. Parents add up their children. */
  count?: number;
  children?: ScopeNode[];
};

export type ScopeSource = ScopeNode & {
  kind: 'kb' | 'external';
  type: string;
  status: 'connected' | 'syncing';
  syncLabel: string;
  /** The first level under a source, each switched on or off as one group for the tab badge. */
  groupLevel: boolean;
};

const leaf = (id: string, name: string, count: number): ScopeNode => ({ id, name, count });

export const SCOPE_SOURCES: ScopeSource[] = [
  {
    id: 'kb', name: 'Freshservice knowledge base', kind: 'kb', type: 'Knowledge base', status: 'connected', syncLabel: 'Always current', groupLevel: true,
    children: [
      { id: 'it', name: 'IT help', children: [
        leaf('it-acc', 'Accounts and sign-in', 52), leaf('it-mail', 'Email and calendar', 38), leaf('it-sw', 'Software', 44),
        leaf('it-print', 'Printers', 22), leaf('it-other', 'Everything else', 30),
      ] },
      { id: 'net', name: 'Network and VPN', children: [leaf('net-vpn', 'VPN', 19), leaf('net-wifi', 'Wi-Fi', 14), leaf('net-remote', 'Remote access', 8)] },
      { id: 'assets', name: 'Assets and hardware', children: [leaf('as-lap', 'Laptops', 21), leaf('as-phone', 'Phones and tablets', 9), leaf('as-per', 'Peripherals', 8)] },
    ],
  },
  {
    id: 'gd', name: 'Google Drive', kind: 'external', type: 'Google Drive', status: 'connected', syncLabel: 'Synced 2 hours ago', groupLevel: false,
    children: [
      { id: 'gd-onb', name: 'Onboarding guides', children: [leaf('gd-new', 'New hire', 8), leaf('gd-remote', 'Remote setup', 6)] },
      leaf('gd-run', 'IT runbooks', 23),
      leaf('gd-ven', 'Vendor manuals', 9),
    ],
  },
  {
    id: 'cf', name: 'Confluence · IT runbooks', kind: 'external', type: 'Confluence', status: 'syncing', syncLabel: 'Syncing now', groupLevel: false,
    children: [leaf('cf-sd', 'Service desk', 31), leaf('cf-inf', 'Infrastructure', 27)],
  },
  {
    id: 'sp', name: 'SharePoint · IT site', kind: 'external', type: 'SharePoint', status: 'connected', syncLabel: 'Synced yesterday', groupLevel: false,
    children: [leaf('sp-how', 'How-to library', 18), leaf('sp-tpl', 'Templates', 7)],
  },
  {
    id: 'up', name: 'Uploaded files', kind: 'external', type: 'PDF', status: 'connected', syncLabel: 'Uploaded 3 weeks ago', groupLevel: false,
    children: [leaf('up-vpn', 'vpn-setup-guide.pdf', 1)],
  },
];

/** Never selectable. The system removes these and nobody can add them back. */
export const ALWAYS_EXCLUDED = ['HR', 'Legal', 'Policy', 'Finance'];

export type Selection = Record<string, boolean>;
export type CheckState = 'on' | 'off' | 'mixed';

export function leavesOf(node: ScopeNode): ScopeNode[] {
  return node.children?.length ? node.children.flatMap(leavesOf) : [node];
}

export const countOf = (node: ScopeNode) => leavesOf(node).reduce((sum, item) => sum + (item.count ?? 0), 0);

export const selectedOf = (node: ScopeNode, sel: Selection) =>
  leavesOf(node).reduce((sum, item) => sum + (sel[item.id] ? item.count ?? 0 : 0), 0);

export function stateOf(node: ScopeNode, sel: Selection): CheckState {
  const leaves = leavesOf(node);
  const on = leaves.filter((item) => sel[item.id]).length;
  return on === 0 ? 'off' : on === leaves.length ? 'on' : 'mixed';
}

/** A tick on an "on" or "mixed" parent clears it; on "off" it selects everything under it. */
export const nextOn = (node: ScopeNode, sel: Selection) => stateOf(node, sel) === 'off';

export function setLeaves(sel: Selection, ids: string[], on: boolean): Selection {
  const next = { ...sel };
  for (const id of ids) {
    if (on) next[id] = true;
    else delete next[id];
  }
  return next;
}

/** The groups that count as "on" in the tab badge: knowledge base categories, and each outside source. */
export function groupsOf(sources: ScopeSource[] = SCOPE_SOURCES): ScopeNode[] {
  return sources.flatMap((source) => (source.groupLevel ? source.children ?? [] : [source]));
}

export function groupsOn(sel: Selection): Record<string, boolean> {
  return Object.fromEntries(groupsOf().map((group) => [group.id, stateOf(group, sel) !== 'off']));
}

export const allLeafIds = (nodes: ScopeNode[]) => nodes.flatMap((node) => leavesOf(node).map((item) => item.id));

/** Everything under the KB categories given, as a selection. Used for the Live example. */
export function selectionFor(groupIds: string[]): Selection {
  const picked = groupsOf().filter((group) => groupIds.includes(group.id));
  return Object.fromEntries(allLeafIds(picked).map((id) => [id, true]));
}

/** Nodes that match the query, plus the parents on the way to them, and which parents to open. */
export function searchTree(sources: ScopeSource[], query: string): { visible: Set<string>; open: Set<string> } {
  const q = query.trim().toLowerCase();
  const visible = new Set<string>();
  const open = new Set<string>();
  if (!q) return { visible, open };
  // A node shows if it matches, sits above a match, or sits under a match.
  const walk = (node: ScopeNode, forced: boolean): boolean => {
    const hit = forced || node.name.toLowerCase().includes(q);
    const below = (node.children ?? []).map((child) => walk(child, hit)).some(Boolean);
    if (hit || below) visible.add(node.id);
    if (below && !forced) open.add(node.id);
    return hit || below;
  };
  sources.forEach((source) => walk(source, false));
  return { visible, open };
}

export const selectedTotal = (sel: Selection) => SCOPE_SOURCES.reduce((sum, source) => sum + selectedOf(source, sel), 0);

export const SELECTION_LIVE = selectionFor(['it', 'net']);
