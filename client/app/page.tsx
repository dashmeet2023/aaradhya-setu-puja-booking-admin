"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilterX,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { BookingDrawer } from "@/components/BookingDrawer";
import { CreateBookingModal } from "@/components/CreateBookingModal";
import { EmptyState } from "@/components/EmptyState";
import { BookingsTableSkeleton } from "@/components/Skeletons";
import { StatCards } from "@/components/StatCards";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { ApiClientError, fetchBookings, fetchStats } from "@/lib/api";
import { formatDate, formatINR } from "@/lib/format";
import type {
  AdvanceStatusResultDTO,
  BookingDTO,
  BookingSortField,
  PaginatedBookingsDTO,
  StatsDTO,
} from "@/lib/types";
import { BOOKING_STATUSES, type BookingStatus } from "@/lib/workflow";

const PAGE_LIMIT = 10;

export default function DashboardPage() {
  const { showToast } = useToast();

  // Filter, sort & pagination state
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "">("");
  const [pujaFilter, setPujaFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortField, setSortField] = useState<BookingSortField>("pujaDate");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  // Data state
  const [stats, setStats] = useState<StatsDTO | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [bookingsResponse, setBookingsResponse] =
    useState<PaginatedBookingsDTO | null>(null);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);

  // Modals / Drawer
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
    null
  );
  const [createOpen, setCreateOpen] = useState(false);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await fetchStats();
      setStats(data);
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : "Could not load dashboard stats.";
      showToast({ type: "error", title: "Stats unavailable", description: msg });
    } finally {
      setStatsLoading(false);
    }
  }, [showToast]);

  const loadBookings = useCallback(async () => {
    setTableLoading(true);
    setTableError(null);
    try {
      const res = await fetchBookings({
        search: debouncedSearch || undefined,
        status: statusFilter,
        puja: pujaFilter || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
        sort: sortField,
        order: sortOrder,
        page,
        limit: PAGE_LIMIT,
      });
      setBookingsResponse(res);
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : "Could not load bookings.";
      setTableError(msg);
      showToast({
        type: "error",
        title: "Failed to load bookings",
        description: msg,
      });
    } finally {
      setTableLoading(false);
    }
  }, [
    debouncedSearch,
    statusFilter,
    pujaFilter,
    fromDate,
    toDate,
    sortField,
    sortOrder,
    page,
    showToast,
  ]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const hasActiveFilters = Boolean(
    searchInput.trim() || statusFilter || pujaFilter || fromDate || toDate
  );

  function clearFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("");
    setPujaFilter("");
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  function toggleSort(field: BookingSortField) {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder(field === "amount" || field === "pujaDate" ? "desc" : "asc");
    }
    setPage(1);
  }

  function renderSortIcon(field: BookingSortField) {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />;
    }
    return sortOrder === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-saffron-600" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-saffron-600" />
    );
  }

  function handleStatusChanged(_result: AdvanceStatusResultDTO) {
    void loadStats();
    void loadBookings();
  }

  function handleBookingCreated(booking: BookingDTO) {
    void loadStats();
    void loadBookings();
    setSelectedBookingId(booking.bookingId);
  }

  const bookings = bookingsResponse?.data ?? [];
  const pagination = bookingsResponse?.pagination;
  const availablePujas = bookingsResponse?.pujas ?? stats?.pujas ?? [];

  const startItem =
    pagination && pagination.total > 0
      ? (pagination.page - 1) * pagination.limit + 1
      : 0;
  const endItem = pagination
    ? Math.min(pagination.page * pagination.limit, pagination.total)
    : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-saffron-700">
            Temple Seva Operations
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-maroon-950 sm:text-3xl">
            Puja Bookings Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#6B4E50]">
            Track devotee sankalps, advance ritual statuses safely, and dispatch
            WhatsApp updates automatically.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              void loadStats();
              void loadBookings();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-xs font-semibold text-maroon-900 shadow-warm transition hover:border-saffron-300 hover:bg-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-saffron-500 px-4 py-2.5 text-xs font-semibold text-white shadow-warm transition hover:bg-saffron-600"
          >
            <Plus className="h-4 w-4" />
            <span>New Booking</span>
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <StatCards
        stats={stats}
        loading={statsLoading}
        activeStatus={statusFilter}
        onSelectStatus={(nextStatus) => {
          setStatusFilter(nextStatus);
          setPage(1);
        }}
      />

      {/* Filter Toolbar + Table Container */}
      <section className="overflow-hidden rounded-2xl border border-cream-300/80 bg-cream-50 shadow-warm">
        {/* Filter Bar */}
        <div className="border-b border-cream-200 bg-white/75 p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12">
            {/* Search */}
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C6D70]" />
              <input
                type="search"
                aria-label="Search bookings"
                placeholder="Search ID, devotee, phone, or puja…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full rounded-xl border border-cream-300 bg-cream-50/70 py-2 pl-9 pr-3 text-sm text-maroon-950 placeholder:text-[#9A7E80] outline-none transition focus:border-saffron-500 focus:bg-white focus:ring-2 focus:ring-saffron-200"
              />
            </div>

            {/* Status Filter */}
            <div className="lg:col-span-2">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as BookingStatus | "");
                  setPage(1);
                }}
                className="w-full rounded-xl border border-cream-300 bg-cream-50/70 px-3 py-2 text-sm text-maroon-950 outline-none transition focus:border-saffron-500 focus:bg-white focus:ring-2 focus:ring-saffron-200"
              >
                <option value="">All Statuses</option>
                {BOOKING_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {/* Puja Filter */}
            <div className="lg:col-span-2">
              <select
                aria-label="Filter by puja"
                value={pujaFilter}
                onChange={(e) => {
                  setPujaFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-cream-300 bg-cream-50/70 px-3 py-2 text-sm text-maroon-950 outline-none transition focus:border-saffron-500 focus:bg-white focus:ring-2 focus:ring-saffron-200"
              >
                <option value="">All Pujas</option>
                {availablePujas.map((puja) => (
                  <option key={puja} value={puja}>
                    {puja}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-2 lg:col-span-4">
              <input
                type="date"
                aria-label="Puja date from"
                title="Puja date from"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-cream-300 bg-cream-50/70 px-2.5 py-2 text-xs text-maroon-950 outline-none transition focus:border-saffron-500 focus:bg-white focus:ring-2 focus:ring-saffron-200"
              />
              <input
                type="date"
                aria-label="Puja date to"
                title="Puja date to"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-cream-300 bg-cream-50/70 px-2.5 py-2 text-xs text-maroon-950 outline-none transition focus:border-saffron-500 focus:bg-white focus:ring-2 focus:ring-saffron-200"
              />
            </div>
          </div>

          {/* Active filter strip + mobile sort */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#6B4E50]">
              <span>
                {pagination
                  ? `${pagination.total} matching booking${pagination.total === 1 ? "" : "s"}`
                  : "Loading bookings…"}
              </span>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 rounded-lg bg-maroon-50 px-2.5 py-1 font-semibold text-maroon-800 transition hover:bg-maroon-100"
                >
                  <FilterX className="h-3.5 w-3.5" />
                  Clear filters
                </button>
              ) : null}
            </div>

            {/* Mobile sort control */}
            <div className="flex items-center gap-1.5 md:hidden">
              <span className="text-[#7D6163]">Sort:</span>
              <select
                aria-label="Sort bookings"
                value={`${sortField}:${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split(":") as [
                    BookingSortField,
                    "asc" | "desc",
                  ];
                  setSortField(field);
                  setSortOrder(order);
                  setPage(1);
                }}
                className="rounded-lg border border-cream-300 bg-white px-2 py-1 text-xs font-medium text-maroon-900"
              >
                <option value="pujaDate:desc">Date (Newest)</option>
                <option value="pujaDate:asc">Date (Oldest)</option>
                <option value="amount:desc">Amount (High → Low)</option>
                <option value="amount:asc">Amount (Low → High)</option>
                <option value="bookingId:asc">Booking ID (Asc)</option>
                <option value="devoteeName:asc">Devotee (A → Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table / Cards Content */}
        {tableLoading ? (
          <BookingsTableSkeleton />
        ) : tableError ? (
          <div className="p-6">
            <EmptyState
              icon={Sparkles}
              title="Unable to connect to booking server"
              description={tableError}
              actionLabel="Try Again"
              onAction={() => void loadBookings()}
            />
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Search}
              title="No matching puja bookings"
              description="No bookings match your current search or filter criteria. Try broadening your filters or clear them to view all bookings."
              actionLabel={hasActiveFilters ? "Clear Filters" : undefined}
              onAction={hasActiveFilters ? clearFilters : undefined}
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-cream-200 text-left text-sm">
                <thead className="bg-cream-100/90 text-[11px] font-bold uppercase tracking-wider text-maroon-900/80">
                  <tr>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleSort("bookingId")}
                        className="inline-flex items-center gap-1 hover:text-saffron-700"
                      >
                        <span>Booking ID</span>
                        {renderSortIcon("bookingId")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleSort("devoteeName")}
                        className="inline-flex items-center gap-1 hover:text-saffron-700"
                      >
                        <span>Devotee</span>
                        {renderSortIcon("devoteeName")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleSort("pujaName")}
                        className="inline-flex items-center gap-1 hover:text-saffron-700"
                      >
                        <span>Puja</span>
                        {renderSortIcon("pujaName")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleSort("pujaDate")}
                        className="inline-flex items-center gap-1 hover:text-saffron-700"
                      >
                        <span>Puja Date</span>
                        {renderSortIcon("pujaDate")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("amount")}
                        className="inline-flex items-center gap-1 hover:text-saffron-700"
                      >
                        <span>Amount</span>
                        {renderSortIcon("amount")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleSort("status")}
                        className="inline-flex items-center gap-1 hover:text-saffron-700"
                      >
                        <span>Status</span>
                        {renderSortIcon("status")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200/80 bg-white">
                  {bookings.map((booking) => (
                    <tr
                      key={booking.id}
                      onClick={() => setSelectedBookingId(booking.bookingId)}
                      className="group cursor-pointer transition hover:bg-saffron-50/45"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-maroon-900">
                        {booking.bookingId}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-maroon-950">
                          {booking.devoteeName}
                        </p>
                        <p className="text-xs text-[#7D6163]">
                          {booking.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#3C2124]">
                        {booking.pujaName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-[#5D4245]">
                        {formatDate(booking.pujaDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-maroon-950">
                        {formatINR(booking.amount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <StatusBadge status={booking.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBookingId(booking.bookingId);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-cream-300 bg-cream-50 px-2.5 py-1.5 text-xs font-semibold text-maroon-900 transition group-hover:border-saffron-400 group-hover:bg-saffron-500 group-hover:text-white"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-3 p-3 md:hidden">
              {bookings.map((booking) => (
                <button
                  key={booking.id}
                  type="button"
                  onClick={() => setSelectedBookingId(booking.bookingId)}
                  className="block w-full rounded-2xl border border-cream-300/80 bg-white p-4 text-left shadow-warm transition active:scale-[0.99] hover:border-saffron-400"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-maroon-900 px-2 py-0.5 font-mono text-[11px] font-bold text-cream-50">
                      {booking.bookingId}
                    </span>
                    <StatusBadge status={booking.status} />
                  </div>

                  <p className="mt-2.5 font-serif text-base font-bold text-maroon-950">
                    {booking.devoteeName}
                  </p>
                  <p className="text-xs font-medium text-saffron-800">
                    {booking.pujaName}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-cream-200 pt-2.5 text-xs text-[#6B4E50]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-saffron-600" />
                      {formatDate(booking.pujaDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3 text-emerald-700" />
                      {booking.phone}
                    </span>
                    <span className="font-serif text-sm font-bold text-maroon-950">
                      {formatINR(booking.amount)}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Pagination Footer */}
            {pagination ? (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-cream-200 bg-cream-50/90 px-4 py-3.5 text-xs text-[#6B4E50] sm:flex-row">
                <p>
                  Showing{" "}
                  <span className="font-semibold text-maroon-950">
                    {startItem}–{endItem}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-maroon-950">
                    {pagination.total}
                  </span>{" "}
                  bookings
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-cream-300 bg-white px-2.5 py-1.5 font-semibold text-maroon-900 transition hover:border-saffron-400 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>

                  <span className="px-2.5 font-semibold text-maroon-950">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-cream-300 bg-white px-2.5 py-1.5 font-semibold text-maroon-900 transition hover:border-saffron-400 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </section>

      {/* Slide-over Booking Details Drawer */}
      <BookingDrawer
        bookingId={selectedBookingId}
        onClose={() => setSelectedBookingId(null)}
        onStatusChanged={handleStatusChanged}
      />

      {/* Create New Booking Modal */}
      <CreateBookingModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleBookingCreated}
      />
    </div>
  );
}
