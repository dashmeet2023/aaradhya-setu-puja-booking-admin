"use client";

import { IndianRupee, MessageCircle } from "lucide-react";
import { formatINR, STATUS_STYLES } from "@/lib/format";
import type { StatsDTO } from "@/lib/types";
import { BOOKING_STATUSES, type BookingStatus } from "@/lib/workflow";
import { StatCardsSkeleton } from "./Skeletons";

interface StatCardsProps {
  stats: StatsDTO | null;
  loading: boolean;
  activeStatus: BookingStatus | "";
  onSelectStatus: (status: BookingStatus | "") => void;
}

export function StatCards({
  stats,
  loading,
  activeStatus,
  onSelectStatus,
}: StatCardsProps) {
  if (loading && !stats) {
    return <StatCardsSkeleton />;
  }

  return (
    <section aria-label="Booking summary statistics">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {/* Revenue Hero Card */}
        <button
          type="button"
          onClick={() => onSelectStatus("")}
          className={`col-span-2 flex flex-col justify-between rounded-2xl border p-4 text-left shadow-warm transition sm:col-span-1 xl:col-span-1 ${
            activeStatus === ""
              ? "border-gold-500/60 bg-gradient-to-br from-maroon-800 via-maroon-900 to-maroon-950 text-cream-50 ring-2 ring-saffron-400/50"
              : "border-maroon-800/40 bg-gradient-to-br from-maroon-800 to-maroon-950 text-cream-50 hover:brightness-105"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-400">
              Total Revenue
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-saffron-300">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-serif text-xl font-bold tracking-tight text-white sm:text-2xl">
            {stats ? formatINR(stats.totalRevenue) : "₹0"}
          </p>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-cream-200/80">
            <span>{stats?.totalBookings ?? 0} bookings</span>
            <span className="inline-flex items-center gap-1 text-gold-400">
              <MessageCircle className="h-3 w-3" />
              {stats?.totalNotifications ?? 0}
            </span>
          </div>
        </button>

        {/* 5 Clickable Status Cards */}
        {BOOKING_STATUSES.map((status) => {
          const style = STATUS_STYLES[status];
          const count = stats?.countsByStatus[status] ?? 0;
          const isSelected = activeStatus === status;

          return (
            <button
              key={status}
              type="button"
              onClick={() => onSelectStatus(isSelected ? "" : status)}
              className={`group flex flex-col justify-between rounded-2xl border border-l-4 bg-cream-50 p-4 text-left shadow-warm transition ${
                style.borderAccent
              } ${
                isSelected
                  ? "border-saffron-400 bg-saffron-50/70 ring-2 ring-saffron-400/50"
                  : "border-cream-300/80 hover:border-saffron-300 hover:bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-maroon-900/80">
                  {style.shortLabel}
                </span>
                <span className={`h-2.5 w-2.5 rounded-full ${style.dotClass}`} />
              </div>

              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-serif text-2xl font-bold text-maroon-950">
                  {count}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wide text-saffron-700 opacity-80 group-hover:opacity-100">
                  {isSelected ? "Filtered" : "Filter"}
                </span>
              </div>

              <p className="mt-1 truncate text-[11px] text-[#7A5E60]">
                {status}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
