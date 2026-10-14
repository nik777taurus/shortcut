import { Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './pages/AuthPage/AuthPage';
import DashboardLayout from './layouts/DashboardLayout/DashboardLayout';
import OverviewPage from './pages/OverviewPage/OverviewPage';
import ShortLinksStubPage from './pages/ShortLinksStubPage/ShortLinksStubPage';
import LinkDetailPage from './pages/LinkDetailPage/LinkDetailPage';
import CampaignsPage from './pages/CampaignsPage/CampaignsPage';
import CampaignDetailPage from './pages/CampaignDetailPage/CampaignDetailPage';
import AddCampaignLinkPage from './pages/AddCampaignLinkPage/AddCampaignLinkPage';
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
        <Route index element={<Navigate to="/dashboard/campaigns" replace />} />
        <Route path="campaigns" element={<CampaignsPage />} />
        <Route path="campaigns/:id" element={<CampaignDetailPage />} />
        <Route
          path="campaigns/:id/add-link"
          element={<AddCampaignLinkPage />}
        />
        <Route
          path="campaigns/:id/edit-link/:linkId"
          element={<AddCampaignLinkPage />}
        />
        <Route path="overview" element={<OverviewPage />} />
        <Route path="links" element={<ShortLinksStubPage />} />
        <Route path="links/:id" element={<LinkDetailPage />} />
      </Route>
    </Routes>
  );
}

export default App;
