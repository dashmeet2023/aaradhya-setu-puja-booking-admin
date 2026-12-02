import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { env } from "../config/env";
import { Booking } from "../models/Booking";
import { Notification } from "../models/Notification";
import { NotificationTemplate } from "../models/NotificationTemplate";

interface RuntimeState {
  uri: string;
  pid: number;
  startedAt: string;
}

let replSet: MongoMemoryReplSet | null = null;
let ownsMemoryServer = false;
let activeUri: string | null = null;

function getDbPath(): string {
  return path.join(env.DATA_DIR, "db");
}

function getRuntimeFilePath(): string {
  return path.join(env.DATA_DIR, ".runtime.json");
}

function readRuntimeState(): RuntimeState | null {
  try {
    const filePath = getRuntimeFilePath();
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw) as Partial<RuntimeState>;
    if (typeof parsed.uri === "string" && typeof parsed.pid === "number") {
      return {
        uri: parsed.uri,
        pid: parsed.pid,
        startedAt:
          typeof parsed.startedAt === "string"
            ? parsed.startedAt
            : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeRuntimeState(uri: string): void {
  fs.mkdirSync(env.DATA_DIR, { recursive: true });
  const payload: RuntimeState = {
    uri,
    pid: process.pid,
    startedAt: new Date().toISOString(),
  };
  fs.writeFileSync(
    getRuntimeFilePath(),
    JSON.stringify(payload, null, 2),
    "utf-8"
  );
}

function removeRuntimeState(): void {
  try {
    const filePath = getRuntimeFilePath();
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Ignore cleanup errors on exit
  }
}

async function tryConnectExisting(uri: string): Promise<boolean> {
  try {
    await mongoose.connect(uri, {
      dbName: env.DB_NAME,
      serverSelectionTimeoutMS: 2000,
    });
    return true;
  } catch {
    await mongoose.disconnect().catch(() => undefined);
    return false;
  }
}

async function ensureCollectionsAndIndexes(): Promise<void> {
  // Pre-creating collections guarantees multi-document MongoDB transactions
  // never fail due to implicit collection creation inside a session.
  await Promise.all([
    Booking.createCollection(),
    NotificationTemplate.createCollection(),
    Notification.createCollection(),
  ]);
  await Promise.all([
    Booking.createIndexes(),
    NotificationTemplate.createIndexes(),
    Notification.createIndexes(),
  ]);
}

export interface DatabaseConnectionInfo {
  mode: "external" | "memory-replset" | "shared-memory-replset";
  uri: string;
}

export async function connectDatabase(): Promise<DatabaseConnectionInfo> {
  if (mongoose.connection.readyState === 1 && activeUri) {
    return {
      mode: env.MONGODB_URI
        ? "external"
        : ownsMemoryServer
          ? "memory-replset"
          : "shared-memory-replset",
      uri: activeUri,
    };
  }

  // 1. External MongoDB URI if configured
  if (env.MONGODB_URI) {
    await mongoose.connect(env.MONGODB_URI, {
      dbName: env.DB_NAME,
    });
    activeUri = env.MONGODB_URI;
    ownsMemoryServer = false;
    await ensureCollectionsAndIndexes();
    console.info("[DB] Connected to external MongoDB via MONGODB_URI");
    return { mode: "external", uri: activeUri };
  }

  // 2. Reuse an already-running local MongoMemoryReplSet (e.g. `npm run seed` while `npm run dev` is active)
  const runtime = readRuntimeState();
  if (runtime) {
    const reused = await tryConnectExisting(runtime.uri);
    if (reused) {
      activeUri = runtime.uri;
      ownsMemoryServer = false;
      await ensureCollectionsAndIndexes();
      console.info(
        `[DB] Connected to running local MongoMemoryReplSet (pid ${runtime.pid})`
      );
      return { mode: "shared-memory-replset", uri: activeUri };
    }
    removeRuntimeState();
  }

  // 3. Start persistent MongoMemoryReplSet backed by ./.data/db
  const dbPath = getDbPath();
  fs.mkdirSync(dbPath, { recursive: true });

  console.info(
    `[DB] Starting persistent MongoMemoryReplSet (WiredTiger) at ${dbPath} on port ${env.MONGO_MEMORY_PORT}...`
  );

  replSet = await MongoMemoryReplSet.create({
    replSet: {
      count: 1,
      name: "rs0",
      storageEngine: "wiredTiger",
      dbName: env.DB_NAME,
    },
    instanceOpts: [
      {
        port: env.MONGO_MEMORY_PORT,
        dbPath,
        storageEngine: "wiredTiger",
      },
    ],
  });

  await replSet.waitUntilRunning();
  const uri = replSet.getUri(env.DB_NAME);

  await mongoose.connect(uri, {
    dbName: env.DB_NAME,
  });

  activeUri = uri;
  ownsMemoryServer = true;
  writeRuntimeState(uri);
  await ensureCollectionsAndIndexes();

  console.info(`[DB] MongoMemoryReplSet ready at ${uri}`);
  return { mode: "memory-replset", uri };
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  if (ownsMemoryServer && replSet) {
    // CRITICAL: doCleanup: false preserves ./.data/db across restarts!
    await replSet.stop({ doCleanup: false });
    replSet = null;
    ownsMemoryServer = false;
    removeRuntimeState();
    console.info("[DB] Stopped local MongoMemoryReplSet (data persisted in ./.data)");
  }

  activeUri = null;
}
