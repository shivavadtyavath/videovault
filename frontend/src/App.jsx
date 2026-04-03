import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import UploadPage from './pages/UploadPage';
import WatchPage from './pages/WatchPage';
import AdminPage from './pages/AdminPage';
import Spinner from './components/ui/Spinner';

// Protect routes — redirect to login if not authenticated
const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-gray-950 flex items-center justify-center"><Spinner size="lg" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

// Layout wrapper with Navbar for authenticated pages
const AppLayout = ({ children }) => (
  <div className="min-h-screen bg-gray-950">
    <Navbar />
    {children}
  </div>
);

const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route
      path="/dashboard"
      element={
        <PrivateRoute>
          <SocketProvider>
            <AppLayout><DashboardPage /></AppLayout>
          </SocketProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/upload"
      element={
        <PrivateRoute roles={['editor', 'admin']}>
          <SocketProvider>
            <AppLayout><UploadPage /></AppLayout>
          </SocketProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/watch/:id"
      element={
        <PrivateRoute>
          <SocketProvider>
            <AppLayout><WatchPage /></AppLayout>
          </SocketProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/admin"
      element={
        <PrivateRoute roles={['admin']}>
          <SocketProvider>
            <AppLayout><AdminPage /></AppLayout>
          </SocketProvider>
        </PrivateRoute>
      }
    />
    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

const App = () => (
  <AuthProvider>
    <AppRoutes />
  </AuthProvider>
);

export default App;
