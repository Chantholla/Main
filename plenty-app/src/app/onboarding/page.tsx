"use client";

import { useState, useTransition } from "react";
import { completeOnboarding } from "@/lib/actions/onboarding";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const SLIDES = [
  {
    emoji: "🦠",
    title: "Je darmen houden van variatie",
    body: "Je darmen herbergen duizenden soorten bacteriën. Hoe meer verschillende planten je eet, hoe diverser die gemeenschap kan worden.",
  },
  {
    emoji: "🌈",
    title: "Niet hoeveel, maar hoe verschillend",
    body: "De meeste mensen eten genoeg groente en fruit qua hoeveelheid, maar steeds dezelfde paar soorten. Plenty draait om variatie, niet volume.",
  },
  {
    emoji: "🎮",
    title: "Ontdek, verzamel, deel",
    body: "Log wat je eet, verzamel badges voor nieuwe producten, en daag je huisgenoten of vrienden uit — samen bouw je aan variatie.",
  },
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();

  const finish = () => startTransition(() => completeOnboarding(name));

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm card p-6">
        {step === 0 ? (
          <>
            <div className="text-5xl text-center mb-2">👋</div>
            <h1 className="font-display font-extrabold text-xl text-center mb-1">
              Welkom bij Plenty!
            </h1>
            <p className="text-ink-soft text-sm text-center mb-4">
              Hoe mogen we je noemen?
            </p>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Je naam"
              autoFocus
              className="text-center"
            />
          </>
        ) : (
          <>
            <div className="text-5xl text-center mb-2">{SLIDES[step - 1].emoji}</div>
            <h1 className="font-display font-extrabold text-xl text-center mb-1">
              {SLIDES[step - 1].title}
            </h1>
            <p className="text-ink-soft text-sm text-center">{SLIDES[step - 1].body}</p>
          </>
        )}

        <div className="flex gap-1.5 justify-center my-5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-1.5 h-1.5 rounded-full ${
                i === step ? "bg-leaf" : "bg-line"
              }`}
            />
          ))}
        </div>

        {step < 3 ? (
          <Button
            disabled={step === 0 && name.trim().length === 0}
            onClick={() => setStep((s) => s + 1)}
          >
            Volgende
          </Button>
        ) : (
          <Button disabled={pending} onClick={finish}>
            {pending ? "Bezig..." : "Aan de slag"}
          </Button>
        )}
        {step > 0 && (
          <Button variant="secondary" disabled={pending} onClick={finish}>
            Sla over
          </Button>
        )}
      </div>
    </div>
  );
}
