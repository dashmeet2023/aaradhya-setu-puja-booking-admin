import type { Server } from "http";
import app from "./app";
import { env } from "./config/env";
import { connectDatabase, disconnectDatabase } from "./lib/db";
import { ensureInitialData } from "./services/seedService";

let server: Server | null = null;
let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`\n[Server] Received ${signal}. Shutting down gracefully...`);

  try {
    if (server) {
      await new Promise<void>((resolve) => {
        server?.close(() => resolve());
      });
    }
    await disconnectDatabase();
    process.exit(0);
  } catch (error) {
    console.error("[Server] Error during shutdown:", error);
    process.exit(1);
  }
}

async function startLocalServer(): Promise<void> {
  await connectDatabase();
  await ensureInitialData();

  server = app.listen(env.PORT, () => {
    console.info(
      `[Server] Aaradhya Setu API listening on http://localhost:${env.PORT}/api`
    );
  });

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
}

// Only bind a local port when NOT running as a Vercel serverless function
if (!process.env.VERCEL && require.main === module) {
  startLocalServer().catch(async (error) => {
    console.error("[Server] Failed to start:", error);
    await disconnectDatabase().catch(() => undefined);
    process.exit(1);
  });
}

export default app;
