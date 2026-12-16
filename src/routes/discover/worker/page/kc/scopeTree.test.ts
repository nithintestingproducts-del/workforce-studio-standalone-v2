import { describe, expect, it } from 'vitest';
import { countOf, groupsOn, nextOn, SCOPE_SOURCES, searchTree, selectedOf, selectedTotal, SELECTION_LIVE, setLeaves, stateOf } from './scopeTree';

const [kb] = SCOPE_SOURCES;
const itHelp = kb!.children![0]!;

describe('scope tree', () => {
  it('knowledge base totals match the example: 186 + 41 + 38', () => {
    expect(kb!.children!.map(countOf)).toEqual([186, 41, 38]);
    expect(countOf(kb!)).toBe(265);
  });

  it('Live selects IT help and Network and VPN: 227 articles', () => {
    expect(selectedTotal(SELECTION_LIVE)).toBe(227);
    expect(groupsOn(SELECTION_LIVE)).toMatchObject({ it: true, net: true, assets: false, gd: false });
  });

  it('a parent is mixed when only some folders are ticked, and a tick flips it', () => {
    const sel = setLeaves({}, ['it-acc'], true);
    expect(stateOf(itHelp, sel)).toBe('mixed');
    expect(selectedOf(itHelp, sel)).toBe(52);
    expect(nextOn(itHelp, sel)).toBe(false);
    expect(stateOf(itHelp, setLeaves(sel, ['it-acc'], false))).toBe('off');
    expect(nextOn(itHelp, {})).toBe(true);
  });

  it('search keeps matches, their parents, and opens the way', () => {
    const { visible, open } = searchTree(SCOPE_SOURCES, 'vpn');
    expect(visible.has('net-vpn')).toBe(true);
    expect(visible.has('net')).toBe(true);
    expect(visible.has('kb')).toBe(true);
    expect(visible.has('it-acc')).toBe(false);
    expect(open.has('net')).toBe(true);
    expect(searchTree(SCOPE_SOURCES, 'zzz').visible.size).toBe(0);
  });
});
