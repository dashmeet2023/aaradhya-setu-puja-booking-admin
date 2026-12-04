# Aaradhya Setu – Puja Booking Admin

A full-stack MERN prototype admin console for managing online puja bookings, enforcing a strict ritual workflow state machine, and dispatching automated WhatsApp notifications to devotees.

Built with **Next.js 14 (App Router, TypeScript, Tailwind CSS)** in `/client` and a layered **Node.js + Express.js (TypeScript)** API with **MongoDB + Mongoose + Zod** in `/server`. Runs locally with a single command (`npm run dev`) using a persistent embedded `MongoMemoryReplSet` stored in `./.data`—no manual MongoDB installation required.

---

## 🔗 Live Demo

- **Live Admin App:** https://aaradhya-setu-admin.vercel.app
- **Live API Health:** https://aaradhya-setu-api.vercel.app/api/health
- **GitHub Repository:** https://github.com/dashmeet2023/aaradhya-setu-puja-booking-admin

![Aaradhya Setu Live Dashboard](screenshots/live-dashboard-desktop.png)

---

## Quick Start

### Prerequisites
- **Node.js 18+** (tested on Node 24) and **npm 9+**

### 1. Install dependencies (root + client + server)
```bash
npm install
```

### 2. Start everything with one command
```bash
npm run dev
```
This launches both processes together via `concurrently`:
- **Express API:** `http://localhost:4000/api`
- **Next.js Admin UI:** `http://localhost:3000`
- **Database:** Connects to `MONGODB_URI` if set; otherwise automatically starts a local 1-node `MongoMemoryReplSet` (`rs0`, WiredTiger storage engine) persisted in `./.data/db`. On first boot with an empty database, it seeds 30 realistic bookings, 4 templates, and 57 notifications automatically.

### 3. Useful Commands
| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Starts Express server (`:4000`) and Next.js client (`:3000`) concurrently |
| `npm run seed` | Resets database to 30 realistic bookings, 4 default templates, and matching notifications (works whether `npm run dev` is running or stopped) |
| `npm test` | Runs Vitest unit tests (`workflow.ts` state machine & `templates.ts` renderer) |
| `npm run typecheck` | Runs strict TypeScript checks across both `/server` and `/client` |
| `npm run build` | Builds both Express (`server/dist`) and Next.js (`client/.next`) for production |

### Optional Environment Variables
See `.env.example`. Everything works out of the box with defaults:
- `PORT` (default `4000`)
- `CLIENT_ORIGIN` (default `http://localhost:3000`)
- `MONGODB_URI` (optional external MongoDB Replica Set / Atlas URI)
- `NEXT_PUBLIC_API_URL` (default `http://localhost:4000`)

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["/client — Next.js 14 (App Router + Tailwind)"]
        UI["Admin Pages\nDashboard · Booking Detail · Notifications · Templates"]
        APIClient["Typed Fetch Client\nclient/lib/api.ts"]
        UI --> APIClient
    end

    subgraph Server["/server — Node.js + Express.js (TypeScript)"]
        CORS["CORS & JSON Parser"]
        Routes["Express Routes\n/api/bookings · /notifications · /templates · /stats"]
        Zod["Zod Validation Middleware\nvalidate.ts"]
        Ctrl["Thin Controllers\nbooking · notification · template · stats"]
        Svc["Service Layer\nBusiness Logic & Transactions"]
        WF["workflow.ts\nSingle Source of Truth"]
        TPL["templates.ts\nPlaceholder Renderer"]
        Notif["notifier.ts\nNotifier Interface + MockWhatsApp"]
        Models["Mongoose Models\nBooking · Notification · NotificationTemplate"]
        Err["Central Error Middleware\nConsistent {error, details}"]

        CORS --> Routes --> Zod --> Ctrl --> Svc
        Svc --> WF
        Svc --> TPL
        Svc --> Notif
        Svc --> Models
        Routes -. errors .-> Err
        Ctrl -. errors .-> Err
    end

    subgraph DB["MongoDB (Replica Set)"]
        Atlas["External MONGODB_URI\n(if configured)"]
        MemRS["MongoMemoryReplSet (rs0)\nWiredTiger persisted in ./.data/db"]
    end

    APIClient -- "HTTP REST (JSON)" --> CORS
    Models --> Atlas
    Models --> MemRS
```

---

## Booking Status State Machine

Defined once in [`server/src/lib/workflow.ts`](server/src/lib/workflow.ts):

```mermaid
stateDiagram-v2
    [*] --> Pending: POST /api/bookings\n(No notification)
    Pending --> Confirmed: PATCH /status\n(Triggers Confirmed template)
    Confirmed --> PujaStarted: PATCH /status\n(Triggers Puja Started template)
    PujaStarted --> PujaCompleted: PATCH /status\n(Triggers Puja Completed template)
    PujaCompleted --> VideoAvailable: PATCH /status\n(Triggers Video Available template)
    VideoAvailable --> [*]: Final State\n(Further moves rejected with 409)

    state "Puja Started" as PujaStarted
    state "Puja Completed" as PujaCompleted
    state "Video Available" as VideoAvailable
