import { useState, useCallback } from 'react';
import { authApi } from '../services/api';
import { AuthContext } from './useAuth';
import { normalizeRole } from '../utils/roles';

function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function getInitialAuth() {
  const token = localStorage.getItem('token');
  if (!token) return { token: null, user: null };

  const payload = parseJwt(token);
  if (!payload) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return { token: null, user: null };
  }

  const currentTime = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < currentTime) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return { token: null, user: null };
  }

  const user = {
    username: payload.sub,
    role: normalizeRole(payload.role),
  };
  localStorage.setItem('user', JSON.stringify(user));
  return { token, user };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(getInitialAuth);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setAuth({ token: null, user: null });
  }, []);

  const login = async (username, password) => {
    const data = await authApi.login({ username, password });
    if (data && data.token) {
      localStorage.setItem('token', data.token);
      const payload = parseJwt(data.token);
      const userData = {
        username: payload?.sub || username,
        role: payload?.role || 'CUSTOMER',
      };
      localStorage.setItem('user', JSON.stringify(userData));
      setAuth({ token: data.token, user: userData });
      return userData;
    }
    throw new Error('No token returned from server');
  };

  const register = async (username, password, role = 'CUSTOMER', email = '') => {
    const payload = { username, password, role };
    if (email && email.trim()) {
      payload.email = email.trim();
    }
    const savedUser = await authApi.register(payload);
    return savedUser;
  };

  const value = {
    token: auth.token,
    user: auth.user,
    isAuthenticated: !!auth.token && !!auth.user,
    loading: false,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}


