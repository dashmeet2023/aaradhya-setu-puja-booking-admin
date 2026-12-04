import { Router } from "express";
import mongoose from "mongoose";
import { isDatabaseConnected } from "../lib/db";
import { asyncHandler } from "../middleware/validate";
import { bookingRouter } from "./bookingRoutes";
import { notificationRouter } from "./notificationRoutes";
import { statsRouter } from "./statsRoutes";
import { templateRouter } from "./templateRoutes";

export const apiRouter = Router();

apiRouter.get(
  "/health",
  asyncHandler(async (_req, res) => {
    const connected = isDatabaseConnected();
    if (connected && mongoose.connection.db) {
      await mongoose.connection.db.command({ ping: 1 });
    }

    res.status(connected ? 200 : 503).json({
      status: connected ? "ok" : "error",
      db: connected ? "connected" : "disconnected",
      service: "aaradhya-setu-api",
      timestamp: new Date().toISOString(),
    });
  })
);

apiRouter.use("/bookings", bookingRouter);
apiRouter.use("/notifications", notificationRouter);
apiRouter.use("/templates", templateRouter);
apiRouter.use("/stats", statsRouter);
