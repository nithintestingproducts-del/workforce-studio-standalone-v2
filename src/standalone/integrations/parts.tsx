import type { ReactNode } from 'react';
import { IconButton, Menu, Tag, TextButton } from '@freshworks/dew-components';
import { AppMark } from '../../routes/discover/jobs/AppMark';
import { DIGIT_NAME, GROUPS, toolTotal, type DigitKey, type Integration } from './data';
import { HELP_CENTER_COUNT, isConnected, type Status } from './store';

export const Check = () => <svg width="10" height="10" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

const list = (items: string[]) => items.join(', ');

/** "Unlocks Ticket Resolver: Reset password, Unlock account", or "Used by 2 Digits: ..." once connected. One line; long lists collapse. */
export function digitsLine(app: Integration, connected: boolean): string {
  const entries = Object.entries(app.skills) as [DigitKey, string[]][];
  if (!entries.length) return connected ? 'Not used by any Digit yet' : 'Not used by any Digit yet';
  const verb = connected ? 'Used by' : 'Unlocks';
  if (entries.length === 1) {
    const [d, s] = entries[0]!;
    return `${verb} ${DIGIT_NAME[d]}: ${list(s)}`;
  }
  const skills = entries.flatMap(([, s]) => s);
  const unique = [...new Set(skills)];
  const shown = unique.slice(0, 2);
  const more = unique.length - shown.length;
  return `${verb} ${entries.length} Digits: ${list(shown)}${more > 0 ? `, +${more}` : ''}`;
}

/** The count badge: tools, or the knowledge source's own unit. */
export function countBadge(app: Integration): string | null {
  if (app.flow === 'request') return null;
  if (app.id === 'helpcenter') return `${HELP_CENTER_COUNT} articles`;
  if (app.unit && app.count) return `${app.count} ${app.unit}`;
  const n = toolTotal(app);
  return n ? `${n} ${n === 1 ? 'tool' : 'tools'}` : null;
}

export const groupLabel = (app: Integration) => GROUPS.find((g) => g.id === app.group)!.label;

export type CardAction = { label: string; onClick: () => void; primary?: boolean; disabled?: boolean } | null;

/** One card pattern on every tab, Studio's own (tl-card): mark and state, name, one line, the Digits line, then the button and the count. */
export function IntegrationCard({ app, status, line, action, extra, showGroup, recommended, onOpen, onMenu }: {
  app: Integration;
  status: Status;
  line: string;
  action: CardAction;
  extra?: ReactNode;
  showGroup?: boolean;
  recommended?: boolean;
  onOpen: () => void;
  onMenu?: (value: 'signin' | 'disconnect') => void;
}) {
  const connected = isConnected(status);
  const badge = countBadge(app);
  const menu = connected && onMenu && app.group !== 'custom';
  const tag = status === 'attention' ? <Tag variant="yellow">Needs attention</Tag>
    : status === 'syncing' ? <Tag variant="blue">Syncing…</Tag>
    : status === 'failed' ? <Tag variant="red">Sync failed</Tag>
    : status === 'review' ? <Tag variant="yellow">Waiting for review</Tag>
    : status === 'fix' ? <Tag variant="red">Needs a fix</Tag>
    : status === 'blocked' ? <Tag variant="red">Blocked</Tag>
    : app.flow === 'request' ? <Tag variant="normal">On request</Tag>
    : recommended && !connected ? <Tag variant="blue">Recommended</Tag>
    : null;
  return (
    <li className={`tl-card ia-card${connected ? ' is-connected' : ''}`}>
      <button type="button" className="tl-card-open" onClick={onOpen}><span className="tl-sr">Open details for {app.name}</span></button>
      <span className="tl-card-body">
        <span className="tl-card-top">
          <span className="tl-card-mark"><AppMark app={app.name} /></span>
          <span className="tl-card-state">
            {status === 'connected' || status === 'approved' ? <span className="tl-conn" role="img" aria-label={`${app.name} is connected`}><Check /></span> : tag}
            {menu ? (
              <span className="tl-card-more">
                <Menu
                  options={[{ value: 'signin', label: 'Sign in again' }, { value: 'disconnect', label: 'Disconnect' }]}
                  onClick={(option) => onMenu!(option.value as 'signin' | 'disconnect')}
                  positioner={{ side: 'bottom', align: 'end', sideOffset: 4 }}
                  aria-label={`More for ${app.name}`}
                  slots={{ trigger: <IconButton size="mini" iconName="MoreVertical" aria-label={`More for ${app.name}`} /> }}
                />
              </span>
            ) : null}
          </span>
        </span>
        <span className="tl-card-name"><b>{app.name}</b></span>
        <small className="tl-card-about">{showGroup ? <><span className="ia-group">{groupLabel(app)}</span> · </> : null}{app.about}</small>
        <small className="ia-line">{line}</small>
        {extra}
      </span>
      <span className="tl-card-end">
        {action ? (
          <span className="tl-card-cta">
            <TextButton variant={action.primary ? 'primary' : 'secondary'} size="mini" type="button" disabled={action.disabled} aria-label={`${action.label}: ${app.name}`} onClick={action.onClick}>{action.label}</TextButton>
          </span>
        ) : null}
        {badge ? <Tag variant="normal">{badge}</Tag> : null}
      </span>
    </li>
  );
}
