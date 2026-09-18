import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  redirectTo?: string;
}

function ProtectedRoute({
  children,
  redirectTo = '/',
}: Props): JSX.Element {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Сохраняем, куда хотели попасть, чтобы вернуться после логина
    return (
      <Navigate
        to={redirectTo}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <>{children}</>;
}

export default ProtectedRoute;