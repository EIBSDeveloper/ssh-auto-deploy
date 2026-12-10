import http from 'node:http';
import app from './src/app.js';
import env from './src/config/env.js';
import { connectDatabase, disconnectDatabase } from './src/config/database.js';
import { configureSocket } from './src/config/socket.js';
import { runMigrations, ensureForeignKeyIntegrity, ensureMasterGeneratedCodeIntegrity } from './src/scripts/migrate.js';
import { runSeed } from './src/scripts/seedData.js';
import logger from './src/utils/logger.js';

// Keep server-side local date formatting aligned with the application timezone.
// MongoDB BSON Date values remain UTC instants; the project timezone is applied
// when producing human-readable timestamps.
process.env.TZ = env.app.timezone;

const server = http.createServer(app);
const io = configureSocket(server);
server.requestTimeout = env.http.requestTimeoutMs;
server.headersTimeout = env.http.headersTimeoutMs;
server.keepAliveTimeout = env.http.keepAliveTimeoutMs;
server.maxHeadersCount = 100;

let shuttingDown = false;

async function start() {
  await connectDatabase();
  if (env.migrations.auto) {
    await runMigrations();
  } else {
    logger.info('Automatic migrations are disabled; run npm run db:migrate during deployment.');
  }


  if (env.migrations.auto) { await ensureForeignKeyIntegrity(); await ensureMasterGeneratedCodeIntegrity(); }

  if (env.seeding.auto) {
    await runSeed({ startup: true });
  } else {
    logger.info('Automatic startup seeding is disabled by AUTO_SEED_ENABLED=false.');
  }

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    const listenPort = process.env.PORT || env.app.port; server.listen(listenPort, () => {

      console.info(`[SERVER] ${env.app.name} API listening on ${env.app.host}:${env.app.port}`,);
      
      console.info( `[SERVER] API base: ${env.app.apiUrl}`,);

      server.off('error', reject);
      resolve();
    });
  });

  logger.info({ host: env.app.host, port: env.app.port, env: env.app.environment, apiPrefix: env.api.prefix }, 'Penguin RMS API listening');
}

async function shutdown(signal, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Graceful shutdown started');

  const timeout = setTimeout(() => {
    logger.error({ timeoutMs: env.http.shutdownTimeoutMs }, 'Graceful shutdown timed out; closing remaining HTTP connections');
    server.closeAllConnections?.();
    process.exit(1);
  }, env.http.shutdownTimeoutMs);
  timeout.unref();

  try {
    // Socket.IO closes active clients and its attached HTTP server. Close it
    // first so there is only one owner of the HTTP server shutdown lifecycle.
    await new Promise((resolve) => io.close(() => resolve()));
    if (server.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
        server.closeIdleConnections?.();
      });
    }
    await disconnectDatabase();
    clearTimeout(timeout);
    logger.info({ signal }, 'Graceful shutdown completed');
    process.exit(exitCode);
  } catch (error) {
    clearTimeout(timeout);
    logger.error({ err: error, signal }, 'Graceful shutdown failed');
    process.exit(1);
  }
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('unhandledRejection', (error) => {
  logger.fatal({ err: error }, 'Unhandled promise rejection');
  void shutdown('unhandledRejection', 1);
});
process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Uncaught exception');
  void shutdown('uncaughtException', 1);
});

start().catch((error) => {
  logger.fatal({ err: error }, 'Application startup failed');
  void disconnectDatabase().finally(() => process.exit(1));
});

