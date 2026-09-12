import { startDb, stopDb } from './testDb.js';
import User from '../src/models/User.model.js';
import Category from '../src/models/Category.model.js';
import Service from '../src/models/Service.model.js';
import Product from '../src/models/Product.model.js';
import Order from '../src/models/Order.model.js';

const assert = (cond, msg) => {
  if (!cond) {
    console.error(`\u2717 ${msg}`);
    process.exitCode = 1;
  } else {
    console.log(`\u2713 ${msg}`);
  }
};

const run = async () => {
  await startDb();
  console.log('MongoDB mémoire démarrée');

  const user = await User.create({
    firstName: 'Admin',
    lastName: 'Oduc',
    email: 'admin@oduc.com',
    password: 'secret123',
    role: 'admin',
  });
  assert((await User.findOne({ email: 'admin@oduc.com' })).password !== 'secret123', 'mot de passe hashé');
  assert(await user.comparePassword('secret123'), 'comparePassword fonctionne');

  const client = await User.create({
    firstName: 'Jean',
    lastName: 'Kouassi',
    email: 'jean@email.com',
    password: 'secret123',
  });
  assert(client.role === 'user', 'rôle user par défaut');

  const cat = await Category.create({ name: 'Informatique' });
  assert(cat.slug === 'informatique', `slug généré: ${cat.slug}`);

  const service = await Service.create({ name: 'Développement Web', description: 'Création de sites web sur mesure.' });
  assert(service.slug === 'developpement-web', `slug service: ${service.slug}`);

  const product = await Product.create({
    name: 'Clavier mécanique',
    description: 'Clavier mécanique de qualité professionnelle.',
    category: cat._id,
    price: 25000,
    stock: 10,
  });
  assert(product.slug === 'clavier-mecanique', `slug produit: ${product.slug}`);

  const order = await Order.create({
    orderNumber: 'OD-20260101-0001',
    user: client._id,
    customer: {
      fullName: 'Jean Kouassi',
      email: 'jean@email.com',
      phone: '0700000000',
      address: 'Yopougon',
      city: 'Abidjan',
    },
    items: [{ product: product._id, name: product.name, price: product.price, quantity: 2, image: '' }],
    subtotal: 50000,
    shippingFee: 0,
    total: 50000,
    paymentMethod: 'cash_on_delivery',
  });
  assert(order.status === 'pending', 'statut initial pending');
  assert(order.total === 50000, 'total correct');

  const updated = await User.findOneAndUpdate({ email: 'jean@email.com' }, { role: 'admin' }, { new: true });
  assert(updated.role === 'admin', 'mise à jour user');

  await stopDb();
  console.log(process.exitCode ? '\nÉCHEC du smoke test' : '\nSmoke test réussi');
};

run().catch(async (e) => {
  console.error('ERREUR:', e.message);
  await stopDb();
  process.exit(1);
});