import api, { USE_MOCK_FALLBACK } from './api';
import { INITIAL_USER } from '../utils/mockData';

const TOKEN_KEY = 'taskflow_token';
const REFRESH_TOKEN_KEY = 'taskflow_refresh_token';
const MOCK_USER_KEY = 'taskflow_mock_user';

function getStoredMockUser() {
  try {
    const raw = localStorage.getItem(MOCK_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveMockUser(user) {
  try {
    localStorage.setItem(MOCK_USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors
  }
  return user;
}

function unwrap(response) {
  return response.data?.data ?? response.data;
}

export const authService = {
  async register({ name, email, password }) {
    try {
      const response = await api.post('/auth/register', {
        name,
        email,
        password,
      });
      const data = unwrap(response);
      const token = data.accessToken || data.token;
      if (token) localStorage.setItem(TOKEN_KEY, token);
      if (data.refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
      }
      return { user: data.user, token };
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      const user = saveMockUser({
        ...INITIAL_USER,
        id: `usr_${Date.now()}`,
        name,
        email,
        role: 'Member',
        bio: '',
      });
      const token = `mock_jwt_${Date.now()}`;
      localStorage.setItem(TOKEN_KEY, token);
      return { user, token };
    }
  },

  async login({ email, password }) {
    try {
      const response = await api.post('/auth/login', { email, password });
      const data = unwrap(response);
      const token = data.accessToken || data.token;
      if (token) localStorage.setItem(TOKEN_KEY, token);
      if (data.refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
      }
      return { user: data.user, token };
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      const existing = getStoredMockUser();
      const user =
        existing && existing.email === email
          ? existing
          : saveMockUser({
              ...INITIAL_USER,
              id: `usr_${Date.now()}`,
              name: email.split('@')[0] || 'User',
              email,
              role: 'Member',
              bio: '',
            });
      const token = `mock_jwt_${Date.now()}`;
      localStorage.setItem(TOKEN_KEY, token);
      return { user, token };
    }
  },

  async getMe() {
    try {
      const response = await api.get('/auth/me');
      const data = unwrap(response);
      return { user: data.user || data };
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      return { user: getStoredMockUser() || INITIAL_USER };
    }
  },

  async updateProfile(updates) {
    try {
      const response = await api.patch('/users/profile', updates);
      const data = unwrap(response);
      return { user: data.user || data };
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      const current = getStoredMockUser() || INITIAL_USER;
      return { user: saveMockUser({ ...current, ...updates }) };
    }
  },

  async changePassword({ currentPassword, newPassword }) {
    const response = await api.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  },

  async forgotPassword(email) {
    const response = await api.post('/auth/forgot-password', { email });
    return unwrap(response);
  },

  async resetPassword({ token, password }) {
    const response = await api.post('/auth/reset-password', {
      token,
      password,
    });
    return response.data;
  },

  async verifyEmail({ email, otp }) {
    const response = await api.post('/auth/verify-email', { email, otp });
    return response.data;
  },

  async resendOtp(email) {
    const response = await api.post('/auth/resend-otp', { email });
    return response.data;
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local token even if server session already expired
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  },
};
