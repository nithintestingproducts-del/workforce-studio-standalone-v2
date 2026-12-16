import { Icon } from '@freshworks/dew-components';
import type { FixType } from './prd';

/** One Dew icon per fix type. A new fix type only needs one more entry here. */
const NAME: Record<FixType, string> = { workflow: 'Route', connection: 'ConnectChannels', skill: 'Ai', article: 'Article' };

export function FixIcon({ type }: { type: FixType }) {
  return (
    <span className="dsc-fixtype-icon" aria-hidden="true">
      <Icon name={NAME[type] as never} size="md" color="currentColor" />
    </span>
  );
}
