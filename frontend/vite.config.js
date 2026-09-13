import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  // Charge aussi les variables sans préfixe (ex. VITE_API_TARGET depuis .env)
  const env = loadEnv(mode, process.cwd(), '');

  /**
   * Cible du serveur API en développement. Surchargeable via `VITE_API_TARGET`
   * (variable d'environnement ou ligne dans frontend/.env) — utile quand le
   * port 5000 est déjà occupé par une autre application locale.
   * Sans effet en production : Vercel sert les fichiers statiques et le
   * frontend appelle directement VITE_API_URL.
   */
  const API_TARGET = env.VITE_API_TARGET || 'http://localhost:5000';

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: API_TARGET,
          changeOrigin: true,
        },
        '/uploads': {
          target: API_TARGET,
          changeOrigin: true,
        },
      },
    },
    preview: {
      port: 4173,
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  };
});
