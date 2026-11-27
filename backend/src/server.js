import 'dotenv/config';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;
const ALLOW_IN_MEMORY_FALLBACK = process.env.ALLOW_IN_MEMORY_FALLBACK !== 'false';

async function startServer() {
  const dbInfo = await connectDatabase({
    uri: process.env.MONGODB_URI,
    allowInMemoryFallback: ALLOW_IN_MEMORY_FALLBACK,
    autoSeedInMemory: true,
  });

  console.log(`[DB] Connected (${dbInfo.mode})`);

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`[API] VendorPulse Lite server listening on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    console.log('\n[API] Shutting down gracefully...');
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[Startup Error]', err);
  process.exit(1);
});
