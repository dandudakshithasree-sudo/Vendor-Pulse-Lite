import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import PurchaseOrder from '../models/PurchaseOrder.js';
import { buildSeedPurchaseOrders } from '../utils/seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_BINARY_DIR = path.resolve(__dirname, '../../.mongodb-binaries');

let memoryServer = null;

export async function connectDatabase({ uri, allowInMemoryFallback = false, autoSeedInMemory = true } = {}) {
  const targetUri = uri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/vendorpulse_lite';
  const forceInMemory = process.env.USE_IN_MEMORY_DB === 'true';

  if (!forceInMemory) {
    try {
      await mongoose.connect(targetUri, {
        serverSelectionTimeoutMS: 3000,
      });
      return { mode: 'mongodb', uri: targetUri };
    } catch (err) {
      if (!allowInMemoryFallback) {
        throw err;
      }
      console.warn(
        `[DB] Could not connect to MongoDB at ${targetUri} (${err.message}). Falling back to embedded mongodb-memory-server...`
      );
    }
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create({
    binary: {
      downloadDir: process.env.MONGOMS_DOWNLOAD_DIR || DEFAULT_BINARY_DIR,
    },
  });
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);

  if (autoSeedInMemory) {
    const existingCount = await PurchaseOrder.countDocuments();
    if (existingCount === 0) {
      await PurchaseOrder.insertMany(buildSeedPurchaseOrders());
      console.log('[DB] Embedded MongoDB initialized and seeded with 22 sample Purchase Orders.');
    }
  }

  return { mode: 'in-memory', uri: memUri };
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