```

**Enforcement rules:**
- Only the **exact next forward step** is permitted.
- **Skipped steps** (e.g., `Pending` → `Puja Completed`), **backward moves** (e.g., `Confirmed` → `Pending`), **same-status moves**, and **any transition from `Video Available`** are rejected with **HTTP 409 Conflict** and a structured explanation (`{ error, details: { reason, currentStatus, requestedStatus, allowedNextStatus } }`).
- Updating `Booking.status`, appending `{ status, changedAt }` to `Booking.statusHistory`, and creating the rendered `Notification` execute inside **one MongoDB multi-document transaction** (`session.withTransaction`).

---

## REST API Reference

All endpoints live under `/api`. Errors return a consistent JSON shape:
```json
{
  "error": "Human-readable error summary",
  "details": {}
}
```

| Method | Endpoint | Query / Body Parameters | Success | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | — | `200` `{ status, service, timestamp }` | — |
| `GET` | `/api/bookings` | `?search=&status=&puja=&from=&to=&sort=&order=&page=&limit=` | `200` `{ data, pagination, pujas }` | `400` (invalid query) |
| `POST` | `/api/bookings` | `{ devoteeName, phone, pujaName, pujaDate, amount }` | `201` `{ booking }` (starts in `Pending`, no notification) | `400`, `409` |
| `GET` | `/api/bookings/:id` | `:id` accepts `bookingId` (e.g. `AS-1001`) or Mongo `_id` | `200` `{ booking, notifications }` | `404` |
| `PATCH` | `/api/bookings/:id/status` | `{ status }` | `200` `{ booking, notification }` | `400`, `404`, **`409`** (invalid state transition) |
| `GET` | `/api/notifications` | `?bookingId=&status=&deliveryStatus=&page=&limit=` | `200` `{ data, pagination }` | `400` |
| `GET` | `/api/templates` | — | `200` `{ data }` (ordered by workflow) | — |
| `PUT` | `/api/templates/:status` | `:status` ∈ non-Pending statuses; Body: `{ body }` | `200` `{ template }` | `400` |
| `GET` | `/api/stats` | — | `200` `{ countsByStatus, totalBookings, totalRevenue, totalNotifications, pujas }` | — |

---

## Key Design Decisions & Trade-offs

1. **Separate Express Backend (`/server`) + Next.js Frontend (`/client`)**
   - *Decision:* Structured as a clean npm-workspaces MERN monorepo rather than Next.js Route Handlers.
   - *Why:* Mirrors real-world MERN deployments with strict separation of concerns (`routes → Zod middleware → controllers → services → models`), explicit CORS configuration, and independently deployable services, while root `npm run dev` keeps local DX at one command.

2. **Persistent `MongoMemoryReplSet` with Pinned Port & Runtime Sharing**
   - *Decision:* When `MONGODB_URI` is unset, `server/src/lib/db.ts` starts a 1-node `MongoMemoryReplSet` using the `wiredTiger` storage engine in `./.data/db`, pinned to port `27019`, stopped with `{ doCleanup: false }`, and tracked via `./.data/.runtime.json`.
   - *Why:* MongoDB multi-document transactions require a replica set. Pinning the port ensures WiredTiger's persisted `rs0` config re-elects PRIMARY cleanly across restarts; `.runtime.json` allows `npm run seed` to connect seamlessly even while `npm run dev` is already holding the lock on `./.data/db`.
   - *Trade-off:* First-time cold run downloads the MongoDB binary (~150 MB cached globally by `mongodb-memory-server`). Subsequent starts take ~1 second.

3. **Transactional Atomicity vs. External Notifier Latency**
   - *Decision:* Status update, `statusHistory` append, `MockWhatsAppNotifier.send()`, and `Notification` creation all run inside `session.withTransaction(...)`.
   - *Why:* Meets the prototype requirement that state mutation and notification persistence are all-or-nothing.
   - *Trade-off:* With a real network WhatsApp provider, holding a MongoDB transaction open across an external HTTP call increases lock contention and can cause duplicate sends on transaction retries. In production, I would switch to the **Transactional Outbox pattern** (persist a `queued` notification inside the DB transaction, then have a background worker deliver and mark it `sent` / `failed`).

4. **Server-Side Search & Indexing Strategy**
   - *Decision:* Explicit Mongoose indexes on `bookingId` (unique), `status`, `pujaDate`, `(status, pujaDate)`, and `pujaName`; search uses escaped case-insensitive regex across `bookingId`, `devoteeName`, `phone`, and `pujaName`.
   - *Trade-off:* Regex substring search (`$regex`) is simple, exact, and instant at prototype scale (hundreds to tens of thousands of bookings), though unanchored regexes cannot fully use B-tree indexes at millions of rows (where MongoDB Atlas Search or prefix/trigram indexing would be used).

5. **Dual Booking Details Experience (Drawer + Dedicated Route)**
   - *Decision:* Clicking any row/card on the Dashboard opens a fast slide-over `BookingDrawer` without losing search/filter/pagination state, while also exposing a full-page `/bookings/[id]` URL sharing the exact same `BookingDetailView` component.

6. **Auto-Seed on First Run + Explicit Reset Script**
   - *Decision:* `ensureInitialData()` seeds the 30 bookings only when both bookings and templates are completely empty; restarting preserves edits/new bookings. `npm run seed` always resets everything back to clean demo data.

---

## Deployment

This monorepo is deployed on **Vercel** as **two independent projects** connected to GitHub (`main` branch auto-deploys on push):

| Vercel Project | Root Directory | Stack | Production URL | Required Env Vars |
| :--- | :--- | :--- | :--- | :--- |
| **`aaradhya-setu-api`** | `server` | Node.js + Express.js (TS) serverless function | `https://aaradhya-setu-api.vercel.app` | `MONGODB_URI`, `NODE_ENV=production`, `CLIENT_ORIGIN` |
| **`aaradhya-setu-admin`** | `client` | Next.js 14 (App Router + Tailwind) | `https://aaradhya-setu-admin.vercel.app` | `NEXT_PUBLIC_API_URL` |

