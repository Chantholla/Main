"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";

export type FormState = { error?: string } | undefined;

export async function signupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const consent = formData.get("consent") === "on";

  if (!name || !email || !password) {
    return { error: "Vul alle velden in." };
  }
  if (password.length < 8) {
    return { error: "Wachtwoord moet minstens 8 tekens zijn." };
  }
  if (!consent) {
    return { error: "Je moet akkoord gaan met het privacybeleid om door te gaan." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Er bestaat al een account met dit e-mailadres." };
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: await hashPassword(password),
      consentAt: new Date(),
    },
  });

  await createSession(user.id);
  redirect("/onboarding");
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.password))) {
    return { error: "E-mailadres of wachtwoord klopt niet." };
  }

  await createSession(user.id);
  redirect(user.onboarded ? "/home" : "/onboarding");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
