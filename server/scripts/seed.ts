import { connectDatabase, disconnectDatabase } from "../src/lib/db";
import { resetAndSeedDatabase } from "../src/services/seedService";

async function runSeed(): Promise<void> {
  try {
    const info = await connectDatabase();
    console.info(`[Seed] Connected (${info.mode}). Resetting dummy data...`);

    const summary = await resetAndSeedDatabase();
    console.info(
      `[Seed] Done! Created ${summary.templatesCount} templates, ${summary.bookingsCount} bookings, and ${summary.notificationsCount} notifications.`
    );
  } finally {
    await disconnectDatabase();
  }
}

runSeed()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error("[Seed] Failed:", error);
    process.exit(1);
  });
