const base = 'http://localhost:5000/api';
const r = async (label, url, opts = {}) => {
  const res = await fetch(base + url, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  console.log(`[${res.status}] ${label} ${url} ->`, JSON.stringify(body).slice(0, 160));
  return { res, body };
};

const email = `test${Date.now()}@oduc.com`;

let auth = await r('health', '/health');

let reg = await r('register', '/auth/register', {
  method: 'POST',
  body: JSON.stringify({ firstName: 'Test', lastName: 'User', email, password: 'secret123', phone: '0700000000' }),
});
const token = reg.body?.data?.token;

auth = { headers: { Authorization: `Bearer ${token}` } };
await r('me', '/auth/me', auth);
await r('logout', '/auth/logout', { method: 'POST', ...auth });
await r('me(après logout)', '/auth/me', auth);

await r('contact POST', '/contact', {
  method: 'POST',
  body: JSON.stringify({ name: 'Client', email, subject: 'Devis', message: 'Je souhaite un devis pour un site web complet.' }),
});

await r('login', '/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password: 'secret123' }),
});

const adminReg = await r('register admin', '/auth/register', {
  method: 'POST',
  body: JSON.stringify({ firstName: 'Admin', lastName: 'Main', email: `admin${Date.now()}@oduc.com`, password: 'secret123' }),
});
const adminToken = adminReg.body?.data?.token;
const adminAuth = { headers: { Authorization: `Bearer ${adminToken}` } };

await r('users (admin)', '/auth/users', adminAuth);
await r('users (no auth)', '/auth/users');
await r('contact list (admin)', '/contact', adminAuth);
await r('services list', '/services');
await r('categories list', '/categories');
await r('products list', '/products');
await r('orders list (admin)', '/orders', adminAuth);
await r('stats (admin)', '/orders/stats', adminAuth);

console.log('\nDONE');
process.exit(0);