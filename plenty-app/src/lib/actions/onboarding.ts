"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function completeOnboarding(name: string) {
  const user = await requireUser();
  await prisma.user.update({
    where: { id: user.id },
    data: { name: name.trim(), onboarded: true },
  });
  redirect("/home");
}
