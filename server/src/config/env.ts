import path from "path";
import dotenv from "dotenv";

// Load server/.env first (takes precedence), then repo root .env if present
const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");
dotenv.config({ path: path.join(REPO_ROOT, "server", ".env") });
dotenv.config({ path: path.join(REPO_ROOT, ".env") });

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  PORT: parsePositiveInt(process.env.PORT, 4000),
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN ?? "http://localhost:3000",
  MONGODB_URI: process.env.MONGODB_URI?.trim() || undefined,
  MONGO_MEMORY_PORT: parsePositiveInt(process.env.MONGO_MEMORY_PORT, 27019),
  DB_NAME: process.env.MONGO_DB_NAME?.trim() || "aaradhya-setu",
  DATA_DIR: process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.join(REPO_ROOT, ".data"),
} as const;
