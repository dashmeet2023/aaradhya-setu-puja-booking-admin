import { Router } from "express";
import { listNotificationsController } from "../controllers/notificationController";
import { notificationsQuerySchema } from "../lib/validators";
import { asyncHandler, validate } from "../middleware/validate";

export const notificationRouter = Router();

notificationRouter.get(
  "/",
  validate({ query: notificationsQuerySchema }),
  asyncHandler(listNotificationsController)
);
