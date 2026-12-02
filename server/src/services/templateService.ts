import type mongoose from "mongoose";
import type { NotificationTemplateDTO } from "../lib/types";
import { NOTIFIABLE_STATUSES, type NotifiableStatus } from "../lib/workflow";
import {
  NotificationTemplate,
  type INotificationTemplate,
} from "../models/NotificationTemplate";

type LeanTemplate = INotificationTemplate & { _id: mongoose.Types.ObjectId };

function serializeTemplate(doc: LeanTemplate): NotificationTemplateDTO {
  return {
    id: doc._id.toString(),
    status: doc.status,
    channel: doc.channel,
    body: doc.body,
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function listTemplates(): Promise<NotificationTemplateDTO[]> {
  const docs = await NotificationTemplate.find().lean();
  const orderMap = new Map<NotifiableStatus, number>(
    NOTIFIABLE_STATUSES.map((status, idx) => [status, idx])
  );

  return docs
    .map((doc) => serializeTemplate(doc as LeanTemplate))
    .sort(
      (a, b) => (orderMap.get(a.status) ?? 99) - (orderMap.get(b.status) ?? 99)
    );
}

export async function updateTemplate(
  status: NotifiableStatus,
  body: string
): Promise<NotificationTemplateDTO> {
  const updated = await NotificationTemplate.findOneAndUpdate(
    { status },
    { $set: { body, channel: "whatsapp" } },
    { new: true, upsert: true, runValidators: true }
  ).lean();

  if (!updated) {
    throw new Error(`Failed to update template for status "${status}"`);
  }

  return serializeTemplate(updated as LeanTemplate);
}
