import 'dotenv/config';
import mongoose from 'mongoose';

let isConnected = false;

mongoose.set('bufferCommands', false);

export const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      console.warn('[MongoDB] MONGODB_URI non définie — l\'API continue sans base de données.');
      return;
    }
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 30000,
      connectTimeoutMS: 30000,
    });
    isConnected = true;
    console.log(`[MongoDB] Connecté : ${mongoose.connection.host}`);
  } catch (error) {
    isConnected = false;
    console.error(`[MongoDB] Connexion impossible : ${error.message}`);
    console.warn('[MongoDB] L\'API démarre quand même (le health endpoint indique l\'état).');
  }
};

export const getDbStatus = () => {
  const states = ['déconnectée', 'connectée', 'connexion en cours', 'déconnexion en cours'];
  return {
    connected: mongoose.connection.readyState === 1,
    state: states[mongoose.connection.readyState] ?? 'inconnu',
  };
};

export default connectDB;