import mongoose from 'mongoose';
import env from './env.js';
import logger from '../utils/logger.js';

let connectingPromise = null;
mongoose.set('strictQuery', true);
mongoose.set('bufferCommands', false);

mongoose.connection.on('connected', () => logger.info({ database: mongoose.connection.name }, 'MongoDB connected'));
mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
mongoose.connection.on('error', (error) => logger.error({ err: error }, 'MongoDB connection error'));

export function getConnectionState() {
  return ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] ?? 'unknown';
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

export async function connectDatabase() {
  if (isDatabaseConnected()) return mongoose.connection;
  if (connectingPromise) return connectingPromise;

  connectingPromise = mongoose.connect(env.database.uri, {
    appName: env.app.name,
    dbName: env.database.name,
    minPoolSize: env.database.minPoolSize,
    maxPoolSize: env.database.maxPoolSize,
    serverSelectionTimeoutMS: env.database.serverSelectionTimeoutMs,
    connectTimeoutMS: env.database.connectTimeoutMs,
    socketTimeoutMS: env.database.socketTimeoutMs,
    maxIdleTimeMS: env.database.maxIdleTimeMs,
    retryWrites: true,
    autoIndex: !env.app.isProduction,
    autoCreate: !env.app.isProduction
  }).then(() => mongoose.connection).catch((error) => {
    logger.fatal({ err: error }, 'MongoDB connection failed');
    throw error;
  }).finally(() => {
    connectingPromise = null;
  });

  return connectingPromise;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

export default { connectDatabase, disconnectDatabase, getConnectionState, isDatabaseConnected };
