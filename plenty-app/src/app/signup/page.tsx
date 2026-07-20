"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signupAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function SignupPage() {
  const [state, formAction, pending] = useActionState(signupAction, undefined);

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-8">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-leaf to-teal flex items-center justify-center text-lg">
            🦠
          </div>
          <span className="font-display font-extrabold text-xl">Plenty</span>
        </div>
        <h1 className="font-display font-extrabold text-2xl text-center mb-1">
          Maak een account
        </h1>
        <p className="text-ink-soft text-sm text-center mb-6">
          Kleinschalige lokale beta — alleen voor testers met een uitnodiging.
        </p>
        <form action={formAction} className="space-y-3">
          <Input name="name" placeholder="Je naam" required autoFocus />
          <Input name="email" type="email" placeholder="E-mailadres" required />
          <Input
            name="password"
            type="password"
            placeholder="Wachtwoord (min. 8 tekens)"
            required
            minLength={8}
          />
          <label className="flex items-start gap-2 text-xs text-ink-soft pt-1">
            <input type="checkbox" name="consent" className="mt-0.5 accent-leaf" required />
            <span>
              Ik ga akkoord met de{" "}
              <Link href="/privacy" className="text-leaf-dark font-semibold" target="_blank">
                privacyverklaring
              </Link>{" "}
              en{" "}
              <Link href="/terms" className="text-leaf-dark font-semibold" target="_blank">
                algemene voorwaarden
              </Link>
              . Plenty verzamelt gegevens over wat ik log om mijn voortgang te tonen.
            </span>
          </label>
          {state?.error && (
            <p className="text-coral text-sm font-medium">{state.error}</p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "Bezig..." : "Account aanmaken"}
          </Button>
        </form>
        <p className="text-center text-sm text-ink-soft mt-5">
          Al een account?{" "}
          <Link href="/login" className="text-leaf-dark font-semibold">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
