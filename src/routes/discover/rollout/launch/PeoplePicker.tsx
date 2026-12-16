import { useId, useRef, useState, type ClipboardEvent } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { FS_ACCOUNT_USERS, parseEmails, personIdForEmail, resolvePerson } from '../../../../lib/studio';
import { SidePanel } from './SidePicker';

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
/** Matches shown under the search at once. More people than this: keep typing to narrow it down. */
const MAX_RESULTS = 6;
const IS_EMAIL = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

/**
 * Choosing specific people, the way a person thinks of it: search a name or an email, add them, and see who you have added, one card each.
 * No list of everyone is shown up front. Paste a list of emails (a column from a sheet, a document, "Name <email>" lines) and everyone on
 * it is added at once. An address we don't know is added by email. Nothing changes until Select; Cancel leaves the list as it was.
 */
export function PeoplePicker({ title, reason, value, onSelect, onClose }: {
  title: string;
  reason: string;
  /** The people already chosen: a directory person's id, or an email address. */
  value: string[];
  onSelect: (ids: string[]) => void;
  onClose: () => void;
}) {
  const [added, setAdded] = useState<string[]>(value);
  const [q, setQ] = useState('');
  const [said, setSaid] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const id = useId();

  const needle = q.trim().toLowerCase();
  const found = needle ? FS_ACCOUNT_USERS.filter((user) => `${user.name} ${user.email} ${user.dept}`.toLowerCase().includes(needle)) : [];
  const matches = found.filter((user) => !added.includes(user.id));
  // A whole address that is not in the directory can still be added, by email.
  const typedEmail = IS_EMAIL.test(q.trim()) && !FS_ACCOUNT_USERS.some((user) => user.email === needle) ? needle : null;
  const chosen = added.map(resolvePerson);

  const refocus = () => search.current?.focus({ preventScroll: true });
  const add = (uid: string) => {
    setAdded((now) => (now.includes(uid) ? now : [...now, uid]));
    setQ('');
    setSaid(`${resolvePerson(uid).name} added.`);
    refocus();
  };
  const remove = (uid: string) => {
    setAdded((now) => now.filter((x) => x !== uid));
    setSaid(`${resolvePerson(uid).name} removed.`);
    refocus();
  };

  /** Add everyone on a pasted list. Tells the person what happened, so a long list is never a guess. */
  const addMany = (text: string) => {
    let emails = parseEmails(text);
    // Anything that looks like an address but isn't one is reported, never dropped quietly.
    let unread: string[] = text.split(/[\s,;<>]+/).filter((t) => t.includes('@') && !parseEmails(t).length);
    if (!emails.length) {
      // No addresses: maybe a list of names, one a line. Match each to the directory.
      const names = text.split(/[\n,;]+/).map((n) => n.trim()).filter(Boolean);
      const hits = names.map((n) => FS_ACCOUNT_USERS.find((user) => user.name.toLowerCase() === n.toLowerCase()));
      emails = hits.filter((u): u is (typeof FS_ACCOUNT_USERS)[number] => Boolean(u)).map((u) => u.email);
      unread = [...unread, ...names.filter((_, i) => !hits[i])];
    }
    const ids = emails.map(personIdForEmail);
    const fresh = ids.filter((uid) => !added.includes(uid));
    const outside = fresh.filter((uid) => !resolvePerson(uid).known).length;
    setAdded((now) => [...now, ...fresh.filter((uid) => !now.includes(uid))]);
    setQ('');
    const parts = [
      fresh.length ? `Added ${fresh.length} ${fresh.length === 1 ? 'person' : 'people'}.` : 'No one new to add.',
      ids.length > fresh.length ? `${ids.length - fresh.length} already on the list.` : '',
      outside ? `${outside} ${outside === 1 ? 'is' : 'are'} not in your directory, so ${outside === 1 ? 'it was' : 'they were'} added by email.` : '',
      unread.length ? `Couldn’t read ${unread.length}: ${unread.slice(0, 3).join(', ')}${unread.length > 3 ? '…' : ''}.` : '',
    ].filter(Boolean);
    setSaid(parts.join(' '));
    refocus();
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    // One address or one name pastes into the box like normal text. A list is added straight away.
    if (parseEmails(text).length >= 2 || (/[\n;]/.test(text.trim()) && text.trim().split(/[\n;,]+/).length >= 2)) { e.preventDefault(); addMany(text); }
  };

  return (
    <SidePanel title={title} reason={reason} onClose={onClose} focusRef={search} className="lc-people">
      {(close) => ({
        body: (
          <div className="lc-pp">
            <div className="lc-pp-find">
              <label className="lc-pick-search" htmlFor={`${id}-q`}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14a7 7 0 0 0 0 14M20 20l-3.5-3.5" /></svg>
                <span className="lc-sr">Add a person</span>
                <input
                  id={`${id}-q`} ref={search} type="search" autoComplete="off" placeholder="Search by name or email"
                  value={q} onChange={(e) => { setQ(e.target.value); setSaid(''); }} onPaste={onPaste}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    if (parseEmails(q).length >= 2) addMany(q);
                    else if (matches[0]) add(matches[0].id);
                    else if (typedEmail) add(personIdForEmail(typedEmail));
                  }}
                />
              </label>
              {said ? <p className="lc-pp-status" role="status">{said}</p> : null}
              {needle ? (
                matches.length || typedEmail ? (
                  <ul className="lc-pp-res" aria-label="Matching people">
                    {matches.slice(0, MAX_RESULTS).map((user) => (
                      <li key={user.id}>
                        <button type="button" className="lc-pp-hit" onClick={() => add(user.id)}>
                          <span className="lc-pick-av" aria-hidden="true">{initials(user.name)}</span>
                          <span className="lc-pick-t"><b>{user.name}</b><small>{user.email}</small></span>
                          <span className="lc-pp-add">Add</span>
                        </button>
                      </li>
                    ))}
                    {typedEmail && !added.includes(typedEmail) ? (
                      <li>
                        <button type="button" className="lc-pp-hit" onClick={() => add(personIdForEmail(typedEmail))}>
                          <span className="lc-pick-av" aria-hidden="true">@</span>
                          <span className="lc-pick-t"><b>{typedEmail}</b><small>Not in your directory. Add by email.</small></span>
                          <span className="lc-pp-add">Add</span>
                        </button>
                      </li>
                    ) : null}
                    {matches.length > MAX_RESULTS ? <li className="lc-pp-more">{matches.length - MAX_RESULTS} more. Keep typing to narrow it down.</li> : null}
                  </ul>
                ) : <p className="lc-pick-none">{found.length || (typedEmail && added.includes(typedEmail)) ? 'Already on the list.' : `No one matches “${q.trim()}”.`}</p>
              ) : null}
            </div>

            <section className="lc-pp-list" aria-label="People who get it first">
              <h3>{chosen.length ? `Added (${chosen.length})` : 'Added'}</h3>
              {chosen.length ? (
                <ul>
                  {chosen.map((user) => (
                    <li key={user.id} className="lc-pp-card">
                      <span className="lc-pick-av" aria-hidden="true">{initials(user.name)}</span>
                      <span className="lc-pick-t"><b>{user.name}{user.known ? null : <em>Not in directory</em>}</b><small>{user.email}</small></span>
                      <button type="button" className="lc-pp-x" aria-label={`Remove ${user.name}`} onClick={() => remove(user.id)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="lc-pp-empty">No one yet. Search above, or paste a list of emails.</p>}
            </section>
            <span className="lc-sr" aria-live="polite">{said}</span>
          </div>
        ),
        footer: (
          <>
            <span className="lc-pick-sp" />
            <TextButton variant="secondary" type="button" onClick={() => close()}>Cancel</TextButton>
            <TextButton variant="primary" type="button" disabled={added.length === 0} onClick={() => { const picked = added; close(() => onSelect(picked)); }}>Select</TextButton>
          </>
        ),
      })}
    </SidePanel>
  );
}
