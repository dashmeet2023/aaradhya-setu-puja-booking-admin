"use client";

import { useState } from "react";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  Loader2,
  MessageSquareText,
  Phone,
  Sparkles,
  User,
} from "lucide-react";
import { advanceBookingStatus, ApiClientError } from "@/lib/api";
import { formatDate, formatDateTime, formatINR } from "@/lib/format";
import type {
  AdvanceStatusResultDTO,
  BookingDetailDTO,
} from "@/lib/types";
import { getNextStatus, isFinalStatus } from "@/lib/workflow";
import { StatusBadge } from "./StatusBadge";
import { useToast } from "./ToastProvider";
import { WhatsAppBubble } from "./WhatsAppBubble";
import { WorkflowStepper } from "./WorkflowStepper";

interface BookingDetailViewProps {
  detail: BookingDetailDTO;
  onAdvanced: (result: AdvanceStatusResultDTO) => void;
}

export function BookingDetailView({
  detail,
  onAdvanced,
}: BookingDetailViewProps) {
  const { booking, notifications } = detail;
  const [advancing, setAdvancing] = useState(false);
  const { showToast } = useToast();

  const nextStatus = getNextStatus(booking.status);
  const atFinalState = isFinalStatus(booking.status);

  async function handleAdvance() {
    if (!nextStatus || advancing) return;
    setAdvancing(true);
    try {
      const result = await advanceBookingStatus(booking.bookingId, nextStatus);
      onAdvanced(result);
      showToast({
        type: "success",
        title: `Moved ${booking.bookingId} to ${result.booking.status}`,
        description: result.notification
          ? `WhatsApp notification sent to ${result.notification.recipientPhone}.`
          : "Status history updated.",
      });
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Could not advance booking status.";
      showToast({
        type: "error",
        title: "Status transition failed",
        description: message,
      });
    } finally {
      setAdvancing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <div className="rounded-2xl border border-cream-300/80 bg-gradient-to-br from-cream-50 via-white to-saffron-50/40 p-5 shadow-warm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-lg bg-maroon-900 px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-cream-50">
                {booking.bookingId}
              </span>
              <StatusBadge status={booking.status} size="md" />
            </div>
            <h2 className="mt-2.5 font-serif text-xl font-bold text-maroon-950 sm:text-2xl">
              {booking.pujaName}
            </h2>
          </div>

          <div className="rounded-xl border border-gold-500/30 bg-saffron-50/80 px-3.5 py-2 text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-saffron-800">
              Dakshina
            </p>
            <p className="font-serif text-xl font-bold text-maroon-950">
              {formatINR(booking.amount)}
            </p>
          </div>
        </div>

        {/* Info Grid */}
        <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-cream-200 pt-4 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-2.5">
            <User className="mt-0.5 h-4 w-4 shrink-0 text-saffron-600" />
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-[#7D6163]">
                Devotee
              </dt>
              <dd className="font-semibold text-maroon-950">
                {booking.devoteeName}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-saffron-600" />
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-[#7D6163]">
                WhatsApp Number
              </dt>
              <dd className="font-semibold text-maroon-950">{booking.phone}</dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-saffron-600" />
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-[#7D6163]">
                Puja Date
              </dt>
              <dd className="font-semibold text-maroon-950">
                {formatDate(booking.pujaDate)}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <IndianRupee className="mt-0.5 h-4 w-4 shrink-0 text-saffron-600" />
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-[#7D6163]">
                Booked On
              </dt>
              <dd className="font-medium text-[#4D3436]">
                {formatDateTime(booking.createdAt)}
              </dd>
            </div>
          </div>
        </dl>
      </div>

      {/* Visual 5-Step Workflow Stepper */}
      <WorkflowStepper currentStatus={booking.status} />

      {/* Advance Status CTA */}
      <div className="rounded-2xl border border-saffron-200/90 bg-saffron-50/60 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold text-maroon-950">
              <Sparkles className="h-4 w-4 text-saffron-600" />
              {atFinalState ? "Workflow Complete" : "Next Ritual Step"}
            </p>
            <p className="mt-0.5 text-xs text-[#6B4E50]">
              {atFinalState
                ? "This booking has reached Video Available — no further transitions are allowed."
                : `Advancing updates status, logs history, and dispatches the "${nextStatus}" WhatsApp message in one MongoDB transaction.`}
            </p>
          </div>

          <button
            type="button"
            disabled={atFinalState || advancing}
            onClick={() => void handleAdvance()}
            data-testid="advance-status-btn"
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition ${
              atFinalState
                ? "cursor-not-allowed border border-teal-200 bg-teal-50 text-teal-800 opacity-85"
                : "bg-saffron-500 text-white hover:bg-saffron-600 active:scale-[0.99] disabled:opacity-60"
            }`}
          >
            {advancing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Updating…</span>
              </>
            ) : atFinalState ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Final Step Reached</span>
              </>
            ) : (
              <>
                <span>Advance to {nextStatus}</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Status Timeline */}
      <section className="rounded-2xl border border-cream-300/80 bg-cream-50 p-5">
        <h3 className="flex items-center gap-2 font-serif text-base font-bold text-maroon-950">
          <Clock className="h-4 w-4 text-saffron-600" />
          Status Timeline
        </h3>
        <ol className="mt-4 space-y-3 border-l-2 border-saffron-200 pl-4">
          {booking.statusHistory.map((item, idx) => (
            <li key={`${item.status}-${idx}`} className="relative">
              <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-cream-50 bg-saffron-500" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={item.status} />
                <time className="text-xs text-[#6F5355]">
                  {formatDateTime(item.changedAt)}
                </time>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Booking Notifications */}
      <section className="overflow-hidden rounded-2xl border border-cream-300/80 bg-cream-50">
        <div className="flex items-center justify-between border-b border-cream-200 px-5 py-3.5">
          <h3 className="flex items-center gap-2 font-serif text-base font-bold text-maroon-950">
            <MessageSquareText className="h-4 w-4 text-emerald-700" />
            WhatsApp Notifications
          </h3>
          <span className="rounded-full bg-cream-200 px-2.5 py-0.5 text-xs font-semibold text-maroon-900">
            {notifications.length} sent
          </span>
        </div>

        <div className="whatsapp-canvas p-4 sm:p-5">
          {notifications.length === 0 ? (
            <div className="rounded-xl border border-cream-300/80 bg-white/90 px-4 py-6 text-center text-xs text-[#6B4E50]">
              No WhatsApp notifications sent yet. <strong>Pending</strong>{" "}
              bookings do not trigger messages — advance to{" "}
              <strong>Confirmed</strong> to send the first notification.
            </div>
          ) : (
            <div className="space-y-4">
              {notifications.map((notification) => (
                <WhatsAppBubble
                  key={notification.id}
                  message={notification.message}
                  recipientPhone={notification.recipientPhone}
                  status={notification.status}
                  deliveryStatus={notification.deliveryStatus}
                  createdAt={notification.createdAt}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
