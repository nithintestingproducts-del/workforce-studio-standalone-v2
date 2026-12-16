import type { Rec, RecSource } from './kcRecs';

/*
  Edit content for an article that lives in an app we cannot edit in place (Confluence, Google Drive, SharePoint). The base product shows a
  Freshservice article's edits inside the article, so those cards still go there. For an external document the changes are shown in Studio:
  one card per change, with the text to add, remove or edit, and the reasoning behind it. Example content.
*/

export type ChangeKind = 'add' | 'remove' | 'edit';
export type RecChange = { id: string; kind: ChangeKind; text: string; reason: string; tickets: number };

export const CHANGE_LABEL: Record<ChangeKind, string> = { add: 'Suggested addition', remove: 'Suggested removal', edit: 'Suggested edit' };

/** Articles that live outside Freshservice, by title: where, and the changes to make. */
export const EXTERNAL_EDITS: Record<string, { source: Exclude<RecSource, 'Freshservice'>; changes: RecChange[] }> = {
  'Troubleshooting Network Connectivity Issues in Office Bays': {
    source: 'Confluence',
    changes: [
      { id: 'c1', kind: 'remove', tickets: 14, text: 'Step 3. Move closer to the access point. If your signal bars are low, move within 10 metres of the nearest access point and try again.', reason: 'None of the 14 tickets came down to range. Agents never asked anyone to move.' },
      { id: 'c2', kind: 'remove', tickets: 12, text: 'Step 5. Check your network adapter. Open Device Manager, find your network adapter and make sure it says “working properly”.', reason: 'It isn’t what agents fixed. The adapter was fine in every one of these tickets.' },
      { id: 'c3', kind: 'add', tickets: 9, text: 'On a Mac, open System Settings, choose Network, select Wi-Fi, then Details and Hardware. If the driver shows as “Not installed”, choose Reinstall driver and restart your Mac.', reason: 'Agents kept writing this path into tickets by hand, so it belongs in the article.' },
      { id: 'c4', kind: 'add', tickets: 7, text: 'Check for interference. Move away from microwaves, cordless phones and Bluetooth speakers, and switch to the 5 GHz network if your office has one.', reason: 'These checks aren’t in the article today, and agents used them to fix tickets.' },
      { id: 'c5', kind: 'edit', tickets: 14, text: 'Use these steps if your office bay has no network, or a slow one.', reason: 'The introduction is four sentences long and people skip it. One sentence says the same.' },
      { id: 'c6', kind: 'edit', tickets: 14, text: 'Add a heading to each group of steps: Check your connection, Check your device, Check the surroundings.', reason: 'People lost their place in the long list. Headings make it quick to scan.' },
    ],
  },
};

/** An edit to an article outside Freshservice: it is reviewed in Studio, not in the base product. */
export const isExternalEdit = (rec: Pick<Rec, 'kind' | 'source'>) => rec.kind === 'edit' && rec.source !== 'Freshservice';
