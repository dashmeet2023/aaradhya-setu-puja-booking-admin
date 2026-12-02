import type { FilterQuery } from "mongoose";
import type { PaginatedNotificationsDTO } from "../lib/types";
import type { NotificationsQuery } from "../lib/validators";
import { Notification, type INotification } from "../models/Notification";
import { serializeNotification } from "./bookingService";
import type mongoose from "mongoose";

type LeanNotification = INotification & { _id: mongoose.Types.ObjectId };

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listNotifications(
  query: NotificationsQuery
): Promise<PaginatedNotificationsDTO> {
  const filter: FilterQuery<INotification> = {};

  if (query.bookingId) {
    filter.bookingId = new RegExp(escapeRegex(query.bookingId), "i");
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.deliveryStatus) {
    filter.deliveryStatus = query.deliveryStatus;
  }

  const skip = (query.page - 1) * query.limit;

  const [docs, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Notification.countDocuments(filter),
  ]);

  return {
    data: docs.map((doc) => serializeNotification(doc as LeanNotification)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}
