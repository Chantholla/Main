import { prisma } from "@/lib/prisma";
import { startOfDay, addDays } from "@/lib/dates";
import { sendPushToUser } from "@/lib/push";

const DAILY_REMINDER_HOUR = Number(process.env.DAILY_REMINDER_HOUR ?? 18);

async function alreadyNotifiedToday(userId: string, type: string) {
  const since = startOfDay(new Date());
  const existing = await prisma.notification.findFirst({
    where: { userId, type, createdAt: { gte: since } },
  });
  return !!existing;
}

async function alreadyNotifiedThisWeek(userId: string, type: string) {
  const since = addDays(startOfDay(new Date()), -7);
  const existing = await prisma.notification.findFirst({
    where: { userId, type, createdAt: { gte: since } },
  });
  return !!existing;
}

export async function runDailyReminders(now: Date = new Date()) {
  if (now.getHours() !== DAILY_REMINDER_HOUR) return;

  const today = startOfDay(now);
  const users = await prisma.user.findMany({
    where: { onboarded: true, notifDailyReminder: true },
  });

  for (const user of users) {
    const hasLoggedToday = await prisma.log.findFirst({
      where: { userId: user.id, loggedFor: today },
    });
    if (hasLoggedToday) continue;
    if (await alreadyNotifiedToday(user.id, "daily_reminder")) continue;

    const message = "Nog niets gelogd vandaag — tijd voor een beetje variatie? 🌱";
    await sendPushToUser(user.id, {
      title: "Plenty",
      body: message,
      tag: "daily_reminder",
      url: "/home",
    });
    await prisma.notification.create({
      data: { userId: user.id, type: "daily_reminder", message },
    });
  }
}

export async function runNewChallengeSuggestions(now: Date = new Date()) {
  // Once a week, on Mondays at the daily-reminder hour.
  if (now.getDay() !== 1 || now.getHours() !== DAILY_REMINDER_HOUR) return;

  const users = await prisma.user.findMany({
    where: { onboarded: true, notifNewChallenge: true },
  });
  const challenges = await prisma.challenge.findMany();
  if (challenges.length === 0) return;

  for (const user of users) {
    const active = await prisma.userChallenge.findFirst({
      where: { userId: user.id, scope: "individual", completedAt: null },
    });
    if (active) continue;
    if (await alreadyNotifiedThisWeek(user.id, "new_challenge")) continue;

    const suggestion = challenges[Math.floor(Math.random() * challenges.length)];
    const message = `Nieuwe uitdaging voor je: ${suggestion.icon} ${suggestion.title} — ${suggestion.description}`;
    await sendPushToUser(user.id, {
      title: "Plenty",
      body: message,
      tag: "new_challenge",
      url: "/challenges",
    });
    await prisma.notification.create({
      data: { userId: user.id, type: "new_challenge", message },
    });
  }
}

export async function runScheduledNotifications(now: Date = new Date()) {
  await runDailyReminders(now);
  await runNewChallengeSuggestions(now);
}

export async function notifyGroupMemberLoggedForYou(
  loggedByName: string,
  participantUserId: string,
  productNames: string[]
) {
  const user = await prisma.user.findUnique({ where: { id: participantUserId } });
  if (!user?.notifGroupActivity) return;

  const message = `${loggedByName} logde ${productNames.join(", ")} voor jou in jullie groep`;
  await sendPushToUser(participantUserId, {
    title: "Plenty",
    body: message,
    tag: "group_logged_for_you",
    url: "/group",
  });
  await prisma.notification.create({
    data: { userId: participantUserId, type: "group_logged_for_you", message },
  });
}
