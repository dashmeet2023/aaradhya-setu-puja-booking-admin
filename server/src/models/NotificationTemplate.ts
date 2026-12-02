import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";
import { NOTIFIABLE_STATUSES, type NotifiableStatus } from "../lib/workflow";
import type { NotificationChannel } from "../lib/notifier";

export interface INotificationTemplate {
  status: NotifiableStatus;
  channel: NotificationChannel;
  body: string;
  createdAt: Date;
  updatedAt: Date;
}

export type NotificationTemplateDocument =
  HydratedDocument<INotificationTemplate>;

const notificationTemplateSchema = new Schema<INotificationTemplate>(
  {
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
    body: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

notificationTemplateSchema.index({ status: 1 }, { unique: true });

export const NotificationTemplate: Model<INotificationTemplate> =
  (mongoose.models.NotificationTemplate as
    | Model<INotificationTemplate>
    | undefined) ??
  mongoose.model<INotificationTemplate>(
    "NotificationTemplate",
    notificationTemplateSchema
  );
