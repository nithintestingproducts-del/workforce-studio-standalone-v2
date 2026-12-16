import { Icon, TextButton } from '@freshworks/dew-components';
import { Badge } from '../../../../components/ui';
import { hasServiceLogo, ServiceLogo } from '../../worker/page/marks';

/** One app: logo, name, what it does or unlocks, and Connect or Connected. */
export function AppRow({
  name,
  detail,
  logo,
  connected,
  busy = false,
  disabled = false,
  onConnect,
}: {
  name: string;
  /** What the app is for when connected, what it unlocks when not. */
  detail: string;
  /** Logo key; apps without a logo show their first letter. */
  logo?: string;
  connected: boolean;
  /** This row is running the connect flow. */
  busy?: boolean;
  /** Another row is connecting. */
  disabled?: boolean;
  onConnect: () => void;
}) {
  return (
    <div className="ovw-row">
      <span className="ovw-logo" aria-hidden="true">
        {logo && hasServiceLogo(logo) ? <ServiceLogo id={logo} size={28} /> : <b>{name.charAt(0)}</b>}
      </span>
      <div className="ovw-row-copy">
        <b>{name}</b>
        <span>{detail}</span>
      </div>
      {connected ? (
        <Badge tone="success">
          <Icon name="Check" size="sm" />
          Connected
        </Badge>
      ) : (
        <TextButton variant="primary" size="mini" type="button" disabled={disabled || busy} onClick={onConnect}>
          {busy ? 'Connecting…' : 'Connect'}
        </TextButton>
      )}
    </div>
  );
}
