import { NextRequest, NextResponse } from "next/server";
import { requireUser, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest) {
  const user = await requireUser();
  const body = await req.json();
  const data: Record<string, unknown> = {};

  if (typeof body.name === "string" && body.name.trim()) {
    data.name = body.name.trim();
  }

  if (typeof body.email === "string" && body.email.trim()) {
    const email = body.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.id !== user.id) {
      return NextResponse.json({ error: "E-mailadres is al in gebruik" }, { status: 400 });
    }
    data.email = email;
  }

  if (typeof body.newPassword === "string" && body.newPassword) {
    if (typeof body.currentPassword !== "string" || !(await verifyPassword(body.currentPassword, user.password))) {
      return NextResponse.json({ error: "Huidig wachtwoord klopt niet" }, { status: 400 });
    }
    if (body.newPassword.length < 8) {
      return NextResponse.json({ error: "Nieuw wachtwoord moet minstens 8 tekens zijn" }, { status: 400 });
    }
    data.password = await hashPassword(body.newPassword);
  }

  if (typeof body.darkMode === "boolean") data.darkMode = body.darkMode;
  if (typeof body.largerText === "boolean") data.largerText = body.largerText;
  if (typeof body.notifDailyReminder === "boolean") data.notifDailyReminder = body.notifDailyReminder;
  if (typeof body.notifNewChallenge === "boolean") data.notifNewChallenge = body.notifNewChallenge;
  if (typeof body.notifGroupActivity === "boolean") data.notifGroupActivity = body.notifGroupActivity;

  const updated = await prisma.user.update({ where: { id: user.id }, data });
  return NextResponse.json({
    name: updated.name,
    email: updated.email,
    darkMode: updated.darkMode,
    largerText: updated.largerText,
    notifDailyReminder: updated.notifDailyReminder,
    notifNewChallenge: updated.notifNewChallenge,
    notifGroupActivity: updated.notifGroupActivity,
  });
}
