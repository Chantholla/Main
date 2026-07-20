"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { pointsForTier } from "@/lib/points";
import { isInSeason } from "@/lib/season";
import { useBadgePopup, type Badge } from "@/components/BadgeProvider";
import { AccountAvatar } from "@/components/AccountAvatar";

type Product = {
  id: string;
  naam: string;
  emoji: string;
  categorie: string;
  subcategorie: string;
  tier: string;
  seizoenStartMaand: number;
  seizoenEindMaand: number;
  seizoenTekst: string;
};

type LogEntry = {
  id: string;
  productId: string;
  points: number;
  firstEver: boolean;
  product: Product;
};

type PersonalMeal = {
  id: string;
  name: string;
  items: { id: string; product: Product }[];
};

type ActiveChallenge = {
  id: string;
  title: string;
  icon: string;
  description: string;
  progress: number;
  target: number;
} | null;

type HomeState = {
  user: { name: string; dailyGoal: number; weeklyGoal: number };
  quickAdd: Product[];
  tryNew: Product[];
  todayLogs: LogEntry[];
  yesterdayLogs: LogEntry[];
  todayPoints: number;
  weekPoints: number;
  streak: number;
  freeDayUsedThisWeek: boolean;
  personalMeals: PersonalMeal[];
  activeChallenge: ActiveChallenge;
};

async function fetchHomeState(): Promise<HomeState> {
  const res = await fetch("/api/home");
  return res.json();
}

