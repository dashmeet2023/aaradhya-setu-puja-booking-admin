export const BOOKING_STATUSES = [
  "Pending",
  "Confirmed",
  "Puja Started",
  "Puja Completed",
  "Video Available",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const NOTIFIABLE_STATUSES = [
  "Confirmed",
  "Puja Started",
  "Puja Completed",
  "Video Available",
] as const;

export type NotifiableStatus = (typeof NOTIFIABLE_STATUSES)[number];

export function getStatusIndex(status: BookingStatus): number {
  return BOOKING_STATUSES.indexOf(status);
}

export function getNextStatus(current: BookingStatus): BookingStatus | null {
  const index = getStatusIndex(current);
  if (index < 0 || index >= BOOKING_STATUSES.length - 1) {
    return null;
  }
  return BOOKING_STATUSES[index + 1] ?? null;
}

export function isFinalStatus(status: BookingStatus): boolean {
  return getStatusIndex(status) === BOOKING_STATUSES.length - 1;
}
