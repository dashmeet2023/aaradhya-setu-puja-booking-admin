import type { BookingStatus, NotifiableStatus } from "./workflow";

export type DeliveryStatus = "sent" | "failed";
export type NotificationChannel = "whatsapp";

export interface StatusHistoryItemDTO {
  status: BookingStatus;
  changedAt: string;
}

export interface BookingDTO {
  id: string;
  bookingId: string;
  devoteeName: string;
  phone: string;
  pujaName: string;
  pujaDate: string;
  amount: number;
  status: BookingStatus;
  statusHistory: StatusHistoryItemDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationDTO {
  id: string;
  bookingId: string;
  status: NotifiableStatus;
  channel: NotificationChannel;
  message: string;
  recipientPhone: string;
  deliveryStatus: DeliveryStatus;
  createdAt: string;
}

export interface NotificationTemplateDTO {
  id: string;
  status: NotifiableStatus;
  channel: NotificationChannel;
  body: string;
  updatedAt: string;
}

export interface PaginationDTO {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedBookingsDTO {
  data: BookingDTO[];
  pagination: PaginationDTO;
  pujas: string[];
}

export interface PaginatedNotificationsDTO {
  data: NotificationDTO[];
  pagination: PaginationDTO;
}

export interface BookingDetailDTO {
  booking: BookingDTO;
  notifications: NotificationDTO[];
}

export interface AdvanceStatusResultDTO {
  booking: BookingDTO;
  notification: NotificationDTO | null;
}

export interface StatsDTO {
  countsByStatus: Record<BookingStatus, number>;
  totalBookings: number;
  totalRevenue: number;
  totalNotifications: number;
  pujas: string[];
}

export type BookingSortField =
  | "bookingId"
  | "devoteeName"
  | "pujaName"
  | "pujaDate"
  | "amount"
  | "status"
  | "createdAt";

export interface CreateBookingPayload {
  devoteeName: string;
  phone: string;
  pujaName: string;
  pujaDate: string;
  amount: number;
}
