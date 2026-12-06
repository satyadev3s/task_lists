import api, { USE_MOCK_FALLBACK } from './api';
import { INITIAL_USER } from '../utils/mockData';

const TOKEN_KEY = 'taskflow_token';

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
      return { user: data.user, token };
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      const user = { ...INITIAL_USER, id: `usr_${Date.now()}`, name, email };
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
      return { user: data.user, token };
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      const token = `mock_jwt_${Date.now()}`;
      localStorage.setItem(TOKEN_KEY, token);
      return { user: { ...INITIAL_USER, email }, token };
    }
  },

  async getMe() {
    try {
      const response = await api.get('/auth/me');
      const data = unwrap(response);
      return { user: data.user || data };
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      return { user: INITIAL_USER };
    }
  },

  async updateProfile(updates) {
    const response = await api.patch('/users/profile', updates);
    const data = unwrap(response);
    return { user: data.user || data };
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
    }
  },
};
