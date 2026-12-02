# EXPLAIN.md — Simple Guide to This Codebase & Interview Q&A

This guide explains every folder, how the main features work in plain English, and answers 10 questions an interviewer is very likely to ask about this project.

---

## 1. Folder-by-Folder Walkthrough (In Plain English)

### Root Folder (`/`)
- **`package.json`**: The master control panel. It connects `/client` and `/server` as npm workspaces so one `npm install` installs everything, `npm run dev` starts both frontend and backend together using `concurrently`, `npm run seed` resets dummy data, and `npm test` runs unit tests.
- **`/.data`**: Created automatically when you run the app without an external `MONGODB_URI`. It stores the local MongoDB database files (`./.data/db`) so your changes survive server restarts.
- **`/screenshots`**: Desktop and mobile PNG captures of every screen in the app.

### Backend (`/server`)
Think of the Express backend like a clean assembly line where every layer has ONE job:

`HTTP Request → routes → middleware (Zod) → controllers → services → models → MongoDB`

- **`server/src/index.ts`**: The entry point. It connects to MongoDB, checks if the database is empty (auto-seeding on first run), starts Express on port `4000`, and handles graceful shutdown (`Ctrl+C`) so data is flushed safely to `./.data`.
- **`server/src/app.ts`**: Configures Express — enables CORS (so `localhost:3000` can talk to `localhost:4000`), parses JSON bodies, logs every request, mounts `/api`, and attaches the central error handler at the end.
- **`server/src/config/env.ts`**: Reads environment variables (`PORT`, `MONGODB_URI`, `CLIENT_ORIGIN`, `DATA_DIR`) in one place with sensible defaults.
- **`server/src/routes/`**: Maps URLs to controllers (e.g., `PATCH /api/bookings/:id/status` → validate request body with Zod → call `updateBookingStatusController`). No business logic lives here.
- **`server/src/middleware/`**:
  - `validate.ts`: Runs Zod schemas on incoming `req.body`, `req.query`, or `req.params`. If anything is invalid, it stops immediately and passes the error to the error handler.
  - `errorHandler.ts`: One central safety net that catches every error (`ValidationError` 400, `NotFoundError` 404, `ConflictError` 409, Zod errors, unexpected 500s) and always returns clean JSON: `{ error, details }`.
- **`server/src/controllers/`**: Very thin translators between HTTP (`req`/`res`) and services. They pull the validated input, call a service function, and send back JSON.
- **`server/src/services/`**: Where the **real business logic** lives!
  - `bookingService.ts`: Searching, filtering, sorting, paginating, creating bookings, and running the **atomic MongoDB transaction** when advancing a booking's status.
  - `notificationService.ts`: Filtering and paginating the WhatsApp message log.
  - `templateService.ts`: Listing and saving editable WhatsApp templates.
  - `statsService.ts`: Running a MongoDB aggregation pipeline to calculate counts per status and total revenue in INR.
  - `seedService.ts`: Generates 30 realistic Indian puja bookings, their complete status history, and matching WhatsApp notifications.
- **`server/src/models/`**: Mongoose schemas (`Booking`, `NotificationTemplate`, `Notification`) and database indexes (`bookingId`, `status`, `pujaDate`).
- **`server/src/lib/`**: Reusable pure building blocks:
  - `db.ts`: Connects to `MONGODB_URI` or manages the persistent local `MongoMemoryReplSet`.
  - `workflow.ts`: **Single source of truth** for the 5 statuses and transition rules.
  - `templates.ts`: Default template text and `renderTemplate()` which swaps `{devoteeName}`, `{pujaName}`, `{bookingId}`, and `{pujaDate}`.
  - `notifier.ts`: Defines a `Notifier` interface (`send(to, message)`) and a `MockWhatsAppNotifier` that logs messages and returns `"sent"`.
  - `validators.ts`: All Zod input schemas.
  - `errors.ts`: Typed error classes (`ConflictError`, `NotFoundError`, `ValidationError`).
  - `workflow.test.ts` & `templates.test.ts`: Vitest unit tests.
- **`server/scripts/seed.ts`**: Standalone script invoked by `npm run seed`.

