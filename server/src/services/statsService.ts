import type { StatsDTO } from "../lib/types";
import { BOOKING_STATUSES, type BookingStatus } from "../lib/workflow";
import { Booking } from "../models/Booking";
import { Notification } from "../models/Notification";

interface StatusAggregationRow {
  _id: BookingStatus;
  count: number;
  revenue: number;
}

export async function getStats(): Promise<StatsDTO> {
  const [grouped, totalNotifications, distinctPujas] = await Promise.all([
    Booking.aggregate<StatusAggregationRow>([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          revenue: { $sum: "$amount" },
        },
      },
    ]),
    Notification.countDocuments(),
    Booking.distinct("pujaName"),
  ]);

  const countsByStatus: Record<BookingStatus, number> = {
    Pending: 0,
    Confirmed: 0,
    "Puja Started": 0,
    "Puja Completed": 0,
    "Video Available": 0,
  };

  let totalBookings = 0;
  let totalRevenue = 0;

  for (const row of grouped) {
    if ((BOOKING_STATUSES as readonly string[]).includes(row._id)) {
      countsByStatus[row._id] = row.count;
      totalBookings += row.count;
      totalRevenue += row.revenue;
    }
  }

  const pujas = distinctPujas
    .filter((item): item is string => typeof item === "string")
    .sort((a, b) => a.localeCompare(b));

  return {
    countsByStatus,
    totalBookings,
    totalRevenue,
    totalNotifications,
    pujas,
  };
}
