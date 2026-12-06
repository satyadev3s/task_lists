import { createContext, useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    let active = true;
    async function initAuth() {
      const token = localStorage.getItem('taskflow_token');
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const data = await authService.getMe();
        if (active) {
          setUser(data.user || data);
        }
      } catch {
        localStorage.removeItem('taskflow_token');
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    initAuth();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    setAuthError(null);
    const data = await authService.login(credentials);
    if (data.token) {
      localStorage.setItem('taskflow_token', data.token);
    }
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    setAuthError(null);
    const data = await authService.register(payload);
    if (data.token) {
      localStorage.setItem('taskflow_token', data.token);
    }
    setUser(data.user);
    return data.user;
  }, []);

  const updateProfile = useCallback(async (updates) => {
    const data = await authService.updateProfile(updates);
    setUser(data.user);
    return data.user;
  }, []);

  const changePassword = useCallback(async (payload) => {
    return authService.changePassword(payload);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading,
        authError,
        login,
        register,
        updateProfile,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
