import 'dotenv/config';
import app from './src/app.js';
import { connectDB } from './src/config/db.js';
import { ensureDatabaseBootstrapped } from './scripts/seed.js';

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[API] Oduc API démarrée sur le port ${PORT}`);
  });

  // Render Load Balancer garde les connexions HTTP ouvertes ~60s ;
  // un keepAliveTimeout > 60s évite les 502 / ECONNRESET intermittents.
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  // Exécuter le bootstrap initial en arrière-plan pour ne pas bloquer le health check Render.
  ensureDatabaseBootstrapped().catch((err) => {
    console.warn('[Bootstrap] Avertissement seed initial :', err.message);
  });
};

start();
