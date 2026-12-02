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

export type TransitionFailureReason =
  | "SAME_STATUS"
  | "FINAL_STATE"
  | "BACKWARD_MOVE"
  | "SKIPPED_STEP";

export type TransitionValidation =
  | {
      ok: true;
      from: BookingStatus;
      to: BookingStatus;
    }
  | {
      ok: false;
      reason: TransitionFailureReason;
      message: string;
      from: BookingStatus;
      to: BookingStatus;
      allowedNextStatus: BookingStatus | null;
    };

export function isBookingStatus(value: string): value is BookingStatus {
  return (BOOKING_STATUSES as readonly string[]).includes(value);
}

export function isNotifiableStatus(
  status: BookingStatus
): status is NotifiableStatus {
  return status !== "Pending";
}

export function getStatusIndex(status: BookingStatus): number {
  return BOOKING_STATUSES.indexOf(status);
}

export function isFinalStatus(status: BookingStatus): boolean {
  return getStatusIndex(status) === BOOKING_STATUSES.length - 1;
}

export function getNextStatus(current: BookingStatus): BookingStatus | null {
  const index = getStatusIndex(current);
  if (index < 0 || index >= BOOKING_STATUSES.length - 1) {
    return null;
  }
  return BOOKING_STATUSES[index + 1] ?? null;
}

export function shouldTriggerNotification(
  status: BookingStatus
): status is NotifiableStatus {
  return isNotifiableStatus(status);
}

export function validateTransition(
  from: BookingStatus,
  to: BookingStatus
): TransitionValidation {
  const fromIndex = getStatusIndex(from);
  const toIndex = getStatusIndex(to);
  const allowedNextStatus = getNextStatus(from);

  if (from === to) {
    return {
      ok: false,
      reason: "SAME_STATUS",
      message: allowedNextStatus
        ? `Booking is already in "${from}" status. Next allowed status is "${allowedNextStatus}".`
        : `Booking is already in final status "${from}" and cannot transition further.`,
      from,
      to,
      allowedNextStatus,
    };
  }

  if (allowedNextStatus === null) {
    return {
      ok: false,
      reason: "FINAL_STATE",
      message: `Booking is already at final status "${from}" and cannot move to "${to}".`,
      from,
      to,
      allowedNextStatus: null,
    };
  }

  if (toIndex < fromIndex) {
    return {
      ok: false,
      reason: "BACKWARD_MOVE",
      message: `Backward transition from "${from}" to "${to}" is not allowed. Next allowed status is "${allowedNextStatus}".`,
      from,
      to,
      allowedNextStatus,
    };
  }

  if (toIndex > fromIndex + 1) {
    return {
      ok: false,
      reason: "SKIPPED_STEP",
      message: `Skipping steps from "${from}" to "${to}" is not allowed. Next allowed status is "${allowedNextStatus}".`,
      from,
      to,
      allowedNextStatus,
    };
  }

  return {
    ok: true,
    from,
    to,
  };
}

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return validateTransition(from, to).ok;
}
