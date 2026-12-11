import 'dotenv/config';
import app from './src/app.js';
import { connectDB } from './src/config/db.js';
import { ensureDatabaseBootstrapped } from './scripts/seed.js';

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  try {
    await ensureDatabaseBootstrapped();
  } catch (err) {
    console.warn('[Bootstrap] Avertissement seed initial :', err.message);
  }
  app.listen(PORT, () => {
    console.log(`[API] Oduc API démarrée sur http://localhost:${PORT}`);
  });
};

start();
