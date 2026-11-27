import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from './src/config/db.js';
import PurchaseOrder from './src/models/PurchaseOrder.js';
import { buildSeedPurchaseOrders } from './src/utils/seedData.js';

async function runSeed() {
  try {
    const dbInfo = await connectDatabase({
      uri: process.env.MONGODB_URI,
      allowInMemoryFallback: false,
      autoSeedInMemory: false,
    });
    console.log(`[Seed] Connected to ${dbInfo.uri}`);

    await PurchaseOrder.deleteMany({});
    const samplePOs = buildSeedPurchaseOrders();
    const inserted = await PurchaseOrder.insertMany(samplePOs);

    console.log(`[Seed] Successfully inserted ${inserted.length} Purchase Orders.`);
    await disconnectDatabase();
    process.exit(0);
  } catch (err) {
    console.error('[Seed Error]', err.message);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  }
}

runSeed();
