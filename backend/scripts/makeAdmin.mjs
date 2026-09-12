import 'dotenv/config';
import mongoose from 'mongoose';

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 30000 });
  const users = mongoose.connection.collection('users');
  const u = await users.findOne({ email: 'admin@oduc.com' });
  if (!u) {
    console.log('Aucun utilisateur admin@oduc.com');
    await mongoose.disconnect();
    return;
  }
  await users.updateOne({ _id: u._id }, { $set: { role: 'admin' } });
  console.log(`Promu admin : ${u.firstName} ${u.lastName} (${u._id})`);
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});