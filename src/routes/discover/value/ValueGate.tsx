import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../../components/ui';
import { useCanViewValue } from '../../../lib/roi/access';

/** Value is for admins and finance viewers. Everyone else sees one calm message. */
export function ValueGate({ children }: { children: ReactNode }) {
  const allowed = useCanViewValue();
  if (allowed) return <>{children}</>;
  return (
    <EmptyState
      title="You don't have access to Value"
      body="Ask an admin to give you access."
      action={<Link to="/discover/overview">Back to Overview</Link>}
    />
  );
}
