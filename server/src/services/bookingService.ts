import mongoose, { type ClientSession, type FilterQuery, type SortOrder } from "mongoose";
import { ConflictError, NotFoundError } from "../lib/errors";
import { defaultNotifier, type Notifier } from "../lib/notifier";
import { DEFAULT_TEMPLATES, renderTemplate } from "../lib/templates";
import type {
  AdvanceStatusResultDTO,
  BookingDetailDTO,
  BookingDTO,
  NotificationDTO,
  PaginatedBookingsDTO,
} from "../lib/types";
import type { BookingsQuery, CreateBookingInput } from "../lib/validators";
import {
  shouldTriggerNotification,
  validateTransition,
  type BookingStatus,
} from "../lib/workflow";
import { Booking, type IBooking } from "../models/Booking";
import { Notification, type INotification } from "../models/Notification";
import { NotificationTemplate } from "../models/NotificationTemplate";

type LeanBooking = IBooking & { _id: mongoose.Types.ObjectId };
type LeanNotification = INotification & { _id: mongoose.Types.ObjectId };

export function serializeBooking(doc: LeanBooking): BookingDTO {
  return {
    id: doc._id.toString(),
    bookingId: doc.bookingId,
    devoteeName: doc.devoteeName,
    phone: doc.phone,
    pujaName: doc.pujaName,
    pujaDate: doc.pujaDate.toISOString(),
    amount: doc.amount,
    status: doc.status,
    statusHistory: doc.statusHistory.map((entry) => ({
      status: entry.status,
      changedAt: entry.changedAt.toISOString(),
    })),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeNotification(doc: LeanNotification): NotificationDTO {
  return {
    id: doc._id.toString(),
    bookingId: doc.bookingId,
    status: doc.status,
    channel: doc.channel,
    message: doc.message,
    recipientPhone: doc.recipientPhone,
    deliveryStatus: doc.deliveryStatus,
    createdAt: doc.createdAt.toISOString(),
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildBookingIdentifierFilter(id: string): FilterQuery<IBooking> {
  const trimmed = id.trim();
  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    return {
      $or: [
        { _id: new mongoose.Types.ObjectId(trimmed) },
        { bookingId: trimmed.toUpperCase() },
      ],
    };
  }
  return { bookingId: trimmed.toUpperCase() };
}

async function generateNextBookingId(): Promise<string> {
  const bookings = await Booking.find(
    { bookingId: /^AS-\d+$/ },
    { bookingId: 1 }
  ).lean();

  let maxNum = 1000;
  for (const item of bookings) {
    const parsed = Number.parseInt(item.bookingId.replace("AS-", ""), 10);
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return `AS-${maxNum + 1}`;
}

export async function listBookings(
  query: BookingsQuery
): Promise<PaginatedBookingsDTO> {
  const filter: FilterQuery<IBooking> = {};

  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { bookingId: safeRegex },
      { devoteeName: safeRegex },
      { phone: safeRegex },
      { pujaName: safeRegex },
    ];
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.puja) {
    filter.pujaName = new RegExp(`^${escapeRegex(query.puja)}$`, "i");
  }

  if (query.from || query.to) {
    const dateRange: { $gte?: Date; $lte?: Date } = {};
    if (query.from) {
      const start = new Date(query.from);
      start.setUTCHours(0, 0, 0, 0);
      dateRange.$gte = start;
    }
    if (query.to) {
      const end = new Date(query.to);
      end.setUTCHours(23, 59, 59, 999);
      dateRange.$lte = end;
    }
    filter.pujaDate = dateRange;
  }

  const sortDir: SortOrder = query.order === "asc" ? 1 : -1;
  const sortSpec: Record<string, SortOrder> = {
    [query.sort]: sortDir,
    _id: -1,
  };

  const skip = (query.page - 1) * query.limit;

  const [docs, total, distinctPujas] = await Promise.all([
    Booking.find(filter).sort(sortSpec).skip(skip).limit(query.limit).lean(),
    Booking.countDocuments(filter),
    Booking.distinct("pujaName"),
  ]);

  const pujas = distinctPujas
    .filter((item): item is string => typeof item === "string")
    .sort((a, b) => a.localeCompare(b));

  return {
    data: docs.map((doc) => serializeBooking(doc as LeanBooking)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
    pujas,
  };
}

export async function createBooking(
  input: CreateBookingInput
): Promise<BookingDTO> {
  const bookingId = await generateNextBookingId();
  const now = new Date();

  const created = await Booking.create({
    bookingId,
    devoteeName: input.devoteeName,
    phone: input.phone,
    pujaName: input.pujaName,
    pujaDate: input.pujaDate,
    amount: input.amount,
    status: "Pending",
    statusHistory: [{ status: "Pending", changedAt: now }],
  });

  return serializeBooking(created.toObject() as LeanBooking);
}

export async function getBookingWithNotifications(
  id: string
): Promise<BookingDetailDTO> {
  const booking = await Booking.findOne(buildBookingIdentifierFilter(id)).lean();
  if (!booking) {
    throw new NotFoundError(`Booking "${id}" not found`);
  }

  const notifications = await Notification.find({
    bookingId: booking.bookingId,
  })
    .sort({ createdAt: -1, _id: -1 })
    .lean();

  return {
    booking: serializeBooking(booking as LeanBooking),
    notifications: notifications.map((item) =>
      serializeNotification(item as LeanNotification)
    ),
  };
}

export async function advanceBookingStatus(
  id: string,
  requestedStatus: BookingStatus,
  notifier: Notifier = defaultNotifier
): Promise<AdvanceStatusResultDTO> {
  const session: ClientSession = await mongoose.startSession();

  try {
    let result: AdvanceStatusResultDTO | null = null;

    await session.withTransaction(async () => {
      const booking = await Booking.findOne(
        buildBookingIdentifierFilter(id)
      ).session(session);

      if (!booking) {
        throw new NotFoundError(`Booking "${id}" not found`);
      }

      const validation = validateTransition(booking.status, requestedStatus);
      if (!validation.ok) {
        throw new ConflictError(validation.message, {
          reason: validation.reason,
          currentStatus: validation.from,
          requestedStatus: validation.to,
          allowedNextStatus: validation.allowedNextStatus,
        });
      }

      const now = new Date();
      booking.status = requestedStatus;
      booking.statusHistory.push({
        status: requestedStatus,
        changedAt: now,
      });
      await booking.save({ session });

      let createdNotification: LeanNotification | null = null;

      if (shouldTriggerNotification(requestedStatus)) {
        const templateDoc = await NotificationTemplate.findOne({
          status: requestedStatus,
        }).session(session);

        const fallbackTemplate = DEFAULT_TEMPLATES.find(
          (tpl) => tpl.status === requestedStatus
        );
        const templateBody = templateDoc?.body ?? fallbackTemplate?.body;

        if (!templateBody) {
          throw new NotFoundError(
            `Notification template for status "${requestedStatus}" is missing`
          );
        }

        const renderedMessage = renderTemplate(templateBody, {
          devoteeName: booking.devoteeName,
          pujaName: booking.pujaName,
          bookingId: booking.bookingId,
          pujaDate: booking.pujaDate,
        });

        const deliveryStatus = await notifier.send(
          booking.phone,
          renderedMessage
        );

        const [inserted] = await Notification.create(
          [
            {
              bookingId: booking.bookingId,
              status: requestedStatus,
              channel: notifier.channel,
              message: renderedMessage,
              recipientPhone: booking.phone,
              deliveryStatus,
            },
          ],
          { session }
        );

        if (inserted) {
          createdNotification = inserted.toObject() as LeanNotification;
        }
      }

      result = {
        booking: serializeBooking(booking.toObject() as LeanBooking),
        notification: createdNotification
          ? serializeNotification(createdNotification)
          : null,
      };
    });

    if (!result) {
      throw new Error("Transaction did not produce a booking status result");
    }

    return result;
  } finally {
    await session.endSession();
  }
}