export function HomeClient({ initialState }: { initialState: HomeState }) {
  const [state, setState] = useState(initialState);
  const [logDay, setLogDay] = useState<"today" | "yesterday">("today");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const [showMeals, setShowMeals] = useState(false);
  const [showVoice, setShowVoice] = useState(false);
  const [celebration, setCelebration] = useState<string | null>(null);
  const { showBadges } = useBadgePopup();

  const refresh = async () => setState(await fetchHomeState());

  useEffect(() => {
    if (!query.trim()) {
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      const res = await fetch(`/api/products/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data.products);
      setSearching(false);
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  async function logProduct(productId: string, day: "today" | "yesterday" = "today", source = "manual") {
    const res = await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, day, source }),
    });
    const data = await res.json();
    if (data.newBadges?.length) showBadges(data.newBadges as Badge[]);
    if (data.goalReached) setCelebration(data.celebrationMessage);
    await refresh();
    return data;
  }

  async function removeLog(id: string) {
    await fetch(`/api/logs/${id}`, { method: "DELETE" });
    await refresh();
  }

  const todayIds = new Set(state.todayLogs.map((l) => l.productId));
  const activeLogs = logDay === "today" ? state.todayLogs : state.yesterdayLogs;
  const weekPct = Math.min(120, Math.round((state.weekPoints / state.user.weeklyGoal) * 100));
  const ringDash = Math.min(100.5, (weekPct / 120) * 100.5);

  return (
    <div className="pb-4">
      <div className="flex items-center gap-2 pt-2">
        <div className="w-[30px] h-[30px] rounded-[10px] bg-gradient-to-br from-leaf to-teal flex items-center justify-center text-sm">
          🦠
        </div>
        <div className="font-display font-extrabold text-sm">
          Plenty{" "}
          <span className="font-medium text-ink-soft text-[0.7rem]">· eet je gevarieerd</span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-3.5 pb-1">
        <div className="font-display font-extrabold text-[1.4rem]">Hoi {state.user.name} 👋</div>
        <div className="flex items-center gap-2">
          <div className="text-[0.7rem] font-bold bg-[#FFF3E6] text-[#B5651D] rounded-full px-2.5 py-1 whitespace-nowrap">
            🔥 {state.streak} {state.streak === 1 ? "dag" : "dagen"} op rij
          </div>
          <AccountAvatar name={state.user.name} />
        </div>
      </div>
      <div className="text-[0.7rem] text-ink-soft pb-2 px-0.5">
        🕊️ Vrije dag deze week:{" "}
        <span className="font-bold text-leaf-dark">
          {state.freeDayUsedThisWeek ? "gebruikt" : "beschikbaar"}
        </span>
      </div>

      <div className="card px-4 py-3 flex items-center gap-3 my-1.5">
        <svg width="40" height="40" viewBox="0 0 40 40" className="shrink-0">
          <circle cx="20" cy="20" r="16" fill="none" stroke="var(--line)" strokeWidth="5" />
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke={weekPct >= 100 ? "var(--leaf)" : "var(--gold)"}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={`${ringDash} 100.5`}
            transform="rotate(-90 20 20)"
          />
        </svg>
        <div className="flex-1">
          <div className="text-[0.8rem] font-bold">
            {state.weekPoints} van {state.user.weeklyGoal} deze week
          </div>
          <div className="text-[0.7rem] text-ink-soft">{weekPct}% van je weekdoel</div>
        </div>
        <div className="text-[0.7rem] font-extrabold text-[#B5651D] bg-[#FFF3E6] rounded-full px-2.5 py-1.5 whitespace-nowrap">
          ⭐ {state.todayPoints} punten vandaag
        </div>
      </div>

      <div className="flex gap-2 mt-2 mb-1 flex-wrap">
        <button
          onClick={() => setShowWhy(true)}
          className="inline-flex items-center gap-1.5 bg-bg-card border-[1.5px] border-line rounded-full px-3 py-1.5 text-[0.7rem] font-bold text-ink-soft cursor-pointer"
        >
          🌱 Waarom Plenty?
        </button>
        <button
          onClick={() => setShowMeals(true)}
          className="inline-flex items-center gap-1.5 bg-bg-card border-[1.5px] border-line rounded-full px-3 py-1.5 text-[0.7rem] font-bold text-ink-soft cursor-pointer"
        >
          🍽️ Mijn maaltijden
        </button>
      </div>

      <div className="relative mt-2.5">
        <div className="flex items-center gap-2 bg-bg-card border-[1.5px] border-line rounded-2xl px-3.5 py-2.5">
          🔍
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Zoek een product om te loggen..."
            className="flex-1 outline-none bg-transparent text-[0.85rem] text-ink placeholder:text-ink-soft"
          />
        </div>
        {query && (
          <div className="mt-2 card p-2 max-h-72 overflow-y-auto">
            {searching && <p className="text-xs text-ink-soft p-2">Zoeken...</p>}
            {!searching && results.length === 0 && (
              <p className="text-xs text-ink-soft p-2">Geen producten gevonden.</p>
            )}
            {results.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 px-2 py-2 rounded-xl hover:bg-bg-app"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-lg">{p.emoji}</span>
                  <span className="text-sm font-semibold truncate">{p.naam}</span>
                </div>
                <button
                  onClick={async () => {
                    await logProduct(p.id, logDay, "search");
                    setQuery("");
                  }}
                  className="text-xs font-bold bg-leaf text-white rounded-full px-3 py-1.5 shrink-0 cursor-pointer"
                >
                  + {pointsForTier(p.tier)}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card px-3.5 pt-3.5 pb-2 my-3">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[0.8rem] font-extrabold">
            {logDay === "today" ? "Vandaag" : "Gisteren"} gelogd ({activeLogs.length})
          </div>
          <div className="flex gap-1">
            {(["today", "yesterday"] as const).map((d) => (
              <button
                key={d}
                onClick={() => setLogDay(d)}
                className={`text-[0.7rem] font-semibold px-2.5 py-1 rounded-full border-[1.5px] cursor-pointer ${
                  logDay === d
                    ? "bg-leaf text-white border-leaf"
                    : "bg-white text-ink border-line"
                }`}
              >
                {d === "today" ? "Vandaag" : "Gisteren"}
              </button>
            ))}
          </div>
        </div>
        {activeLogs.length === 0 && (
          <p className="text-xs text-ink-soft pb-3">
            {logDay === "today"
              ? "Nog niets gelogd vandaag."
              : "Nog niets gelogd voor gisteren — dit is je kans om een gemiste dag in te halen."}
          </p>
        )}
        {activeLogs.map((log) => (
          <div key={log.id} className="flex items-center justify-between py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg">{log.product.emoji}</span>
              <span className="text-sm font-semibold truncate">{log.product.naam}</span>
              {log.firstEver && (
                <span className="text-[0.6rem] font-bold bg-[#FFF3E6] text-[#B5651D] rounded-full px-1.5 py-0.5 shrink-0">
                  +5 nieuw
                </span>
              )}
              <span className="text-[0.7rem] text-ink-soft shrink-0">+{log.points}</span>
            </div>
            <button
              onClick={() => removeLog(log.id)}
              className="text-ink-soft text-sm px-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        ))}
        {logDay === "yesterday" && (
          <p className="text-[0.65rem] text-ink-soft pb-1 pt-1">
            Tip: gebruik de zoekbalk hierboven om een product aan gisteren toe te voegen.
          </p>
        )}
      </div>

      <Link
        href="/challenges"
        className="block rounded-3xl p-4 my-3 text-white"
        style={{ background: "linear-gradient(135deg,#3E8562,#2C7A82)" }}
      >
        {state.activeChallenge ? (
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center text-xl shrink-0">
              {state.activeChallenge.icon}
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-sm">{state.activeChallenge.title}</p>
              <p className="text-xs text-white/85 mt-0.5">
                {state.activeChallenge.progress}/{state.activeChallenge.target} —{" "}
                {state.activeChallenge.description}
              </p>
              <p className="text-xs font-bold underline mt-1.5">Bekijk alle challenges →</p>
            </div>
          </div>
        ) : (
          <div>
            <p className="font-display font-bold text-sm">Nog geen actieve challenge</p>
            <p className="text-xs text-white/85 mt-0.5">
              Kies een challenge om extra uitdaging en badges te verdienen.
            </p>
            <p className="text-xs font-bold underline mt-1.5">Bekijk alle challenges →</p>
          </div>
        )}
      </Link>

      <div className="flex items-baseline justify-between mt-4 mb-1">
        <span className="font-display font-extrabold text-[0.95rem]">
          Jouw meest frequente producten
        </span>
        <span className="text-[0.7rem] text-ink-soft">tik om te loggen</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {state.quickAdd.map((p) => {
          const logged = todayIds.has(p.id);
          return (
            <button
              key={p.id}
              onClick={() => logProduct(p.id, "today", "quick")}
              className="card flex flex-col items-center gap-1 py-3 px-1 cursor-pointer"
            >
              <span className="text-2xl">{p.emoji}</span>
              <span className="text-[0.65rem] font-semibold text-center leading-tight line-clamp-2">
                {p.naam}
              </span>
              <span className="text-[0.6rem] font-bold text-leaf-dark">
                +{pointsForTier(p.tier)}
              </span>
              <span
                className={`text-[0.6rem] ${logged ? "text-leaf-dark font-bold" : "text-ink-soft"}`}
              >
                {logged ? "✓ gelogd" : "Klik om te loggen"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="font-display font-extrabold text-[0.95rem] mt-4 mb-1">
        Probeer iets nieuws
      </div>
      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {state.tryNew.map((p) => {
          const inSeason = isInSeason(p.seizoenStartMaand, p.seizoenEindMaand);
          return (
            <button
              key={p.id}
              onClick={() => logProduct(p.id, "today", "quick")}
              className="card flex flex-col items-center gap-1 py-3 px-3 shrink-0 w-[92px] cursor-pointer"
            >
              <span className="text-2xl">{p.emoji}</span>
              <span className="text-[0.65rem] font-semibold text-center leading-tight line-clamp-2">
                {p.naam}
              </span>
              {inSeason && <span className="text-[0.55rem] text-leaf-dark font-bold">🗓️ seizoen</span>}
              <span className="text-[0.6rem] font-bold text-leaf-dark">
                +{pointsForTier(p.tier)}
              </span>
            </button>
          );
        })}
      </div>

      <button
        onClick={() => setShowVoice(true)}
        className="fixed bottom-24 right-5 w-14 h-14 rounded-full flex items-center justify-center shadow-lg cursor-pointer z-30"
        style={{ background: "linear-gradient(135deg,#3E8562,#2C7A82)" }}
        aria-label="Spraak-invoer"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z"
            stroke="#fff"
            strokeWidth="2"
          />
          <path
            d="M19 11a7 7 0 0 1-14 0M12 18v3"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {showWhy && <WhyPlentyModal onClose={() => setShowWhy(false)} />}
      {showMeals && (
        <PersonalMealsModal
          meals={state.personalMeals}
          onClose={() => setShowMeals(false)}
          onLogged={(pointsEarned, newBadges) => {
            if (newBadges?.length) showBadges(newBadges);
            refresh();
          }}
          onChanged={refresh}
        />
      )}
      {showVoice && (
        <VoiceModal
          onClose={() => setShowVoice(false)}
          onLogged={async (productIds) => {
            for (const id of productIds) {
              await logProduct(id, "today", "voice");
            }
            setShowVoice(false);
          }}
        />
      )}
      {celebration && (
        <div
          className="fixed inset-0 z-[90] bg-black/40 flex items-center justify-center px-6"
          onClick={() => setCelebration(null)}
        >
          <div className="bg-bg-app rounded-3xl p-7 max-w-xs w-full text-center">
            <div className="text-5xl mb-2">🎉</div>
            <h2 className="font-display font-extrabold text-lg mb-1">Dagdoel gehaald!</h2>
            <p className="text-sm text-ink-soft">{celebration}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function WhyPlentyModal({ onClose }: { onClose: () => void }) {
  return (
    <Sheet onClose={onClose}>
      <div className="text-5xl text-center mb-2">🌱</div>
      <h2 className="font-display font-extrabold text-lg text-center mb-3">Waarom Plenty?</h2>
      <p className="text-sm text-ink-soft mb-3">
        Je darmen herbergen duizenden soorten bacteriën — samen je microbioom. Onderzoek
        suggereert dat een gevarieerd voedingspatroon kan samenhangen met een diverser
        microbioom, wat weer geassocieerd wordt met welzijn.
      </p>
      <p className="text-sm text-ink-soft mb-3">
        Plenty draait daarom niet om hoeveel je eet, maar om hoe verschillend. Elk nieuw
        product dat je logt is een nieuwe &ldquo;voedingsbron&rdquo; voor je microbioom.
      </p>
      <p className="text-xs text-ink-soft italic">
        Let op: dit is bewustwording, geen medisch advies of garantie.
      </p>
    </Sheet>
  );
}

function Sheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[80] bg-black/50 flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="bg-bg-app w-full max-w-md rounded-t-[28px] p-5 pb-8 max-h-[85%] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1.5 bg-line rounded-full mx-auto mb-3.5" />
        {children}
      </div>
    </div>
  );
}

function PersonalMealsModal({
  meals,
  onClose,
  onLogged,
  onChanged,
}: {
  meals: PersonalMeal[];
  onClose: () => void;
  onLogged: (points: number, badges: Badge[]) => void;
  onChanged: () => void;
}) {
  const [creating, setCreating] = useState(false);
  return (
    <Sheet onClose={onClose}>
      <h2 className="font-display font-extrabold text-lg mb-1">Mijn maaltijden</h2>
      <p className="text-xs text-ink-soft mb-3">
        Persoonlijke sjablonen — met één tik alle producten opnieuw loggen.
      </p>
      {meals.length === 0 && !creating && (
        <p className="text-sm text-ink-soft mb-3">Je hebt nog geen maaltijden opgeslagen.</p>
      )}
      {meals.map((meal) => (
        <div key={meal.id} className="card p-3.5 mb-2.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold">{meal.name}</p>
              <p className="text-xs text-ink-soft mt-0.5">
                {meal.items.map((i) => i.product.naam).join(", ")}
              </p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button
                onClick={async () => {
                  const res = await fetch(`/api/personal-meals/${meal.id}/log`, {
                    method: "POST",
                  });
                  const data = await res.json();
                  onLogged(data.pointsEarned, data.newBadges);
                }}
                className="text-xs font-bold bg-leaf text-white rounded-full px-3 py-1.5 cursor-pointer"
              >
                Log
              </button>
              <button
                onClick={async () => {
                  await fetch(`/api/personal-meals/${meal.id}`, { method: "DELETE" });
                  onChanged();
                }}
                className="text-xs text-ink-soft px-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      ))}
      {creating ? (
        <NewMealForm
          onDone={() => {
            setCreating(false);
            onChanged();
          }}
          onCancel={() => setCreating(false)}
        />
      ) : (
        <button
          onClick={() => setCreating(true)}
          className="w-full bg-bg-card border-[1.5px] border-line rounded-2xl py-3 text-sm font-bold cursor-pointer mt-1"
        >
          + Nieuw maaltijd
        </button>
      )}
    </Sheet>
  );
}

function NewMealForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product[]>([]);

  useEffect(() => {
    if (!query.trim()) {
      return;
    }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/products/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data.products);
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const visibleResults = query.trim() ? results : [];

  return (
    <div className="card p-3.5">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Naam (bijv. Lunch base)"
        className="w-full border-[1.5px] border-line rounded-xl px-3 py-2 text-sm mb-2 outline-none"
      />
      <div className="flex flex-wrap gap-1.5 mb-2">
        {selected.map((p) => (
          <span
            key={p.id}
            className="text-xs bg-bg-app border border-line rounded-full px-2 py-1 cursor-pointer"
            onClick={() => setSelected(selected.filter((s) => s.id !== p.id))}
          >
            {p.emoji} {p.naam} ✕
          </span>
        ))}
      </div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Zoek producten om toe te voegen..."
        className="w-full border-[1.5px] border-line rounded-xl px-3 py-2 text-sm outline-none"
      />
      {visibleResults.length > 0 && (
        <div className="mt-1.5 max-h-32 overflow-y-auto">
          {visibleResults.map((p) => (
            <div
              key={p.id}
              onClick={() => {
                if (!selected.find((s) => s.id === p.id)) setSelected([...selected, p]);
                setQuery("");
              }}
              className="text-sm px-2 py-1.5 cursor-pointer hover:bg-bg-app rounded-lg"
            >
              {p.emoji} {p.naam}
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-2 mt-3">
        <button
          onClick={onCancel}
          className="flex-1 text-xs font-bold text-ink-soft border-[1.5px] border-line rounded-xl py-2 cursor-pointer"
        >
          Annuleren
        </button>
        <button
          disabled={!name.trim() || selected.length === 0}
          onClick={async () => {
            await fetch("/api/personal-meals", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name, productIds: selected.map((p) => p.id) }),
            });
            onDone();
          }}
          className="flex-1 text-xs font-bold text-white bg-leaf rounded-xl py-2 cursor-pointer disabled:opacity-50"
        >
          Opslaan
        </button>
      </div>
    </div>
  );
}

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

function VoiceModal({
  onClose,
  onLogged,
}: {
  onClose: () => void;
  onLogged: (productIds: string[]) => void;
}) {
  const [phase, setPhase] = useState<"listening" | "confirm" | "unsupported">(() => {
    if (typeof window === "undefined") return "listening";
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ? "listening" : "unsupported";
  });
  const [recognized, setRecognized] = useState<Product[]>([]);
  const [unrecognized, setUnrecognized] = useState<string[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Impl = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Impl) {
      return;
    }
    const recognition = new Impl();
    recognition.lang = "nl-NL";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = async (e) => {
      const transcript = e.results[0][0].transcript;
      const res = await fetch("/api/products/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      const data = await res.json();
      setRecognized(data.recognized);
      setUnrecognized(data.unrecognized);
      setChecked(new Set(data.recognized.map((p: Product) => p.id)));
      setPhase("confirm");
    };
    recognition.onerror = () => setPhase("unsupported");
    recognitionRef.current = recognition;
    recognition.start();
    return () => recognition.stop();
  }, []);

  return (
    <Sheet onClose={onClose}>
      {phase === "listening" && (
        <div className="text-center py-5 px-2.5">
          <div
            className="w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center animate-pulse"
            style={{ background: "linear-gradient(135deg,#3E8562,#2C7A82)" }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z"
                stroke="#fff"
                strokeWidth="2"
              />
              <path
                d="M19 11a7 7 0 0 1-14 0M12 18v3"
                stroke="#fff"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <p className="text-sm font-semibold">Ik luister... noem de producten die je at</p>
        </div>
      )}
      {phase === "unsupported" && (
        <div className="text-center py-5 px-2.5">
          <p className="text-sm font-semibold mb-2">
            Spraakherkenning wordt niet ondersteund in deze browser.
          </p>
          <p className="text-xs text-ink-soft">
            Probeer Chrome, of gebruik de zoekbalk om te loggen.
          </p>
        </div>
      )}
      {phase === "confirm" && (
        <div>
          <p className="text-sm font-semibold mb-3 text-center">Dit hebben we gehoord:</p>
          <div className="flex flex-wrap gap-2 justify-center mb-2">
            {recognized.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  const next = new Set(checked);
                  if (next.has(p.id)) next.delete(p.id);
                  else next.add(p.id);
                  setChecked(next);
                }}
                className={`text-xs font-bold rounded-full px-3 py-1.5 border-[1.5px] cursor-pointer ${
                  checked.has(p.id)
                    ? "bg-leaf text-white border-leaf"
                    : "bg-white text-ink-soft border-line"
                }`}
              >
                {p.emoji} {p.naam}
              </button>
            ))}
            {unrecognized.map((u) => (
              <span
                key={u}
                className="text-xs font-semibold rounded-full px-3 py-1.5 border-[1.5px] border-line text-ink-soft line-through"
              >
                {u}
              </span>
            ))}
          </div>
          {unrecognized.length > 0 && (
            <p className="text-xs text-ink-soft text-center mb-3">
              Niet herkend: gebruik de zoekbalk om deze alsnog toe te voegen.
            </p>
          )}
          <button
            disabled={checked.size === 0}
            onClick={() => onLogged(Array.from(checked))}
            className="w-full bg-leaf text-white font-display font-bold rounded-2xl py-3 mt-2 cursor-pointer disabled:opacity-50"
          >
            Log {checked.size} product{checked.size === 1 ? "" : "en"}
          </button>
        </div>
      )}
    </Sheet>
  );
}
