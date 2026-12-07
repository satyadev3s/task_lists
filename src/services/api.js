import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api';

export const USE_MOCK_FALLBACK = import.meta.env.VITE_USE_MOCK === 'true';

if (
  import.meta.env.PROD &&
  /^(https?:\/\/)?(localhost|127\.0\.0\.1)/i.test(API_BASE_URL)
) {
  console.error(
    `[TaskFlow] VITE_API_URL is "${API_BASE_URL}" in a production build. ` +
      'API calls will fail from the deployed site. Set VITE_API_URL to your ' +
      'deployed backend URL (e.g. https://your-api.onrender.com/api) and redeploy.'
  );
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const REFRESH_TOKEN_KEY = 'taskflow_refresh_token';

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('taskflow_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let pendingQueue = [];

function processQueue(error, token = null) {
  pendingQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  pendingQueue = [];
}

api.interceptors.response.use(
  (response) => {
    const contentType = response.headers?.['content-type'] || '';
    if (contentType.includes('text/html') && typeof response.data === 'string') {
      return Promise.reject(
        new Error(
          `The API at ${API_BASE_URL} returned an HTML page instead of JSON. ` +
            'VITE_API_URL is probably wrong or the backend is not deployed.'
        )
      );
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    const isAuthRoute =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/register') ||
      originalRequest?.url?.includes('/auth/refresh-token');

    if (status === 401 && !originalRequest?._retry && !isAuthRoute) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshRes = await axios.post(
          `${API_BASE_URL}/auth/refresh-token`,
          { refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY) || undefined },
          { withCredentials: true }
        );
        const newToken =
          refreshRes.data?.data?.accessToken || refreshRes.data?.data?.token;
        const rotatedRefresh = refreshRes.data?.data?.refreshToken;
        if (rotatedRefresh) {
          localStorage.setItem(REFRESH_TOKEN_KEY, rotatedRefresh);
        }
        if (newToken) {
          localStorage.setItem('taskflow_token', newToken);
          processQueue(null, newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        processQueue(refreshError, null);
        localStorage.removeItem('taskflow_token');
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        if (
          typeof window !== 'undefined' &&
          !window.location.pathname.startsWith('/login')
        ) {
          window.location.assign('/login');
        }
      } finally {
        isRefreshing = false;
      }
    }

    let message = error.response?.data?.message;
    if (!message) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        message =
          `Cannot reach the API at ${API_BASE_URL}. Check that the backend ` +
          'is running, that VITE_API_URL is correct, and that CLIENT_URL on ' +
          "the backend matches this site's origin.";
      } else if (error.code === 'ECONNABORTED') {
        message =
          'The API took too long to respond. The server may be waking up - please try again.';
      } else {
        message = error.message || 'An unexpected network error occurred.';
      }
    }
    return Promise.reject(new Error(message));
  }
);

export default api;
