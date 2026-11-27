# VendorPulse Lite — Supplier Delivery Performance & PO Tracker

Full-stack web application for tracking Purchase Orders (POs), comparing promised vs. actual delivery dates, calculating supplier On-Time Delivery (OTD) rates, and automatically flagging suppliers with recurring delivery delays.

## Project Structure

```
vendor/
├── backend/                  # Node.js + Express + Mongoose + Zod REST API
│   ├── src/
│   │   ├── config/db.js      # MongoDB connection (+ optional embedded fallback)
│   │   ├── controllers/      # PO CRUD & MongoDB aggregation analytics
│   │   ├── middleware/       # Zod validation & centralized error handler
│   │   ├── models/           # PurchaseOrder Mongoose schema & virtuals
│   │   ├── routes/           # /api/pos & /api/analytics routes
│   │   ├── utils/            # UTC date helpers & sample Indian B2B seed data
│   │   └── validators/       # Zod schemas for create, partial update & merged validation
│   ├── tests/                # Node test runner + Supertest API test suite
│   ├── seed.js               # Standalone database seed script
│   └── .env.example
└── frontend/                 # React (Vite) + Tailwind CSS + Lucide Icons
    ├── src/
    │   ├── api/client.js     # Axios client & standardized error extractor
    │   ├── components/       # DashboardKPIs, SupplierScorecard, POTable, Modals, Toasts
    │   └── utils/            # INR currency & UTC date formatters
    └── .env.example
```

## Quick Start

### 1. Configure Environment Variables
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
If you have a local MongoDB or MongoDB Atlas URI, set `MONGODB_URI` in `backend/.env`.  
If no local `mongod` is running in development (`ALLOW_IN_MEMORY_FALLBACK=true`), the backend automatically falls back to an embedded `mongodb-memory-server` instance and seeds sample data on boot.

### 2. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Seed Sample Data (for external MongoDB)
```bash
cd backend && npm run seed
```

### 4. Run Development Servers
Terminal 1 (Backend on `http://localhost:5000`):
```bash
cd backend && npm run dev
```
Terminal 2 (Frontend on `http://localhost:5173`):
```bash
cd frontend && npm run dev
```

## API Endpoints

- `GET /api/health` — API health check
- `GET /api/pos` — Fetch POs (supports `?search=`, `?supplier=`, `?status=`, `?delayedOnly=true`)
- `GET /api/pos/:id` — Fetch single PO
- `POST /api/pos` — Create a new PO with strict Zod & Mongoose validation
- `PUT /api/pos/:id` — Update PO details or record `actualDeliveryDate`
- `DELETE /api/pos/:id` — Delete a PO
- `GET /api/analytics/suppliers` — MongoDB aggregation pipeline returning KPI summary and per-supplier OTD %, average delay days, risk tier (`Healthy`, `Watchlist`, `Recurring Delay`), and flagging reasons.

## Recurring Delay Flagging Rules

A supplier is flagged as **Recurring Delay** (`isFlagged: true`) if ANY of the following apply:
1. **OTD rate < 75%** (with at least 2 completed orders)
2. **2 or more consecutive late deliveries**
3. **3 or more total late deliveries** overall
