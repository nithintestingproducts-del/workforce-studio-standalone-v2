import { Navigate, useLocation, useParams } from 'react-router-dom';
import { isEconomicsWorker } from './paths';

/** Old tab links (`/discover/economics/crew`, `/discover/economics/resolver`) go to the new pages, period kept. */
export default function LegacyEconomicsRedirect() {
  const { tab } = useParams();
  const { search } = useLocation();
  return <Navigate to={`/discover/economics${isEconomicsWorker(tab) ? `/workers/${tab}` : ''}${search}`} replace />;
}
