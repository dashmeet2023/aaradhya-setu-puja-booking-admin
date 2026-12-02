import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";
import { BOOKING_STATUSES, type BookingStatus } from "../lib/workflow";

export interface IStatusHistoryEntry {
  status: BookingStatus;
  changedAt: Date;
}

export interface IBooking {
  bookingId: string;
  devoteeName: string;
  phone: string;
  pujaName: string;
  pujaDate: Date;
  amount: number;
  status: BookingStatus;
  statusHistory: IStatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export type BookingDocument = HydratedDocument<IBooking>;

const statusHistorySchema = new Schema<IStatusHistoryEntry>(
  {
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      required: true,
    },
    changedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
  },
  { _id: false }
);

const bookingSchema = new Schema<IBooking>(
  {
    bookingId: {
      type: String,
      required: true,
      trim: true,
    },
    devoteeName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    pujaName: {
      type: String,
      required: true,
      trim: true,
    },
    pujaDate: {
      type: Date,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      required: true,
      default: "Pending",
    },
    statusHistory: {
      type: [statusHistorySchema],
      required: true,
      default: () => [{ status: "Pending", changedAt: new Date() }],
    },
  },
  {
    timestamps: true,
  }
);

// Explicit indexes for server-side search, filtering, and sorting
bookingSchema.index({ bookingId: 1 }, { unique: true });
bookingSchema.index({ status: 1 });
bookingSchema.index({ pujaDate: -1 });
bookingSchema.index({ status: 1, pujaDate: -1 });
bookingSchema.index({ pujaName: 1 });

export const Booking: Model<IBooking> =
  (mongoose.models.Booking as Model<IBooking> | undefined) ??
  mongoose.model<IBooking>("Booking", bookingSchema);
