import { DEFAULT_TEMPLATES, renderTemplate } from "../lib/templates";
import {
  BOOKING_STATUSES,
  shouldTriggerNotification,
  type BookingStatus,
} from "../lib/workflow";
import { Booking, type IStatusHistoryEntry } from "../models/Booking";
import { Notification } from "../models/Notification";
import { NotificationTemplate } from "../models/NotificationTemplate";

interface SeedBookingBlueprint {
  devoteeName: string;
  phone: string;
  pujaName: string;
  amount: number;
  status: BookingStatus;
  /** Days offset from today (negative = past, positive = upcoming) */
  dayOffset: number;
}

const SEED_BLUEPRINTS: readonly SeedBookingBlueprint[] = [
  // Pending (6)
  {
    devoteeName: "Aarav Sharma",
    phone: "+91 98112 45021",
    pujaName: "Rudrabhishek",
    amount: 5100,
    status: "Pending",
    dayOffset: 6,
  },
  {
    devoteeName: "Priya Deshmukh",
    phone: "+91 98204 71832",
    pujaName: "Satyanarayan Katha",
    amount: 3100,
    status: "Pending",
    dayOffset: 8,
  },
  {
    devoteeName: "Sureshbhai Patel",
    phone: "+91 98980 33412",
    pujaName: "Lakshmi Puja",
    amount: 2100,
    status: "Pending",
    dayOffset: 5,
  },
  {
    devoteeName: "Ananya Chatterjee",
    phone: "+91 98301 66290",
    pujaName: "Navgraha Shanti",
    amount: 7100,
    status: "Pending",
    dayOffset: 10,
  },
  {
    devoteeName: "Devendra Chauhan",
    phone: "+91 97172 88940",
    pujaName: "Maha Mrityunjaya Jaap",
    amount: 15100,
    status: "Pending",
    dayOffset: 12,
  },
  {
    devoteeName: "Nisha Kapoor",
    phone: "+91 98103 24981",
    pujaName: "Ganesh Puja",
    amount: 1100,
    status: "Pending",
    dayOffset: 4,
  },

  // Confirmed (7)
  {
    devoteeName: "Rajeshwar Iyer",
    phone: "+91 98401 51209",
    pujaName: "Rudrabhishek",
    amount: 5100,
    status: "Confirmed",
    dayOffset: 3,
  },
  {
    devoteeName: "Meenakshi Nair",
    phone: "+91 98470 77415",
    pujaName: "Satyanarayan Katha",
    amount: 3100,
    status: "Confirmed",
    dayOffset: 2,
  },
  {
    devoteeName: "Vikramaditya Kulkarni",
    phone: "+91 98220 90341",
    pujaName: "Maha Mrityunjaya Jaap",
    amount: 21000,
    status: "Confirmed",
    dayOffset: 7,
  },
  {
    devoteeName: "Kavita Joshi",
    phone: "+91 98290 19843",
    pujaName: "Navgraha Shanti",
    amount: 7100,
    status: "Confirmed",
    dayOffset: 4,
  },
  {
    devoteeName: "Siddharth Malhotra",
    phone: "+91 98111 63208",
    pujaName: "Lakshmi Puja",
    amount: 5100,
    status: "Confirmed",
    dayOffset: 5,
  },
  {
    devoteeName: "Bhavna Shah",
    phone: "+91 98251 44019",
    pujaName: "Griha Pravesh Puja",
    amount: 11000,
    status: "Confirmed",
    dayOffset: 9,
  },
  {
    devoteeName: "Pradeep Mishra",
    phone: "+91 94150 28761",
    pujaName: "Rudrabhishek",
    amount: 2100,
    status: "Confirmed",
    dayOffset: 3,
  },

  // Puja Started (6)
  {
    devoteeName: "Raghavendra Rao",
    phone: "+91 98450 81123",
    pujaName: "Maha Mrityunjaya Jaap",
    amount: 15100,
    status: "Puja Started",
    dayOffset: 0,
  },
  {
    devoteeName: "Deepika Verma",
    phone: "+91 98991 55210",
    pujaName: "Satyanarayan Katha",
    amount: 3100,
    status: "Puja Started",
    dayOffset: 0,
  },
  {
    devoteeName: "Manoj Kumar Gupta",
    phone: "+91 98180 71244",
    pujaName: "Navgraha Shanti",
    amount: 7100,
    status: "Puja Started",
    dayOffset: 0,
  },
  {
    devoteeName: "Swati Gokhale",
    phone: "+91 98231 60927",
    pujaName: "Lakshmi Puja",
    amount: 5100,
    status: "Puja Started",
    dayOffset: 1,
  },
  {
    devoteeName: "Harishchandra Reddy",
    phone: "+91 98481 30294",
    pujaName: "Rudrabhishek",
    amount: 11000,
    status: "Puja Started",
    dayOffset: 0,
  },
  {
    devoteeName: "Shreya Mukherjee",
    phone: "+91 98312 49017",
    pujaName: "Ganesh Puja",
    amount: 1100,
    status: "Puja Started",
    dayOffset: 0,
  },

  // Puja Completed (6)
  {
    devoteeName: "Neha Agarwal",
    phone: "+91 98108 42150",
    pujaName: "Satyanarayan Katha",
    amount: 5100,
    status: "Puja Completed",
    dayOffset: -1,
  },
  {
    devoteeName: "Sunita Tiwari",
    phone: "+91 98260 33189",
    pujaName: "Rudrabhishek",
    amount: 3100,
    status: "Puja Completed",
    dayOffset: -2,
  },
  {
    devoteeName: "Vivek Singhal",
    phone: "+91 98104 99512",
    pujaName: "Maha Mrityunjaya Jaap",
    amount: 21000,
    status: "Puja Completed",
    dayOffset: -1,
  },
  {
    devoteeName: "Pooja Bansal",
    phone: "+91 98711 27654",
    pujaName: "Lakshmi Puja",
    amount: 2100,
    status: "Puja Completed",
    dayOffset: -2,
  },
  {
    devoteeName: "Ashok Kumar Menon",
    phone: "+91 98461 88103",
    pujaName: "Navgraha Shanti",
    amount: 7100,
    status: "Puja Completed",
    dayOffset: -3,
  },
  {
    devoteeName: "Tanvi Deshpande",
    phone: "+91 98209 53218",
    pujaName: "Griha Pravesh Puja",
    amount: 11000,
    status: "Puja Completed",
    dayOffset: -1,
  },

  // Video Available (5)
  {
    devoteeName: "Rekha Choudhary",
    phone: "+91 98291 74105",
    pujaName: "Rudrabhishek",
    amount: 5100,
    status: "Video Available",
    dayOffset: -5,
  },
  {
    devoteeName: "Nikhil Saxena",
    phone: "+91 98117 61820",
    pujaName: "Maha Mrityunjaya Jaap",
    amount: 21000,
    status: "Video Available",
    dayOffset: -7,
  },
  {
    devoteeName: "Madhuri Kulkarni",
    phone: "+91 98224 19532",
    pujaName: "Satyanarayan Katha",
    amount: 3100,
    status: "Video Available",
    dayOffset: -4,
  },
  {
    devoteeName: "Pranav Bhatia",
    phone: "+91 98102 80473",
    pujaName: "Navgraha Shanti",
    amount: 11000,
    status: "Video Available",
    dayOffset: -6,
  },
  {
    devoteeName: "Gopalakrishna Pillai",
    phone: "+91 98472 56041",
    pujaName: "Lakshmi Puja",
    amount: 5100,
    status: "Video Available",
    dayOffset: -8,
  },
];

