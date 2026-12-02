import type {
  AdvanceStatusResultDTO,
  BookingDetailDTO,
  BookingDTO,
  BookingSortField,
  CreateBookingPayload,
  NotificationTemplateDTO,
  PaginatedBookingsDTO,
  PaginatedNotificationsDTO,
  StatsDTO,
} from "./types";
import type { BookingStatus, NotifiableStatus } from "./workflow";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:4000";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => null)) as
    | { error?: string; details?: unknown }
    | null;

  if (!response.ok) {
    throw new ApiClientError(
      payload?.error || `Request failed (${response.status})`,
      response.status,
      payload?.details
    );
  }

  return payload as T;
}

export interface ListBookingsParams {
  search?: string;
  status?: BookingStatus | "";
  puja?: string;
  from?: string;
  to?: string;
  sort?: BookingSortField;
  order?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export async function fetchBookings(
  params: ListBookingsParams
): Promise<PaginatedBookingsDTO> {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.puja) searchParams.set("puja", params.puja);
  if (params.from) searchParams.set("from", params.from);
  if (params.to) searchParams.set("to", params.to);
  if (params.sort) searchParams.set("sort", params.sort);
  if (params.order) searchParams.set("order", params.order);
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));

  const qs = searchParams.toString();
  return request<PaginatedBookingsDTO>(`/api/bookings${qs ? `?${qs}` : ""}`);
}

export async function createBooking(
  payload: CreateBookingPayload
): Promise<{ booking: BookingDTO }> {
  return request<{ booking: BookingDTO }>("/api/bookings", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchBookingDetail(id: string): Promise<BookingDetailDTO> {
  return request<BookingDetailDTO>(`/api/bookings/${encodeURIComponent(id)}`);
}

export async function advanceBookingStatus(
  id: string,
  status: BookingStatus
): Promise<AdvanceStatusResultDTO> {
  return request<AdvanceStatusResultDTO>(
    `/api/bookings/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
}

export interface ListNotificationsParams {
  bookingId?: string;
  status?: NotifiableStatus | "";
  deliveryStatus?: "sent" | "failed" | "";
  page?: number;
  limit?: number;
}

export async function fetchNotifications(
  params: ListNotificationsParams
): Promise<PaginatedNotificationsDTO> {
  const searchParams = new URLSearchParams();
  if (params.bookingId) searchParams.set("bookingId", params.bookingId);
  if (params.status) searchParams.set("status", params.status);
  if (params.deliveryStatus)
    searchParams.set("deliveryStatus", params.deliveryStatus);
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));

  const qs = searchParams.toString();
  return request<PaginatedNotificationsDTO>(
    `/api/notifications${qs ? `?${qs}` : ""}`
  );
}

export async function fetchTemplates(): Promise<{
  data: NotificationTemplateDTO[];
}> {
  return request<{ data: NotificationTemplateDTO[] }>("/api/templates");
}

export async function updateTemplate(
  status: NotifiableStatus,
  body: string
): Promise<{ template: NotificationTemplateDTO }> {
  return request<{ template: NotificationTemplateDTO }>(
    `/api/templates/${encodeURIComponent(status)}`,
    {
      method: "PUT",
      body: JSON.stringify({ body }),
    }
  );
}

export async function fetchStats(): Promise<StatsDTO> {
  return request<StatsDTO>("/api/stats");
}
