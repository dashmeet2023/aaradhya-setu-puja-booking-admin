"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, X } from "lucide-react";
import { ApiClientError, fetchBookingDetail } from "@/lib/api";
import type {
  AdvanceStatusResultDTO,
  BookingDetailDTO,
} from "@/lib/types";
import { BookingDetailView } from "./BookingDetailView";
import { DetailSkeleton } from "./Skeletons";

interface BookingDrawerProps {
  bookingId: string | null;
  onClose: () => void;
  onStatusChanged: (result: AdvanceStatusResultDTO) => void;
}

export function BookingDrawer({
  bookingId,
  onClose,
  onStatusChanged,
}: BookingDrawerProps) {
  const [detail, setDetail] = useState<BookingDetailDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!bookingId) {
      setDetail(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchBookingDetail(bookingId)
      .then((res) => {
        if (!cancelled) {
          setDetail(res);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load booking details."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  useEffect(() => {
    if (!bookingId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [bookingId, onClose]);

  if (!bookingId) return null;

  function handleAdvanced(result: AdvanceStatusResultDTO) {
    setDetail((prev) => {
      if (!prev) return prev;
      return {
        booking: result.booking,
        notifications: result.notification
          ? [result.notification, ...prev.notifications]
          : prev.notifications,
      };
    });
    onStatusChanged(result);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Booking details for ${bookingId}`}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-maroon-950/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Slide-over panel */}
      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-cream-300 bg-cream-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-cream-300/80 bg-cream-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 className="font-serif text-lg font-bold text-maroon-950">
              Booking Details
            </h2>
            <Link
              href={`/bookings/${encodeURIComponent(bookingId)}`}
              className="inline-flex items-center gap-1 rounded-lg border border-cream-300 bg-white px-2.5 py-1 text-xs font-semibold text-maroon-800 transition hover:border-saffron-400 hover:text-saffron-700"
            >
              <span>Full page</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-[#6B4E50] transition hover:bg-cream-200 hover:text-maroon-950"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <DetailSkeleton />
          ) : error ? (
            <div className="rounded-2xl border border-maroon-200 bg-maroon-50 p-5 text-sm text-maroon-900">
              {error}
            </div>
          ) : detail ? (
            <BookingDetailView detail={detail} onAdvanced={handleAdvanced} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
