import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongod;

const startDb = async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri('oduc');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  return mongod;
};

const stopDb = async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
};

export { startDb, stopDb };