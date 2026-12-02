import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";
import { NOTIFIABLE_STATUSES, type NotifiableStatus } from "../lib/workflow";
import type { DeliveryStatus, NotificationChannel } from "../lib/notifier";

export interface INotification {
  bookingId: string;
  status: NotifiableStatus;
  channel: NotificationChannel;
  message: string;
  recipientPhone: string;
  deliveryStatus: DeliveryStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type NotificationDocument = HydratedDocument<INotification>;

const notificationSchema = new Schema<INotification>(
  {
    bookingId: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: NOTIFIABLE_STATUSES,
      required: true,
    },
    channel: {
      type: String,
      enum: ["whatsapp"],
      required: true,
      default: "whatsapp",
    },
    message: {
      type: String,
      required: true,
    },
    recipientPhone: {
      type: String,
      required: true,
      trim: true,
    },
    deliveryStatus: {
      type: String,
      enum: ["sent", "failed"],
      required: true,
      default: "sent",
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ bookingId: 1, createdAt: -1 });
notificationSchema.index({ status: 1, createdAt: -1 });
notificationSchema.index({ createdAt: -1 });

export const Notification: Model<INotification> =
  (mongoose.models.Notification as Model<INotification> | undefined) ??
  mongoose.model<INotification>("Notification", notificationSchema);
