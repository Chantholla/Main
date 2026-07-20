export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const globalForScheduler = globalThis as unknown as { plentySchedulerStarted?: boolean };
  if (globalForScheduler.plentySchedulerStarted) return;
  globalForScheduler.plentySchedulerStarted = true;

  const { runScheduledNotifications } = await import("@/lib/notificationScheduler");

  const CHECK_INTERVAL_MS = 10 * 60 * 1000; // check every 10 minutes for due notifications
  setInterval(() => {
    runScheduledNotifications().catch((err) => {
      console.error("[notificationScheduler] failed:", err);
    });
  }, CHECK_INTERVAL_MS);
}