### Production vs. Local Database Strategy
- **Production (Vercel + MongoDB Atlas):** Connects to MongoDB Atlas (`MONGODB_URI`, AWS `AP_SOUTH_1` Mumbai M0 replica set, database `aaradhya-setu`). Atlas replica sets natively support multi-document ACID transactions, so the booking status + `statusHistory` + `Notification` transaction runs unchanged. If `MONGODB_URI` is missing when `process.env.VERCEL` or `NODE_ENV=production` is set, the API fails fast with a clear `500` error and never attempts to boot `MongoMemoryReplSet`.
- **Local Development (`npm run dev`):** When `MONGODB_URI` is unset locally, `server/src/lib/db.ts` dynamically imports `mongodb-memory-server` (kept in `devDependencies` so Vercel never bundles it) and runs a persistent WiredTiger `MongoMemoryReplSet` inside `./.data/db`.

### Serverless Connection Caching
Because Vercel runs Express as a stateless serverless function (`server/api/index.ts` + `server/vercel.json` rewriting `/(.*)` → `/api`, with `app.listen()` skipped whenever `process.env.VERCEL` is set):
- Express attaches a lightweight `/api` middleware that lazily calls `connectDatabase()` on the first request.
- `server/src/lib/db.ts` caches both the active Mongoose connection metadata and the in-flight connection `Promise` on `globalThis.__aaradhyaMongoCache`, so warm serverless invocations reuse the existing connection with zero reconnect overhead and concurrent cold-start requests share a single connection handshake.
- `GET /api/health` verifies the live Atlas connection via `db.admin().ping()` and returns `{ "status": "ok", "db": "connected" }`.

---

## Screenshots

| Desktop | Mobile |
| :---: | :---: |
| ![Live Dashboard Desktop](screenshots/live-dashboard-desktop.png) | ![Dashboard Mobile](screenshots/dashboard-mobile.png) |
| ![Live Booking Drawer Desktop](screenshots/live-booking-drawer-desktop.png) | ![Dashboard Cards Mobile](screenshots/dashboard-cards-mobile.png) |
| ![Booking Detail Desktop](screenshots/booking-detail-desktop.png) | ![Booking Detail Mobile](screenshots/booking-detail-mobile.png) |
| ![Notifications Desktop](screenshots/notifications-desktop.png) | ![Notifications Mobile](screenshots/notifications-mobile.png) |
| ![Templates Desktop](screenshots/templates-desktop.png) | ![Templates Mobile](screenshots/templates-mobile.png) |

---

## What I'd Add With More Time

- **Authentication & Role-Based Access Control (RBAC):** JWT / session auth distinguishing Super Admins (edit templates, view revenue) from Temple Coordinators / Pandits (advance ritual status only).
- **Transactional Outbox + BullMQ Worker:** Decouple real Meta WhatsApp Cloud API / Twilio HTTP calls from MongoDB transactions with exponential backoff retries, dead-letter queue, and delivery-receipt webhooks (`sent` → `delivered` → `read`).
- **Optimistic Concurrency Control:** Pass `expectedCurrentStatus` or MongoDB `__v` version checks on `PATCH /status` so two admins clicking "Advance" simultaneously never double-advance a booking.
- **Audit Attribution & Cancellation Flow:** Track `changedBy` admin user in `statusHistory`, plus a controlled admin-only `Cancelled` / `Refunded` branch with mandatory reason notes.
- **Video Upload & Delivery:** Direct S3/CloudFront pre-signed upload on `Puja Completed` → auto-advance to `Video Available` with a time-limited devotee playback link embedded in `{videoUrl}`.
- **Full Automated Test Pyramid:** Supertest integration tests spinning up Express against an ephemeral `MongoMemoryReplSet` plus Playwright E2E tests in GitHub Actions CI.
