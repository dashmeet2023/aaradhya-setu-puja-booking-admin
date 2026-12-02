import cors from "cors";
import express, { type Express } from "express";
import { env } from "./config/env";
import { connectDatabase } from "./lib/db";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { asyncHandler } from "./middleware/validate";
import { apiRouter } from "./routes";

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, "");
}

export function createApp(): Express {
  const app = express();

  const allowedOrigins = env.CLIENT_ORIGIN.split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests without Origin header (curl, health checks, server-to-server)
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = normalizeOrigin(origin);
        if (allowedOrigins.includes(normalized) || allowedOrigins.includes("*")) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      optionsSuccessStatus: 204,
    })
  );

  app.use(express.json({ limit: "1mb" }));

  // Lightweight request logging
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const durationMs = Date.now() - start;
      console.info(
        `[HTTP] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`
      );
    });
    next();
  });

  // Lazily connect & reuse cached MongoDB connection on first request (essential for Vercel serverless)
  app.use(
    "/api",
    asyncHandler(async (_req, _res, next) => {
      await connectDatabase();
      next();
    }),
    apiRouter
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
