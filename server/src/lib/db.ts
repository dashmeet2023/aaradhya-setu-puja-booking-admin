import dns from "dns";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import type { MongoMemoryReplSet } from "mongodb-memory-server";
import { env } from "../config/env";
import { AppError } from "./errors";
import { Booking } from "../models/Booking";
import { Notification } from "../models/Notification";
import { NotificationTemplate } from "../models/NotificationTemplate";

interface RuntimeState {
  uri: string;
  pid: number;
  startedAt: string;
}

export interface DatabaseConnectionInfo {
  mode: "external" | "memory-replset" | "shared-memory-replset";
  uri: string;
}

interface GlobalMongoCache {
  promise: Promise<DatabaseConnectionInfo> | null;
  info: DatabaseConnectionInfo | null;
  replSet: MongoMemoryReplSet | null;
  ownsMemoryServer: boolean;
  collectionsEnsured: boolean;
}

declare global {
  // eslint-disable-next-line no-var
  var __aaradhyaMongoCache: GlobalMongoCache | undefined;
}

function getCache(): GlobalMongoCache {
  if (!globalThis.__aaradhyaMongoCache) {
    globalThis.__aaradhyaMongoCache = {
      promise: null,
      info: null,
      replSet: null,
      ownsMemoryServer: false,
      collectionsEnsured: false,
    };
  }
  return globalThis.__aaradhyaMongoCache;
}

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
  const cache = getCache();
  if (cache.collectionsEnsured) return;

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
  cache.collectionsEnsured = true;
}

async function establishConnection(): Promise<DatabaseConnectionInfo> {
  const cache = getCache();
  const isVercel = Boolean(process.env.VERCEL);
  const isProduction = env.NODE_ENV === "production";

  // 1. External MongoDB URI (Atlas / managed replica set)
  if (env.MONGODB_URI) {
    try {
      await mongoose.connect(env.MONGODB_URI, {
        dbName: env.DB_NAME,
        serverSelectionTimeoutMS: 10000,
      });
    } catch (error) {
      const errCode =
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code?: unknown }).code)
          : "";
      const errSyscall =
        typeof error === "object" && error !== null && "syscall" in error
          ? String((error as { syscall?: unknown }).syscall)
          : "";

      if (
        !isVercel &&
        env.MONGODB_URI.startsWith("mongodb+srv://") &&
        (errSyscall === "querySrv" || errCode === "ECONNREFUSED")
      ) {
        console.warn(
          "[DB] Local DNS refused SRV lookup; retrying via 1.1.1.1 / 8.8.8.8..."
        );
        dns.setServers(["1.1.1.1", "8.8.8.8"]);
        await mongoose.connect(env.MONGODB_URI, {
          dbName: env.DB_NAME,
          serverSelectionTimeoutMS: 10000,
        });
      } else {
        throw error;
      }
    }
    cache.ownsMemoryServer = false;
    await ensureCollectionsAndIndexes();
    console.info("[DB] Connected to external MongoDB via MONGODB_URI");
    const info: DatabaseConnectionInfo = {
      mode: "external",
      uri: "MONGODB_URI",
    };
    cache.info = info;
    return info;
  }

  // 2. Never boot MongoMemoryReplSet on Vercel or in production
  if (isVercel || isProduction) {
    throw new AppError(
      "MONGODB_URI environment variable is required in production/Vercel deployments. MongoMemoryReplSet is only used for local development.",
      500
    );
  }

  // 3. Reuse an already-running local MongoMemoryReplSet (e.g., `npm run seed` while `npm run dev` is active)
  const runtime = readRuntimeState();
  if (runtime) {
    const reused = await tryConnectExisting(runtime.uri);
    if (reused) {
      cache.ownsMemoryServer = false;
      await ensureCollectionsAndIndexes();
      console.info(
        `[DB] Connected to running local MongoMemoryReplSet (pid ${runtime.pid})`
      );
      const info: DatabaseConnectionInfo = {
        mode: "shared-memory-replset",
        uri: runtime.uri,
      };
      cache.info = info;
      return info;
    }
    removeRuntimeState();
  }

  // 4. Local fallback: dynamically import mongodb-memory-server so Vercel never bundles it
  const dbPath = getDbPath();
  fs.mkdirSync(dbPath, { recursive: true });

  console.info(
    `[DB] Starting persistent MongoMemoryReplSet (WiredTiger) at ${dbPath} on port ${env.MONGO_MEMORY_PORT}...`
  );

  const memoryServerModuleName = "mongodb-memory-server";
  const memoryServerModule = (await import(
    memoryServerModuleName
  )) as typeof import("mongodb-memory-server");

  const replSet = await memoryServerModule.MongoMemoryReplSet.create({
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

  cache.replSet = replSet;
  cache.ownsMemoryServer = true;
  writeRuntimeState(uri);
  await ensureCollectionsAndIndexes();

  console.info(`[DB] MongoMemoryReplSet ready at ${uri}`);
  const info: DatabaseConnectionInfo = { mode: "memory-replset", uri };
  cache.info = info;
  return info;
}

/**
 * Lazily connects to MongoDB and caches the connection & in-flight promise
 * on globalThis so warm Vercel serverless invocations reuse it without reconnecting.
 */
export async function connectDatabase(): Promise<DatabaseConnectionInfo> {
  const cache = getCache();

  if (mongoose.connection.readyState === 1 && cache.info) {
    return cache.info;
  }

  if (!cache.promise) {
    cache.promise = establishConnection()
      .catch((error) => {
        cache.info = null;
        throw error;
      })
      .finally(() => {
        cache.promise = null;
      });
  }

  return cache.promise;
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export async function disconnectDatabase(): Promise<void> {
  const cache = getCache();

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  if (cache.ownsMemoryServer && cache.replSet) {
    // CRITICAL: doCleanup: false preserves ./.data/db across restarts!
    await cache.replSet.stop({ doCleanup: false });
    cache.replSet = null;
    cache.ownsMemoryServer = false;
    removeRuntimeState();
    console.info(
      "[DB] Stopped local MongoMemoryReplSet (data persisted in ./.data)"
    );
  }

  cache.promise = null;
  cache.info = null;
  cache.collectionsEnsured = false;
}
