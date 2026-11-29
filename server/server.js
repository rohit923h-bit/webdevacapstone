import http from 'http';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import app from './app.js';
import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { setupSocketIO } from './sockets/socketHandler.js';
import { seedDatabaseIfEmpty } from './utils/seed.js';

export function createServer() {
  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl.split(',').map((o) => o.trim()),
      credentials: true,
    },
  });

  setupSocketIO(io);
  app.set('io', io);

  return { httpServer, io };
}

async function start() {
  await connectDB();

  // When running with in-memory DB in development, populate demo data automatically
  if (env.useMemoryDb && env.nodeEnv !== 'test') {
    await seedDatabaseIfEmpty();
  }

  const { httpServer } = createServer();

  httpServer.listen(env.port, () => {
    console.log(`[Server] HireHub backend running on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    console.log('\n[Server] Shutting down gracefully...');
    httpServer.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

const isDirectRun =
  process.argv[1] && process.argv[1] === fileURLToPath(import.meta.url);

if (isDirectRun && env.nodeEnv !== 'test') {
  start().catch((err) => {
    console.error('[Server] Failed to start:', err);
    process.exit(1);
  });
}
