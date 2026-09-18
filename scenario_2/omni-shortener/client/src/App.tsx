import { Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing/Landing';
import Dashboard from './pages/Dashboard/Dashboard';
import LinkDetails from './pages/LinkDetails/LinkDetails';
import NotFound from './pages/NotFound/NotFound';
import ProtectedRoute from './auth/ProtectedRoute';
import './App.css';

function App(): JSX.Element {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/link/:id"
        element={
          <ProtectedRoute>
            <LinkDetails />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;