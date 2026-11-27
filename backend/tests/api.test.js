import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import PurchaseOrder from '../src/models/PurchaseOrder.js';
import { buildSeedPurchaseOrders } from '../src/utils/seedData.js';

const app = createApp();

function isoOffset(daysOffset) {
  const now = new Date();
  const utc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysOffset));
  return utc.toISOString().slice(0, 10);
}

describe('VendorPulse Lite Backend API', () => {
  before(async () => {
    process.env.USE_IN_MEMORY_DB = 'true';
    await connectDatabase({ autoSeedInMemory: false });
  });

  after(async () => {
    await disconnectDatabase();
  });

  beforeEach(async () => {
    await PurchaseOrder.deleteMany({});
  });

  it('GET /api/health returns service ok', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
  });

  it('creates, reads, updates (marks delivered), and deletes a PO', async () => {
    const createPayload = {
      poNumber: 'po-2026-901',
      supplierName: '  Tata   Precision   Gears  ',
      itemDescription: 'Helical Gearbox Assemblies (10 units)',
      orderValue: 125000,
      orderDate: isoOffset(-10),
      promisedDeliveryDate: isoOffset(-2),
      status: 'Pending',
      notes: 'Urgent line requirement',
    };

    const created = await request(app).post('/api/pos').send(createPayload).expect(201);
    assert.equal(created.body.success, true);
    assert.equal(created.body.data.poNumber, 'PO-2026-901');
    assert.equal(created.body.data.supplierName, 'Tata Precision Gears');
    assert.equal(created.body.data.isOverdue, true);
    assert.equal(created.body.data.delayDays, 2);

    const poId = created.body.data._id;

    // Mark delivered 2 days late
    const updated = await request(app)
      .put(`/api/pos/${poId}`)
      .send({
        status: 'Delivered',
        actualDeliveryDate: isoOffset(0),
      })
      .expect(200);

    assert.equal(updated.body.data.status, 'Delivered');
    assert.equal(updated.body.data.isOnTime, false);
    assert.equal(updated.body.data.delayDays, 2);

    // Fetch list
    const list = await request(app).get('/api/pos').expect(200);
    assert.equal(list.body.count, 1);

    // Delete
    await request(app).delete(`/api/pos/${poId}`).expect(200);
    const listAfter = await request(app).get('/api/pos').expect(200);
    assert.equal(listAfter.body.count, 0);
  });

  it('rejects invalid dates, missing actualDeliveryDate for Delivered, and duplicate PO numbers', async () => {
    // Promised date before order date
    const badDates = await request(app)
      .post('/api/pos')
      .send({
        poNumber: 'PO-ERR-1',
        supplierName: 'Kalyani Forge',
        itemDescription: 'Forged Flanges',
        orderValue: 50000,
        orderDate: isoOffset(-5),
        promisedDeliveryDate: isoOffset(-10),
      })
      .expect(400);
    assert.equal(badDates.body.error.code, 'VALIDATION_ERROR');

    // Delivered without actualDeliveryDate
    const noActual = await request(app)
      .post('/api/pos')
      .send({
        poNumber: 'PO-ERR-2',
        supplierName: 'Kalyani Forge',
        itemDescription: 'Forged Flanges',
        orderValue: 50000,
        orderDate: isoOffset(-10),
        promisedDeliveryDate: isoOffset(-5),
        status: 'Delivered',
      })
      .expect(400);
    assert.equal(noActual.body.error.code, 'VALIDATION_ERROR');

    // Duplicate PO number
    const valid = {
      poNumber: 'PO-DUP-1',
      supplierName: 'Kalyani Forge',
      itemDescription: 'Forged Flanges',
      orderValue: 50000,
      orderDate: isoOffset(-10),
      promisedDeliveryDate: isoOffset(-5),
    };
    await request(app).post('/api/pos').send(valid).expect(201);
    const dup = await request(app).post('/api/pos').send(valid).expect(409);
    assert.equal(dup.body.error.code, 'DUPLICATE_PO_NUMBER');

    // Partial update to Delivered without actualDeliveryDate
    const list = await request(app).get('/api/pos').expect(200);
    const id = list.body.data[0]._id;
    const partialErr = await request(app)
      .put(`/api/pos/${id}`)
      .send({ status: 'Delivered' })
      .expect(400);
    assert.equal(partialErr.body.error.code, 'VALIDATION_ERROR');

    // Invalid ID & Not Found
    await request(app).get('/api/pos/not-an-object-id').expect(400);
    await request(app).get('/api/pos/507f1f77bcf86cd799439011').expect(404);
  });

  it('filters POs by search, supplier, status, and delayedOnly flag', async () => {
    await PurchaseOrder.insertMany(buildSeedPurchaseOrders());

    const bySupplier = await request(app)
      .get('/api/pos?supplier=Bharat%20Precision%20Components%20Pvt%20Ltd')
      .expect(200);
    assert.equal(bySupplier.body.count, 4);

    const bySearch = await request(app).get('/api/pos?search=PO-2026-117').expect(200);
    assert.equal(bySearch.body.count, 1);
    assert.equal(bySearch.body.data[0].isOverdue, true);

    const delayedOnly = await request(app).get('/api/pos?delayedOnly=true').expect(200);
    // Late delivered (110, 114, 115, 116, 119, 120) + overdue pending (117) = 7
    assert.equal(delayedOnly.body.count, 7);
  });

  it('correctly evaluates all 3 recurring delay flagging rules in GET /api/analytics/suppliers', async () => {
    // Supplier A: 1 completed late order (0% OTD, but < 2 completed orders) -> NOT flagged (Watchlist)
    await PurchaseOrder.create({
      poNumber: 'PO-RULE-A1',
      supplierName: 'Single Order Vendor',
      itemDescription: 'Sample Batch',
      orderValue: 10000,
      orderDate: isoOffset(-20),
      promisedDeliveryDate: isoOffset(-15),
      actualDeliveryDate: isoOffset(-12),
      status: 'Delivered',
    });

    // Supplier B: 6 on-time followed by 2 consecutive late -> 75.0% OTD (>=75%), lateCount=2 (<3), BUT 2 consecutive -> FLAGGED!
    const supplierBOrders = [];
    for (let i = 1; i <= 6; i++) {
      supplierBOrders.push({
        poNumber: `PO-RULE-B${i}`,
        supplierName: 'Consecutive Streak Vendor',
        itemDescription: `Item ${i}`,
        orderValue: 10000,
        orderDate: isoOffset(-60 + i * 3),
        promisedDeliveryDate: isoOffset(-58 + i * 3),
        actualDeliveryDate: isoOffset(-58 + i * 3),
        status: 'Delivered',
      });
    }
    supplierBOrders.push(
      {
        poNumber: 'PO-RULE-B7',
        supplierName: 'Consecutive Streak Vendor',
        itemDescription: 'Item 7',
        orderValue: 10000,
        orderDate: isoOffset(-15),
        promisedDeliveryDate: isoOffset(-12),
        actualDeliveryDate: isoOffset(-9),
        status: 'Delivered',
      },
      {
        poNumber: 'PO-RULE-B8',
        supplierName: 'Consecutive Streak Vendor',
        itemDescription: 'Item 8',
        orderValue: 10000,
        orderDate: isoOffset(-8),
        promisedDeliveryDate: isoOffset(-5),
        actualDeliveryDate: isoOffset(-2),
        status: 'Delivered',
      }
    );
    await PurchaseOrder.insertMany(supplierBOrders);

    // Supplier C: 10 on-time interspersed with 3 non-consecutive late -> 76.9% OTD, maxConsecutive=1, BUT lateCount=3 -> FLAGGED!
    const supplierCOrders = [];
    for (let i = 0; i < 13; i++) {
      const isLate = i === 1 || i === 5 || i === 9;
      supplierCOrders.push({
        poNumber: `PO-RULE-C${i + 1}`,
        supplierName: 'Cumulative Late Vendor',
        itemDescription: `Part ${i + 1}`,
        orderValue: 15000,
        orderDate: isoOffset(-80 + i * 5),
        promisedDeliveryDate: isoOffset(-78 + i * 5),
        actualDeliveryDate: isoOffset(isLate ? -74 + i * 5 : -78 + i * 5),
        status: 'Delivered',
      });
    }
    await PurchaseOrder.insertMany(supplierCOrders);

    const res = await request(app).get('/api/analytics/suppliers').expect(200);
    assert.equal(res.body.success, true);

    const map = Object.fromEntries(res.body.suppliers.map((s) => [s.supplierName, s]));

    assert.equal(map['Single Order Vendor'].isFlagged, false);
    assert.equal(map['Single Order Vendor'].riskStatus, 'Watchlist');

    assert.equal(map['Consecutive Streak Vendor'].otdRate, 75);
    assert.equal(map['Consecutive Streak Vendor'].maxConsecutiveLate, 2);
    assert.equal(map['Consecutive Streak Vendor'].isFlagged, true);
    assert.equal(map['Consecutive Streak Vendor'].riskStatus, 'Recurring Delay');
    assert.equal(map['Consecutive Streak Vendor'].avgDelayDays, 3);

    assert.equal(map['Cumulative Late Vendor'].lateCount, 3);
    assert.equal(map['Cumulative Late Vendor'].maxConsecutiveLate, 1);
    assert.equal(map['Cumulative Late Vendor'].isFlagged, true);
    assert.equal(map['Cumulative Late Vendor'].avgDelayDays, 4);
  });
});
