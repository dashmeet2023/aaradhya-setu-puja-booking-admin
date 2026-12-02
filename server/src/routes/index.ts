import { Router } from "express";
import { bookingRouter } from "./bookingRoutes";
import { notificationRouter } from "./notificationRoutes";
import { statsRouter } from "./statsRoutes";
import { templateRouter } from "./templateRoutes";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "aaradhya-setu-api",
    timestamp: new Date().toISOString(),
  });
});

apiRouter.use("/bookings", bookingRouter);
apiRouter.use("/notifications", notificationRouter);
apiRouter.use("/templates", templateRouter);
apiRouter.use("/stats", statsRouter);
