import axios from 'axios';

const stripTrailingSlash = (value) => String(value || '').trim().replace(/\/+$/, '');

function normalizeApiUrl(raw) {
  if (!raw) return '';
  if (/\/api$/i.test(raw)) return raw;
  if (/^https?:\/\//i.test(raw)) return `${raw}/api`;
  return raw;
}

const ENV_API_URL = normalizeApiUrl(stripTrailingSlash(import.meta.env.VITE_API_URL));

export const isVercelHosted = () =>
  typeof window !== 'undefined' && /\.vercel\.app$/i.test(window.location.hostname);

function resolveApiBaseUrl() {
  // Sur Vercel (*.vercel.app), passer par le proxy same-origin (/api -> vercel.json)
  // évite les coupures TCP/TLS directes vers *.onrender.com observées sur certains réseaux mobiles.
  if (isVercelHosted()) return '/api';
  return ENV_API_URL || '/api';
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 45000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('oduc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type'];
  }
  return config;
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config || {};
    const method = String(config.method || 'get').toLowerCase();
    const status = error.response?.status;
    const isExplicitOffline =
      status === 503 &&
      (error.response?.data?.siteOffline === true ||
        error.response?.headers?.['x-oduc-offline'] === '1');

    if (isExplicitOffline) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('oduc:site-offline'));
      }
      return Promise.reject(new Error(''));
    }

    const isTransient = !error.response || error.code === 'ECONNABORTED' || status >= 502;

    if (method === 'get' && isTransient) {
      config.__retryCount = (config.__retryCount || 0) + 1;
      if (config.__retryCount <= 3) {
        await sleep(1200 * config.__retryCount);
        return api(config);
      }

      if (
        !config.__triedDirectFallback &&
        ENV_API_URL &&
        stripTrailingSlash(config.baseURL) !== ENV_API_URL
      ) {
        config.__triedDirectFallback = true;
        config.baseURL = ENV_API_URL;
        return api(config);
      }
    }

    let errorMessage = error.response?.data?.message;
    if (!errorMessage && error.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed?.message) errorMessage = parsed.message;
      } catch {
        // Ignore invalid JSON blob
      }
    }

    const message =
      errorMessage ||
      'Serveur momentanément indisponible ou connexion instable. Veuillez réessayer.';
    return Promise.reject(new Error(message));
  }
);

export default api;
