import { Icon } from '@freshworks/dew-components';
import type { Nhi } from '../../lib/studio';
import './nhi.css';

/*
  The access check before go live, in one line: the identity is in place and can reach what it needs. It is worked out
  from the identity itself, never blocks a deploy, and links to the admin app, the only place anything about it changes.
*/
export function IdentityCheck({ nhi }: { nhi: Nhi }) {
  return (
    <span className="nhi-check">
      <Icon name="CircleCheck" size="sm" color="currentColor" />
      <span>
        <b>Identity ready.</b> <code>{nhi.role}</code> can reach Freshservice in the {nhi.workspace} workspace.
        {nhi.readOnly ? ' It only reads, so nothing it does can change a record.' : ''}
        {' '}<a href={nhi.href} target="_blank" rel="noopener noreferrer">View identity ↗</a>
      </span>
    </span>
  );
}
