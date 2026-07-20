"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AccountAvatar } from "@/components/AccountAvatar";

type Challenge = {
  id: string;
  key: string;
  title: string;
  description: string;
  theme: string;
  icon: string;
  target: number;
  badge: { name: string; icon: string; benefitText: string };
  active: { scope: string; progress: number; target: number } | null;
};

type ThemeGroup = { theme: string; label: string; challenges: Challenge[] };
type Group = { id: string; name: string };

export function ChallengesClient({
  initialCatalog,
  groups,
  userName,
}: {
  initialCatalog: ThemeGroup[];
  groups: Group[];
  userName: string;
}) {
  const router = useRouter();
  const [catalog, setCatalog] = useState(initialCatalog);
  const [scopePicker, setScopePicker] = useState<Challenge | null>(null);
  const [groupPicker, setGroupPicker] = useState<Challenge | null>(null);
  const [confirmed, setConfirmed] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/challenges");
    const data = await res.json();
    setCatalog(data.catalog);
  }

  async function start(challenge: Challenge, scope: "individual" | "group", groupId?: string) {
    await fetch("/api/challenges/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeId: challenge.id, scope, groupId }),
    });
    setScopePicker(null);
    setGroupPicker(null);
    setConfirmed(
      scope === "individual"
        ? `${challenge.title} is nu je actieve challenge`
        : `${challenge.title} is nu de actieve groepschallenge`
    );
    setTimeout(() => setConfirmed(null), 2200);
    refresh();
  }

  function chooseScope(challenge: Challenge) {
    setScopePicker(challenge);
  }

  function onPickGroupScope(challenge: Challenge) {
    if (groups.length === 0) {
      setScopePicker(null);
      router.push("/group");
      return;
    }
    if (groups.length === 1) {
      start(challenge, "group", groups[0].id);
      return;
    }
    setScopePicker(null);
    setGroupPicker(challenge);
  }

  return (
    <div className="pb-4">
      <div className="flex items-center justify-between pt-2 pb-1">
        <div className="font-display font-extrabold text-xl">Challenges</div>
        <AccountAvatar name={userName} />
      </div>
      <p className="text-xs text-ink-soft mb-3">
        Kies een challenge voor jezelf of voor je groep — elke behaalde challenge levert een
        herhaalbare badge op.
      </p>

      {catalog.map((group) => (
        <div key={group.theme}>
          <div className="text-xs font-bold uppercase tracking-wide text-ink-soft mt-4 mb-2">
            {group.label}
          </div>
          {group.challenges.map((c) => (
            <div key={c.id} className="card p-3.5 mb-2.5 flex gap-3 items-start">
              <span className="text-2xl shrink-0">{c.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold">{c.title}</div>
                <div className="text-xs text-ink-soft mt-0.5 leading-snug">{c.description}</div>
                {c.active && (
                  <div className="text-[0.7rem] font-bold text-leaf-dark mt-1.5">
                    {c.active.scope === "individual" ? "👤" : "🏡"} Actief — {c.active.progress}/
                    {c.active.target}
                  </div>
                )}
                <button
                  onClick={() => chooseScope(c)}
                  className={`text-xs font-bold rounded-full px-3 py-1.5 mt-2 cursor-pointer ${
                    c.active ? "bg-gold text-white" : "bg-leaf text-white"
                  }`}
                >
                  {c.active ? "Opnieuw kiezen" : "Kies"}
                </button>
              </div>
            </div>
          ))}
        </div>
      ))}

      {scopePicker && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex items-end justify-center"
          onClick={() => setScopePicker(null)}
        >
          <div
            className="bg-bg-app w-full max-w-md rounded-t-[28px] p-5 pb-8 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-9 h-1.5 bg-line rounded-full mx-auto mb-3.5" />
            <div className="text-3xl mb-1">{scopePicker.icon}</div>
            <h2 className="font-display font-extrabold text-lg mb-1">{scopePicker.title}</h2>
            <p className="text-sm text-ink-soft mb-4">Voor wie geldt deze challenge?</p>
            <button
              onClick={() => start(scopePicker, "individual")}
              className="w-full bg-leaf text-white font-display font-bold rounded-2xl py-3.5 mb-2 cursor-pointer"
            >
              👤 Voor mijzelf
            </button>
            <button
              onClick={() => onPickGroupScope(scopePicker)}
              className="w-full bg-bg-card border-[1.5px] border-line font-display font-bold rounded-2xl py-3 cursor-pointer"
            >
              🏡 Voor mijn groep
            </button>
          </div>
        </div>
      )}

      {groupPicker && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex items-end justify-center"
          onClick={() => setGroupPicker(null)}
        >
          <div
            className="bg-bg-app w-full max-w-md rounded-t-[28px] p-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-9 h-1.5 bg-line rounded-full mx-auto mb-3.5" />
            <h2 className="font-display font-extrabold text-lg mb-3 text-center">Voor welke groep?</h2>
            {groups.map((g) => (
              <button
                key={g.id}
                onClick={() => start(groupPicker, "group", g.id)}
                className="w-full text-sm font-bold bg-bg-card border-[1.5px] border-line rounded-2xl py-3 mb-2 cursor-pointer"
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {confirmed && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 bg-ink text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg z-[95] text-center max-w-[80%]">
          {confirmed}
        </div>
      )}
    </div>
  );
}
