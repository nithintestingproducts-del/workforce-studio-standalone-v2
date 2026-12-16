import { Navigate, useLocation, useParams } from 'react-router-dom';

/** `/value/...` is the short link. It lands on the same path inside Discover, query kept. */
export default function ValueRedirect() {
  const { '*': rest = '' } = useParams();
  const { search } = useLocation();
  return <Navigate to={`/discover/value${rest ? `/${rest}` : ''}${search}`} replace />;
}
