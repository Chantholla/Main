"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);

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
          Welkom terug
        </h1>
        <p className="text-ink-soft text-sm text-center mb-6">
          Log in om verder te gaan met je variatie.
        </p>
        <form action={formAction} className="space-y-3">
          <Input name="email" type="email" placeholder="E-mailadres" required autoFocus />
          <Input name="password" type="password" placeholder="Wachtwoord" required />
          {state?.error && (
            <p className="text-coral text-sm font-medium">{state.error}</p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "Bezig..." : "Inloggen"}
          </Button>
        </form>
        <p className="text-center text-sm text-ink-soft mt-5">
          Nog geen account?{" "}
          <Link href="/signup" className="text-leaf-dark font-semibold">
            Registreer je
          </Link>
        </p>
      </div>
    </div>
  );
}
