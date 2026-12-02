import { z } from "zod";
import { BOOKING_STATUSES, NOTIFIABLE_STATUSES } from "./workflow";

export const bookingStatusSchema = z.enum(BOOKING_STATUSES);
export const notifiableStatusSchema = z.enum(NOTIFIABLE_STATUSES);

export const BOOKING_SORT_FIELDS = [
  "bookingId",
  "devoteeName",
  "pujaName",
  "pujaDate",
  "amount",
  "status",
  "createdAt",
] as const;

export type BookingSortField = (typeof BOOKING_SORT_FIELDS)[number];

export const createBookingSchema = z.object({
  devoteeName: z
    .string()
    .trim()
    .min(2, "Devotee name must be at least 2 characters")
    .max(100, "Devotee name must be under 100 characters"),
  phone: z
    .string()
    .trim()
    .regex(
      /^\+?[0-9\s-]{10,16}$/,
      "Enter a valid phone number (e.g. +91 98765 43210)"
    ),
  pujaName: z
    .string()
    .trim()
    .min(2, "Puja name must be at least 2 characters")
    .max(100, "Puja name must be under 100 characters"),
  pujaDate: z.coerce
    .date()
    .refine((d) => !Number.isNaN(d.getTime()), "Please provide a valid puja date"),
  amount: z.coerce
    .number()
    .int("Amount must be a whole number in INR")
    .min(101, "Minimum dakshina amount is ₹101")
    .max(500000, "Amount cannot exceed ₹5,00,000"),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const updateBookingStatusSchema = z.object({
  status: bookingStatusSchema,
});

export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;

export const updateTemplateSchema = z.object({
  body: z
    .string()
    .trim()
    .min(10, "Template message must be at least 10 characters")
    .max(1500, "Template message cannot exceed 1500 characters"),
});

export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;

export const templateStatusParamSchema = z.object({
  status: notifiableStatusSchema,
});

const optionalDateString = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined))
  .refine(
    (val) => val === undefined || !Number.isNaN(new Date(val).getTime()),
    "Invalid date format (expected YYYY-MM-DD)"
  );

export const bookingsQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  status: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined))
    .pipe(bookingStatusSchema.optional()),
  puja: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  from: optionalDateString,
  to: optionalDateString,
  sort: z.enum(BOOKING_SORT_FIELDS).optional().default("pujaDate"),
  order: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export type BookingsQuery = z.infer<typeof bookingsQuerySchema>;

export const notificationsQuerySchema = z.object({
  bookingId: z
    .string()
    .trim()
    .max(50)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  status: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined))
    .pipe(notifiableStatusSchema.optional()),
  deliveryStatus: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined))
    .pipe(z.enum(["sent", "failed"]).optional()),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export type NotificationsQuery = z.infer<typeof notificationsQuerySchema>;
