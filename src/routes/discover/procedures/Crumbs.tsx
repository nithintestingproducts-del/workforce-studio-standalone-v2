import { useLocation, useNavigate } from 'react-router-dom';
import { Breadcrumb } from '@freshworks/dew-components';
import { crumbsFor } from '../fs/breadcrumb';
import { useEnvironment } from '../fs/fsEnv';

/**
 * The trail above a full-page screen. Inside Freshservice the top bar already draws it, so this draws nothing there; on its own the page
 * draws the same trail, every level a real link, so there is always a way back.
 */
export function Crumbs() {
  const [env] = useEnvironment();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  if (env === 'freshservice') return null;
  const { items } = crumbsFor(pathname, search);
  const last = items.length - 1;
  return (
    <nav className="pr-crumbs" aria-label="Where you are">
      <Breadcrumb
        ariaLabel="Where you are"
        items={items.map((item, index) => ({
          label: item.label,
          ...(index === last ? null : { href: item.to, onClick: (event: React.MouseEvent) => { if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigate(item.to); } }),
        }))}
      />
    </nav>
  );
}
