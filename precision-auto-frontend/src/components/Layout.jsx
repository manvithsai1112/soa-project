import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import './Layout.css';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isStaff = ['TECHNICIAN', 'SERVICE_ADVISOR', 'ADMIN'].includes(user?.role);
  const isAdmin = user?.role === 'ADMIN';

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    ...(!isStaff ? [{ to: '/book', label: 'Book Service', icon: '⚡' }] : []),
    { to: '/bookings', label: isStaff ? 'Service Queue' : 'My Bookings', icon: '📅' },
    { to: '/records', label: isStaff ? 'Service Records' : 'Service History', icon: '🔧' },
    { to: '/invoices', label: isStaff ? 'Billing' : 'Invoices', icon: '🧾' },
    ...(isAdmin ? [{ to: '/admin/users', label: 'User Management', icon: '🛡️' }] : []),
  ];

  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="header-container">
          <NavLink to="/dashboard" className="brand-link">
            <span className="brand-icon">🚗</span>
            <span>Precision<span className="brand-highlight">Auto</span></span>
          </NavLink>

          <nav className="nav-links">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `nav-item ${isActive ? 'active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            {user && (
              <div className="user-profile">
                <div className="user-avatar">
                  {user.username ? user.username.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="user-details">
                  <span className="username">{user.username}</span>
                  <span className={`role-pill ${user.role?.toLowerCase()}`}>
                    {user.role}
                  </span>
                </div>
              </div>
            )}

            <button
              className="logout-btn"
              onClick={handleLogout}
              title="Sign out of PrecisionAuto"
            >
              Sign Out
            </button>

            <button
              className="mobile-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="mobile-drawer">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `mobile-nav-item ${isActive ? 'active' : ''}`
                }
              >
                <span>{item.icon}</span> {item.label}
              </NavLink>
            ))}

            <div className="mobile-user-row">
              {user && (
                <div className="user-details">
                  <span className="username">{user.username}</span>
                  <span className={`role-pill ${user.role?.toLowerCase()}`}>
                    {user.role}
                  </span>
                </div>
              )}
              <button
                className="btn btn-sm btn-danger"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
              >
                Sign Out
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="layout-content">
        <Outlet />
      </main>

      <footer className="app-footer">
        <div className="footer-container">
          <div>
            © {new Date().getFullYear()} PrecisionAuto Care Systems. All rights reserved.
          </div>
          <div className="footer-status">
            <span className="status-dot" />
            <span>API Gateway (Port 8080) Connected</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
