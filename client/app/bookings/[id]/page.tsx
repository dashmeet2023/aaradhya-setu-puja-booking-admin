"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, SearchX } from "lucide-react";
import { BookingDetailView } from "@/components/BookingDetailView";
import { EmptyState } from "@/components/EmptyState";
import { DetailSkeleton } from "@/components/Skeletons";
import { ApiClientError, fetchBookingDetail } from "@/lib/api";
import type {
  AdvanceStatusResultDTO,
  BookingDetailDTO,
} from "@/lib/types";

export default function BookingDetailPage() {
  const params = useParams<{ id: string }>();
  const bookingId = decodeURIComponent(params.id ?? "");

  const [detail, setDetail] = useState<BookingDetailDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!bookingId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchBookingDetail(bookingId)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Could not load booking details."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bookingId]);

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
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-xs font-semibold text-maroon-900 shadow-warm transition hover:border-saffron-400 hover:bg-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      {loading ? (
        <DetailSkeleton />
      ) : error || !detail ? (
        <EmptyState
          icon={SearchX}
          title="Booking not found"
          description={error ?? `We couldn't find booking "${bookingId}".`}
        />
      ) : (
        <BookingDetailView detail={detail} onAdvanced={handleAdvanced} />
      )}
    </div>
  );
}
