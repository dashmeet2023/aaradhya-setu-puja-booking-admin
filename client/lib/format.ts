import type { BookingStatus } from "./workflow";

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatDateTime(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatTime(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export interface StatusStyle {
  label: BookingStatus;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
  borderAccent: string;
  softBg: string;
  description: string;
}

export const STATUS_STYLES: Record<BookingStatus, StatusStyle> = {
  Pending: {
    label: "Pending",
    shortLabel: "Pending",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-200",
    dotClass: "bg-amber-500",
    borderAccent: "border-l-amber-500",
    softBg: "bg-amber-50/70",
    description: "Awaiting sankalp verification & pandit confirmation",
  },
  Confirmed: {
    label: "Confirmed",
    shortLabel: "Confirmed",
    badgeClass: "bg-saffron-50 text-saffron-900 border-saffron-200",
    dotClass: "bg-saffron-500",
    borderAccent: "border-l-saffron-500",
    softBg: "bg-saffron-50/70",
    description: "Confirmed with panditji assigned for the ritual",
  },
  "Puja Started": {
    label: "Puja Started",
    shortLabel: "Started",
    badgeClass: "bg-maroon-50 text-maroon-900 border-maroon-200",
    dotClass: "bg-maroon-600",
    borderAccent: "border-l-maroon-600",
    softBg: "bg-maroon-50/70",
    description: "Vedic mantras and sankalp underway at the temple",
  },
  "Puja Completed": {
    label: "Puja Completed",
    shortLabel: "Completed",
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
    dotClass: "bg-emerald-600",
    borderAccent: "border-l-emerald-600",
    softBg: "bg-emerald-50/70",
    description: "Puja rituals completed & prasad blessed",
  },
  "Video Available": {
    label: "Video Available",
    shortLabel: "Video Ready",
    badgeClass: "bg-teal-50 text-teal-900 border-teal-200",
    dotClass: "bg-teal-600",
    borderAccent: "border-l-teal-600",
    softBg: "bg-teal-50/70",
    description: "Sacred puja recording ready & delivered to devotee",
  },
};
