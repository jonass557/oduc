import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/ApiResponse.js';
import { getDbStatus } from '../config/db.js';

const startedAt = Date.now();
const service = {
  name: 'Oduc API',
  version: '0.1.0',
};

export const getHealth = asyncHandler(async (req, res) => {
  const db = getDbStatus();
  ok(res, {
    status: 'ok',
    service,
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
    database: db,
  }, 'API opérationnelle');
});

export default getHealth;