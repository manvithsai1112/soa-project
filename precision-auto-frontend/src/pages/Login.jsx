import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import './Login.css';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectPath =
    location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (mode === 'login') {
        await login(username, password);
        navigate(redirectPath, { replace: true });
      } else {
        await register(username, password, 'CUSTOMER', email);

        setSuccess(
          'Account created successfully! Signing in...'
        );

        setTimeout(async () => {
          try {
            await login(username, password);
            navigate(redirectPath, { replace: true });
          } catch {
            setMode('login');
            setSuccess(
              'Registration complete. Please enter your credentials.'
            );
          }
        }, 800);
      }
    } catch (err) {
      console.error('Auth error:', err);

      if (err.response?.data) {
        const data = err.response.data;

        setError(
          typeof data === 'string'
            ? data
            : data.message || 'Authentication failed'
        );
      } else if (err.message) {
        setError(err.message);
      } else {
        setError(
          'Cannot connect to PrecisionAuto API Gateway'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (userVal, passVal) => {
    setUsername(userVal);
    setPassword(passVal);
    setError('');
  };

  return (
    <div className="login-page">

      {/* =========================================================
          LEFT HERO
          ========================================================= */}

      <section className="login-hero">

        {/* BRAND */}

        <div className="hero-brand">
          <span className="logo-car">🚗</span>

          <span>
            Precision<span>Auto</span>
          </span>
        </div>


        {/* HERO CONTENT */}

        <div className="hero-content">

          <div className="hero-badge">
            Next-Gen Automotive Cloud
          </div>


          <h1 className="hero-title">
            Precision Care For Your Vehicle
          </h1>


          <p className="hero-description">
            Experience frictionless vehicle service management
            with synchronized service bays, real-time job queues,
            automated vehicle history records, and itemized billing.
          </p>


          {/* =====================================================
              ANIMATED CAR REPAIR SCENE
              ===================================================== */}

         <div className="repair-animation">
  <img
    src="/repair-scene.png"
    alt="Mechanic servicing car"
    className="repair-scene-image"
  />

  <div className="repair-status">
    <span className="repair-status-dot"></span>
    Vehicle inspection in progress
  </div>
</div>

        </div>


        {/* FOOTER */}

        <div className="hero-footer">

          <span>
            API Gateway (Port 8080)
          </span>

          <span>•</span>

          <span>
            Microservices Cloud
          </span>

          <span>•</span>

          <span>
            Eureka Discovery
          </span>

        </div>

      </section>


      {/* =========================================================
          RIGHT LOGIN PANEL
          ========================================================= */}

      <section className="login-panel">

        <div className="login-card">

          <div className="card-header">

            <h2>
              {mode === 'login'
                ? 'Welcome Back'
                : 'Create Account'}
            </h2>

            <p>
              {mode === 'login'
                ? 'Sign in to access your PrecisionAuto dashboard'
                : 'Join PrecisionAuto for premium vehicle care'}
            </p>

          </div>


          {/* TABS */}

          <div className="auth-tabs">

            <button
              type="button"
              className={`auth-tab ${
                mode === 'login' ? 'active' : ''
              }`}
              onClick={() => {
                setMode('login');
                setError('');
                setSuccess('');
              }}
            >
              Sign In
            </button>

            <button
              type="button"
              className={`auth-tab ${
                mode === 'register' ? 'active' : ''
              }`}
              onClick={() => {
                setMode('register');
                setError('');
                setSuccess('');
              }}
            >
              Register
            </button>

          </div>


          {/* ERROR */}

          {error && (
            <div className="auth-alert error">
              <span>⚠️</span>
              {error}
            </div>
          )}


          {/* SUCCESS */}

          {success && (
            <div className="auth-alert success">
              <span>✓</span>
              {success}
            </div>
          )}


          {/* FORM */}

          <form
            className="auth-form"
            onSubmit={handleSubmit}
          >

            <div className="form-group">

              <label htmlFor="username">
                Username
              </label>

              <div className="input-wrapper">

                <span className="input-icon">
                  👤
                </span>

                <input
                  id="username"
                  className="auth-input"
                  type="text"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value)
                  }
                  required
                  autoFocus
                />

              </div>

            </div>


            {mode === 'register' && (
              <div className="form-group">

                <label htmlFor="email">
                  Email Address (for service notifications)
                </label>

                <div className="input-wrapper">

                  <span className="input-icon">
                    ✉️
                  </span>

                  <input
                    id="email"
                    className="auth-input"
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                    required
                  />

                </div>

              </div>
            )}

            <div className="form-group">

              <label htmlFor="password">
                Password
              </label>

              <div className="input-wrapper">

                <span className="input-icon">
                  🔒
                </span>

                <input
                  id="password"
                  className="auth-input"
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  required
                />

              </div>

            </div>


            {mode === 'register' && (
              <p className="registration-role-note">
                New registrations start with Customer access. An administrator assigns staff roles securely.
              </p>
            )}


            <button
              type="submit"
              className="btn submit-btn"
              disabled={loading}
            >
              {loading
                ? mode === 'login'
                  ? 'Signing in…'
                  : 'Registering…'
                : mode === 'login'
                  ? 'Sign In →'
                  : 'Create Account →'}
            </button>

          </form>


          {/* DEMO LOGIN */}

          <div className="demo-helper">

            <span className="demo-helper-title">
              Quick Demo Login:
            </span>

            <div className="demo-buttons">

              <button
                type="button"
                className="demo-btn"
                onClick={() =>
                  fillDemo('customer', 'password123')
                }
              >
                👤 Customer
              </button>

              <button
                type="button"
                className="demo-btn"
                onClick={() =>
                  fillDemo('technician', 'password123')
                }
              >
                🔧 Technician
              </button>

            </div>

          </div>

        </div>

      </section>

    </div>
  );
}