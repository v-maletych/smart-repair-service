import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { RequireRole } from './auth/RequireRole';
import { useAuth } from './auth/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { RequestsPage } from './pages/RequestsPage';
import { RequestDetailPage } from './pages/RequestDetailPage';
import { NewRequestPage } from './pages/NewRequestPage';
import { DevicesPage } from './pages/DevicesPage';
import { DeviceDetailPage } from './pages/DeviceDetailPage';
import { PartsPage } from './pages/PartsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { ProfilePage } from './pages/ProfilePage';
import { NotificationsPage } from './pages/NotificationsPage';

function Home() {
  const { user } = useAuth();
  return user?.role === 'CLIENT' ? <Navigate to="/requests" replace /> : <DashboardPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<RequireRole><Layout /></RequireRole>}>
        <Route index element={<Home />} />
        <Route path="requests" element={<RequestsPage />} />
        <Route path="requests/new" element={<RequireRole roles={['CLIENT']}><NewRequestPage /></RequireRole>} />
        <Route path="requests/:id" element={<RequestDetailPage />} />
        <Route path="devices" element={<RequireRole roles={['CLIENT']}><DevicesPage /></RequireRole>} />
        <Route path="devices/:id" element={<DeviceDetailPage />} />
        <Route path="parts" element={<RequireRole roles={['TECHNICIAN', 'ADMIN']}><PartsPage /></RequireRole>} />
        <Route path="analytics" element={<RequireRole roles={['TECHNICIAN', 'ADMIN']}><AnalyticsPage /></RequireRole>} />
        <Route path="admin/users" element={<RequireRole roles={['ADMIN']}><AdminUsersPage /></RequireRole>} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
