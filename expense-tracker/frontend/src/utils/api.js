// utils/api.js - Axios instance with CSRF double-submit cookie support
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Fetch and cache CSRF token
let csrfToken = null;

async function getCsrfToken() {
  if (csrfToken) return csrfToken;
  try {
    const { data } = await axios.get('/api/csrf-token', { withCredentials: true });
    csrfToken = data.csrf_token;
  } catch {
    csrfToken = null;
  }
  return csrfToken;
}

// Attach CSRF token to all state-mutating requests
api.interceptors.request.use(async (config) => {
  const safeMethods = ['get', 'head', 'options'];
  if (!safeMethods.includes(config.method?.toLowerCase())) {
    const token = await getCsrfToken();
    if (token) config.headers['x-csrf-token'] = token;
  }
  return config;
});

// Response interceptor – extract error messages; refresh CSRF on 403
api.interceptors.response.use(
  res => res,
  async err => {
    // If CSRF token expired/invalid, refresh and retry once
    if (err.response?.status === 403 && err.response?.data?.error?.includes('CSRF')) {
      csrfToken = null;
      const token = await getCsrfToken();
      if (token && err.config) {
        err.config.headers['x-csrf-token'] = token;
        return axios(err.config);
      }
    }
    const msg = err.response?.data?.error
      || err.response?.data?.errors?.[0]?.msg
      || err.message;
    return Promise.reject(new Error(msg));
  }
);

export default api;
