import { Icon, TextButton } from '@freshworks/dew-components';

/** Amber banner for a connection that needs attention. Names what still works and what does not. */
export function AttentionBanner({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="ovw-banner" role="status">
      <Icon name="Actions/Warning" size="md" />
      <div className="ovw-banner-copy">
        <b>{title}</b>
        <span>{message}</span>
      </div>
      <TextButton variant="secondary" size="mini" type="button" onClick={onAction}>
        {actionLabel}
      </TextButton>
    </div>
  );
}
