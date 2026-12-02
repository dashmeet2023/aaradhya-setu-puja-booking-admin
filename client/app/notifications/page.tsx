"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FilterX,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { BubblesSkeleton } from "@/components/Skeletons";
import { useToast } from "@/components/ToastProvider";
import { WhatsAppBubble } from "@/components/WhatsAppBubble";
import { ApiClientError, fetchNotifications } from "@/lib/api";
import type { PaginatedNotificationsDTO } from "@/lib/types";
import { NOTIFIABLE_STATUSES, type NotifiableStatus } from "@/lib/workflow";

const PAGE_LIMIT = 15;

export default function NotificationsPage() {
  const { showToast } = useToast();

  const [bookingIdInput, setBookingIdInput] = useState("");
  const [debouncedBookingId, setDebouncedBookingId] = useState("");
  const [statusFilter, setStatusFilter] = useState<NotifiableStatus | "">("");
  const [page, setPage] = useState(1);

  const [response, setResponse] = useState<PaginatedNotificationsDTO | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedBookingId(bookingIdInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [bookingIdInput]);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications({
        bookingId: debouncedBookingId || undefined,
        status: statusFilter,
        page,
        limit: PAGE_LIMIT,
      });
      setResponse(data);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Could not load notification history.";
      setError(msg);
      showToast({
        type: "error",
        title: "Failed to load notifications",
        description: msg,
      });
    } finally {
      setLoading(false);
    }
  }, [debouncedBookingId, statusFilter, page, showToast]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const hasFilters = Boolean(bookingIdInput.trim() || statusFilter);
  const items = response?.data ?? [];
  const pagination = response?.pagination;

  function clearFilters() {
    setBookingIdInput("");
    setDebouncedBookingId("");
    setStatusFilter("");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-saffron-700">
            Devotee Communications
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-maroon-950 sm:text-3xl">
            WhatsApp Notification Log
          </h1>
          <p className="mt-1 text-sm text-[#6B4E50]">
            Every automated message rendered and dispatched on status
            transitions (mock WhatsApp provider).
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadNotifications()}
          className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-xs font-semibold text-maroon-900 shadow-warm transition hover:border-saffron-300 hover:bg-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Log</span>
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-cream-300/80 bg-cream-50 p-4 shadow-warm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C6D70]" />
            <input
              type="search"
              aria-label="Filter notifications by booking ID"
              placeholder="Filter by Booking ID (e.g. AS-1001)…"
              value={bookingIdInput}
              onChange={(e) => setBookingIdInput(e.target.value)}
              className="w-full rounded-xl border border-cream-300 bg-white py-2 pl-9 pr-3 text-sm text-maroon-950 placeholder:text-[#9A7E80] outline-none transition focus:border-saffron-500 focus:ring-2 focus:ring-saffron-200"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              aria-label="Filter notifications by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as NotifiableStatus | "");
                setPage(1);
              }}
              className="w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm text-maroon-950 outline-none transition focus:border-saffron-500 focus:ring-2 focus:ring-saffron-200"
            >
              <option value="">All Trigger Statuses</option>
              {NOTIFIABLE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end sm:col-span-2">
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-maroon-50 px-3 py-2 text-xs font-semibold text-maroon-800 transition hover:bg-maroon-100"
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            ) : (
              <span className="text-xs font-medium text-[#7D6163]">
                {pagination ? `${pagination.total} messages` : ""}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* WhatsApp Chat Window */}
      <section className="overflow-hidden rounded-2xl border border-cream-300/90 shadow-warm">
        {/* WhatsApp-style header bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1F5E4B] px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-saffron-200 ring-1 ring-white/25">
              <MessageSquareText className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">
                Aaradhya Setu · WhatsApp Dispatch
              </p>
              <p className="text-[11px] text-emerald-100/85">
                Automated transactional alerts · Mock WhatsApp Provider
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-emerald-50">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{pagination?.total ?? 0} delivered</span>
          </span>
        </div>

        {/* Chat Canvas */}
        <div className="whatsapp-canvas min-h-[360px] p-4 sm:p-6">
          {loading ? (
            <BubblesSkeleton />
          ) : error ? (
            <EmptyState
              icon={MessageSquareText}
              title="Could not load notifications"
              description={error}
              actionLabel="Retry"
              onAction={() => void loadNotifications()}
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon={MessageSquareText}
              title="No notifications found"
              description="No WhatsApp notifications match the selected booking ID or status filter."
              actionLabel={hasFilters ? "Reset Filters" : undefined}
              onAction={hasFilters ? clearFilters : undefined}
            />
          ) : (
            <div className="space-y-5">
              {items.map((item) => (
                <WhatsAppBubble
                  key={item.id}
                  bookingId={item.bookingId}
                  showBookingLink
                  message={item.message}
                  recipientPhone={item.recipientPhone}
                  status={item.status}
                  deliveryStatus={item.deliveryStatus}
                  createdAt={item.createdAt}
                />
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination && pagination.total > 0 ? (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-cream-200 bg-cream-50 px-5 py-3.5 text-xs text-[#6B4E50] sm:flex-row">
            <p>
              Page{" "}
              <span className="font-semibold text-maroon-950">
                {pagination.page}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-maroon-950">
                {pagination.totalPages}
              </span>{" "}
              · {pagination.total} total notifications
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-cream-300 bg-white px-2.5 py-1.5 font-semibold text-maroon-900 hover:border-saffron-400 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-cream-300 bg-white px-2.5 py-1.5 font-semibold text-maroon-900 hover:border-saffron-400 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