### Frontend (`/client`)
- **`client/app/`**: Next.js 14 App Router pages:
  - `layout.tsx` & `globals.css`: Loads Google Fonts (`Playfair Display` + `Plus Jakarta Sans`), sets the warm cream/saffron/maroon theme, and wraps all pages in `ToastProvider` and `AppShell`.
  - `page.tsx`: The **Dashboard** (revenue + clickable status stat cards, debounced search, filters, sortable table on desktop, card list on mobile, pagination, slide-over booking drawer, and New Booking modal).
  - `bookings/[id]/page.tsx`: Standalone shareable **Booking Details** page.
  - `notifications/page.tsx`: **Notifications Log** displaying WhatsApp-style chat bubbles with filters.
  - `templates/page.tsx`: **Templates Studio** where editing a message updates a live WhatsApp preview immediately.
- **`client/components/`**: Small reusable UI building blocks (`AppShell`, `StatCards`, `StatusBadge`, `WorkflowStepper`, `BookingDetailView`, `BookingDrawer`, `CreateBookingModal`, `WhatsAppBubble`, `ToastProvider`, `Skeletons`, `EmptyState`).
- **`client/lib/`**:
  - `api.ts`: Typed `fetch` wrapper pointing at the Express server (`http://localhost:4000`).
  - `format.ts`: Formats Indian Rupees (`₹5,100`), Indian dates (`15 Dec 2026`), and status badge colors.
  - `workflow.ts` & `templates.ts`: Frontend constants/helpers for rendering the stepper and live template preview.

---

## 2. How the Key Logic Works (Step by Step)

### What happens when an admin clicks "Advance to Confirmed"?
1. **Browser** calls `PATCH http://localhost:4000/api/bookings/AS-1001/status` with `{ "status": "Confirmed" }`.
2. **Express CORS + Zod Middleware** verifies the request origin and ensures `status` is one of the 5 legal status names.
3. **Controller** calls `bookingService.advanceBookingStatus("AS-1001", "Confirmed")`.
4. **MongoDB Transaction begins** (`session.withTransaction`):
   - Loads booking `AS-1001` inside the session.
   - Calls `validateTransition(booking.status, "Confirmed")` from `workflow.ts`.
   - If the move skips a step, goes backward, or is already at `Video Available`, it throws `ConflictError` → transaction aborts → middleware returns **HTTP 409**.
   - Otherwise, updates `booking.status = "Confirmed"` and pushes `{ status: "Confirmed", changedAt: now }` to `booking.statusHistory`, then saves inside the session.
   - Loads the `Confirmed` template from `NotificationTemplate`, fills in `{devoteeName}`, `{pujaName}`, `{bookingId}`, `{pujaDate}` using `renderTemplate()`.
   - Calls `notifier.send(booking.phone, message)` (logs to server console, returns `"sent"`).
   - Inserts the new `Notification` document inside the **same transaction**.
5. **Transaction commits** — either ALL three writes succeed together or NONE of them happen!
6. **Frontend** receives `{ booking, notification }`, updates the drawer, shows a green toast, and refreshes the Dashboard table & stat cards.

### How does local MongoDB persistence work without installing MongoDB?
Normally, MongoDB transactions fail on a standalone MongoDB instance—they require a **Replica Set**. `server/src/lib/db.ts` starts `MongoMemoryReplSet` (a real 1-node replica set) using the `wiredTiger` disk engine pointing to `./.data/db` on fixed port `27019`. When the server stops, it passes `{ doCleanup: false }` so `./.data/db` is preserved on disk. It also writes `./.data/.runtime.json` so if you run `npm run seed` in a second terminal while `npm run dev` is already running, the seed script connects to the live replica set instead of crashing on a locked folder.

---

## 3. Top 10 Likely Interview Questions & Answers

### Q1. Why did you enforce the status state machine on the backend if the UI only shows an "Advance to `<next>`" button?
**Answer:** Never trust the client for business invariants. Someone can send a direct `curl`/Postman request, have two stale browser tabs open, or hit an API bug. Keeping `workflow.ts` as the single source of truth on the server guarantees no booking can ever skip a ritual step or move backward, returning a deterministic **HTTP 409 Conflict** with the exact `allowedNextStatus`.

### Q2. Why use a MongoDB transaction for changing status and creating a notification?
**Answer:** Without a transaction, if `booking.save()` succeeded and `Notification.create()` failed (e.g., transient DB error or crash), the booking would show `Confirmed` while the notification audit log would be missing—leaving the system inconsistent. Wrapping `booking.save()` (status + `statusHistory`) and `Notification.create()` in one `session.withTransaction()` guarantees all-or-nothing atomicity.