function addDays(base: Date, days: number, hoursOffset: number): Date {
  const result = new Date(base.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  result.setUTCHours(4 + (hoursOffset % 8), (hoursOffset * 17) % 60, 0, 0);
  return result;
}

export interface SeedSummary {
  templatesCount: number;
  bookingsCount: number;
  notificationsCount: number;
}

export async function resetAndSeedDatabase(): Promise<SeedSummary> {
  await Promise.all([
    Booking.deleteMany({}),
    Notification.deleteMany({}),
    NotificationTemplate.deleteMany({}),
  ]);

  await NotificationTemplate.insertMany(
    DEFAULT_TEMPLATES.map((tpl) => ({
      status: tpl.status,
      channel: tpl.channel,
      body: tpl.body,
    }))
  );

  const templateMap = new Map(
    DEFAULT_TEMPLATES.map((tpl) => [tpl.status, tpl.body])
  );

  const now = new Date();
  const bookingDocs: Array<{
    bookingId: string;
    devoteeName: string;
    phone: string;
    pujaName: string;
    pujaDate: Date;
    amount: number;
    status: BookingStatus;
    statusHistory: IStatusHistoryEntry[];
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  const notificationDocs: Array<{
    bookingId: string;
    status: "Confirmed" | "Puja Started" | "Puja Completed" | "Video Available";
    channel: "whatsapp";
    message: string;
    recipientPhone: string;
    deliveryStatus: "sent";
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  SEED_BLUEPRINTS.forEach((blueprint, idx) => {
    const bookingId = `AS-${1001 + idx}`;
    const pujaDate = addDays(now, blueprint.dayOffset, idx);
    const targetStatusIndex = BOOKING_STATUSES.indexOf(blueprint.status);

    // Build chronological statusHistory starting a few days prior
    const baseCreatedAt = new Date(
      Math.min(pujaDate.getTime() - 3 * 24 * 60 * 60 * 1000, now.getTime() - (targetStatusIndex + 1) * 4 * 60 * 60 * 1000)
    );

    const statusHistory: IStatusHistoryEntry[] = [];

    for (let step = 0; step <= targetStatusIndex; step += 1) {
      const stepStatus = BOOKING_STATUSES[step];
      if (!stepStatus) continue;

      const stepTime = new Date(
        baseCreatedAt.getTime() + step * (3 * 60 * 60 * 1000 + idx * 7 * 60 * 1000)
      );
      const clampedTime =
        stepTime.getTime() > now.getTime()
          ? new Date(now.getTime() - (targetStatusIndex - step) * 45 * 60 * 1000)
          : stepTime;

      statusHistory.push({
        status: stepStatus,
        changedAt: clampedTime,
      });

      if (shouldTriggerNotification(stepStatus)) {
        const templateBody = templateMap.get(stepStatus) ?? "";
        const rendered = renderTemplate(templateBody, {
          devoteeName: blueprint.devoteeName,
          pujaName: blueprint.pujaName,
          bookingId,
          pujaDate,
        });

        notificationDocs.push({
          bookingId,
          status: stepStatus,
          channel: "whatsapp",
          message: rendered,
          recipientPhone: blueprint.phone,
          deliveryStatus: "sent",
          createdAt: clampedTime,
          updatedAt: clampedTime,
        });
      }
    }

    const lastChange =
      statusHistory[statusHistory.length - 1]?.changedAt ?? baseCreatedAt;

    bookingDocs.push({
      bookingId,
      devoteeName: blueprint.devoteeName,
      phone: blueprint.phone,
      pujaName: blueprint.pujaName,
      pujaDate,
      amount: blueprint.amount,
      status: blueprint.status,
      statusHistory,
      createdAt: baseCreatedAt,
      updatedAt: lastChange,
    });
  });

  await Booking.insertMany(bookingDocs);
  if (notificationDocs.length > 0) {
    await Notification.insertMany(notificationDocs);
  }

  return {
    templatesCount: DEFAULT_TEMPLATES.length,
    bookingsCount: bookingDocs.length,
    notificationsCount: notificationDocs.length,
  };
}

export async function ensureInitialData(): Promise<void> {
  const [templateCount, bookingCount] = await Promise.all([
    NotificationTemplate.countDocuments(),
    Booking.countDocuments(),
  ]);

  if (templateCount === 0 && bookingCount === 0) {
    const summary = await resetAndSeedDatabase();
    console.info(
      `[Seed] Initialized empty database with ${summary.bookingsCount} bookings, ${summary.templatesCount} templates, and ${summary.notificationsCount} notifications.`
    );
    return;
  }

  // Ensure all 4 default notification templates exist without overwriting user edits
  if (templateCount < DEFAULT_TEMPLATES.length) {
    for (const tpl of DEFAULT_TEMPLATES) {
      await NotificationTemplate.updateOne(
        { status: tpl.status },
        {
          $setOnInsert: {
            status: tpl.status,
            channel: tpl.channel,
            body: tpl.body,
          },
        },
        { upsert: true }
      );
    }
  }
}
