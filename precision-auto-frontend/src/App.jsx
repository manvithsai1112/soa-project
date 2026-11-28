import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import Layout from './components/Layout';

import Login from './pages/Login';
import Dashboard from './Dashboard';
import Booking from './Booking';
import MyBookings from './pages/MyBookings';
import ServiceHistory from './pages/ServiceHistory';
import Invoices from './pages/Invoices';
import AdminUsers from './pages/AdminUsers';
import { useAuth } from './context/useAuth';

function AdminOnly({ children }) {
  const { user } = useAuth();
  return user?.role === 'ADMIN' ? children : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Route */}
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <Login />
              </PublicOnlyRoute>
            }
          />

          {/* Protected Application Routes wrapped with Layout */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="book" element={<Booking />} />
            <Route path="bookings" element={<MyBookings />} />
            <Route path="records" element={<ServiceHistory />} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="admin/users" element={<AdminOnly><AdminUsers /></AdminOnly>} />
          </Route>

          {/* Fallback Catch-all Route */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}