### Q3. What is the downside of calling an external WhatsApp API inside a database transaction, and how would you fix it in production?
**Answer:** Calling a slow third-party HTTP API inside a DB transaction holds database locks while waiting for network I/O, and if MongoDB retries the transaction on a write conflict, the devotee could receive duplicate WhatsApp messages. In production, I would use the **Transactional Outbox Pattern**: inside the MongoDB transaction, update the booking and write a `Notification` row with `deliveryStatus: "queued"`. After commit, a background worker (e.g., BullMQ/Redis or MongoDB Change Streams) picks up queued messages, calls WhatsApp Cloud API with an idempotency key, and updates the record to `"sent"` or `"failed"` with retries.

### Q4. Why did you put the mock WhatsApp sender behind a `Notifier` interface?
**Answer:** Dependency inversion (the "D" in SOLID). `bookingService` only depends on `send(to, message): Promise<"sent" | "failed">`. Switching from `MockWhatsAppNotifier` to Meta WhatsApp Cloud API, Twilio, or Gupshup only requires writing one new class implementing `Notifier` and swapping the default export—zero changes to routes, controllers, or transaction code. It also makes unit testing trivial because tests can pass a fake `Notifier`.

### Q5. Why did you use `MongoMemoryReplSet` instead of regular `MongoMemoryServer`?
**Answer:** Regular `MongoMemoryServer` launches a standalone `mongod`, and MongoDB only supports multi-document ACID transactions on **replica sets** (because transactions rely on the oplog). `MongoMemoryReplSet` runs a real 1-node replica set locally, and configuring `storageEngine: "wiredTiger"` with `dbPath: ./.data/db` and `doCleanup: false` gives us both transactions and restart persistence out of the box.

### Q6. Why do search, filtering, sorting, and pagination happen on the server instead of fetching all bookings in React?
**Answer:** Loading every record into the browser breaks down as soon as the business grows to thousands of bookings (slow responses, high memory, sluggish UI). Server-side querying with MongoDB `skip`/`limit`, `$group` aggregation for stats, and explicit indexes on `bookingId`, `status`, and `pujaDate` keeps payloads tiny (10 records per page) and response times fast regardless of total dataset size.

### Q7. How do you prevent race conditions if two admins click "Advance" on the same booking at the exact same moment?
**Answer:** Right now, both requests pass the `status` they intend to move *to* (e.g., `{ status: "Confirmed" }`). Inside the transaction, the first request commits `Pending → Confirmed`. When the second request reads `booking.status`, it sees `"Confirmed"` and `validateTransition("Confirmed", "Confirmed")` rejects it with **HTTP 409** (`SAME_STATUS`) instead of accidentally jumping it to `Puja Started`! Because the API is explicit about the target status (`{ status: "Confirmed" }`) rather than a blind `"advance"` RPC, duplicate clicks are naturally idempotency-safe against double-advancing.

### Q8. How did you handle security in search queries and WhatsApp message rendering?
**Answer:** Two key places:
1. **Regex Injection (ReDoS):** On the server, user search terms are passed through `escapeRegex()` before creating a MongoDB `RegExp`, so inputs like `.*+(` cannot crash or slow down queries.
2. **XSS Protection:** On the frontend, rendering WhatsApp `*bold*` formatting in `WhatsAppBubble.tsx` splits strings into safe React text and `<strong>` nodes instead of using `dangerouslySetInnerHTML`, so even if a devotee name or template contains `<script>` tags, React escapes them safely.

### Q9. Why separate Express routes, middleware, controllers, services, and models instead of putting logic directly in route handlers?
**Answer:** Separation of concerns makes the codebase easy to read, test, and evolve:
- **Routes** document the API surface at a glance.
- **Zod middleware** rejects malformed payloads before any business code runs.
- **Controllers** stay tiny and handle only HTTP status codes and JSON responses.
- **Services** hold pure business rules and transactions, so they can be called from HTTP endpoints, CLI scripts (`seed.ts`), or future background jobs without duplicating logic.

### Q10. Why debounce the search input on the Dashboard?
**Answer:** Without debouncing, typing `"Rudrabhishek"` (12 characters) fires 12 HTTP requests to Express and 12 MongoDB queries in under two seconds—and out-of-order responses can flash stale results. Waiting `300ms` after the user pauses typing cuts API load by ~90% and keeps the UI smooth and responsive.
