import { Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './pages/AuthPage/AuthPage';
import DashboardLayout from './layouts/DashboardLayout/DashboardLayout';
import OverviewPage from './pages/OverviewPage/OverviewPage';
import LinksRegistryPage from './pages/LinksRegistryPage/LinksRegistryPage';
import LinkDetailPage from './pages/LinkDetailPage/LinkDetailPage';
import CampaignsPage from './pages/CampaignsPage/CampaignsPage';
import ProfilePage from './pages/ProfilePage/ProfilePage';
import LandingPage from './pages/LandingPage/LandingPage';
import { useAuth } from './contexts/AuthContext';
import './App.scss';

// Защищённый маршрут — редирект на /auth если не авторизован
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="links" element={<LinksRegistryPage />} />
        <Route path="links/:id" element={<LinkDetailPage />} />
        <Route path="campaigns" element={<CampaignsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
    </Routes>
  );
}

export default App;
