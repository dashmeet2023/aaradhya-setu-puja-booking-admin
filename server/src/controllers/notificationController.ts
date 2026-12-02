import type { Request, Response } from "express";
import type { NotificationsQuery } from "../lib/validators";
import { getValidated } from "../middleware/validate";
import * as notificationService from "../services/notificationService";

export async function listNotificationsController(
  _req: Request,
  res: Response
): Promise<void> {
  const { query } = getValidated<unknown, NotificationsQuery>(res);
  const result = await notificationService.listNotifications(query);
  res.json(result);
}
