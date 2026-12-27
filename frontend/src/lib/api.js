import axios from 'axios';

function resolveApiBaseUrl() {
  const raw = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '/api';
  if (/\/api$/i.test(raw)) return raw;
  if (/^https?:\/\//i.test(raw)) return `${raw}/api`;
  return raw;
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 30000,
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
    const isTransient = !error.response || error.code === 'ECONNABORTED' || status >= 502;

    // Relance automatique pour les requêtes GET (réveil du serveur Render ou micro-coupure 4G)
    if (method === 'get' && isTransient) {
      config.__retryCount = (config.__retryCount || 0) + 1;
      if (config.__retryCount <= 3) {
        await sleep(1500 * config.__retryCount);
        return api(config);
      }
    }

    const message =
      error.response?.data?.message ||
      'Serveur momentanément indisponible ou connexion instable. Veuillez réessayer.';
    return Promise.reject(new Error(message));
  }
);

export default api;
