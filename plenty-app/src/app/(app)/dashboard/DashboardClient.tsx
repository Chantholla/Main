"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AccountAvatar } from "@/components/AccountAvatar";

type Period = "day" | "week" | "month" | "alltime";

type Product = {
  id: string;
  naam: string;
  emoji: string;
  categorie: string;
  subcategorie: string;
  tier: string;
};

type Overview = {
  period: Period;
  periodLabel: string;
  current: number;
  goal: number;
  trend: { delta: number; label: string } | null;
  categoryBreakdown: { fruit: number; groente: number; kruid: number };
  subcatByCategory: { fruit: string[]; groente: string[]; kruid: string[] };
  stats: { label: string; value: number }[];
  chart: { label: string; value: number; goal: number; done: boolean }[];
  top10: { product: Product; count: number }[];
};

type ActiveChallenge = {
  id: string;
  title: string;
  icon: string;
  description: string;
  progress: number;
  target: number;
} | null;

type BadgeItem = {
  key: string;
  name: string;
  icon: string;
  benefitText: string;
  challengeTitle: string | null;
  earned: boolean;
  count: number;
  progress: number;
  target: number;
};

const PERIODS: { key: Period; label: string }[] = [
  { key: "day", label: "Dag" },
  { key: "week", label: "Week" },
  { key: "month", label: "Maand" },
  { key: "alltime", label: "Altijd" },
];

export function DashboardClient({
  initialOverview,
  userName,
}: {
  initialOverview: Overview;
  userName: string;
}) {
  const [subtab, setSubtab] = useState<"overview" | "performance">("overview");
  const [period, setPeriod] = useState<Period>("day");
  const [overview, setOverview] = useState(initialOverview);
  const [loading, setLoading] = useState(false);
  const [viz, setViz] = useState<"gauge" | "bar">("gauge");
  const [activeChallenge, setActiveChallenge] = useState<ActiveChallenge>(null);
  const [badges, setBadges] = useState<BadgeItem[] | null>(null);
  const [showShare, setShowShare] = useState(false);

  useEffect(() => {
    fetch(`/api/dashboard?period=${period}`)
      .then((r) => r.json())
      .then((data) => {
        setOverview(data);
        setLoading(false);
      });
  }, [period]);

  function selectPeriod(p: Period) {
    setLoading(true);
    setPeriod(p);
  }

  useEffect(() => {
    fetch("/api/challenges/active")
      .then((r) => r.json())
      .then((d) => setActiveChallenge(d.individual));
  }, []);

  useEffect(() => {
    if (subtab === "performance" && !badges) {
      fetch("/api/badges")
        .then((r) => r.json())
        .then((d) => setBadges(d.badges));
    }
  }, [subtab, badges]);

  async function adjustGoal(delta: number) {
    if (period === "alltime") return;
    const newGoal = Math.max(1, overview.goal + delta);
    setOverview({ ...overview, goal: newGoal });
    await fetch("/api/user/goals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ period, value: newGoal }),
    });
    fetch(`/api/dashboard?period=${period}`)
      .then((r) => r.json())
      .then(setOverview);
  }

  const pct = Math.min(120, Math.round((overview.current / Math.max(1, overview.goal)) * 100));
  const goalReached = overview.current >= overview.goal;
  const gaugeColor = goalReached ? "#2E6B4C" : "#E8A93B";
  const barColor = goalReached ? "linear-gradient(90deg,#3E8562,#2E6B4C)" : "linear-gradient(90deg,#E8A93B,#D69433)";

  // half-circle gauge: arc length ~270 (approx path length used in mockup)
  const arcLen = 270;
  const fillLen = Math.min(1, pct / 100) * arcLen;

  return (
    <div className="pb-4">
      <div className="flex items-center justify-between pt-2 pb-1">
        <div className="font-display font-extrabold text-xl">Dashboard</div>
        <AccountAvatar name={userName} />
      </div>

      <div className="flex bg-bg-card border-[1.5px] border-line rounded-full p-1 mt-2 mb-3">
        {(["overview", "performance"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setSubtab(t)}
            className={`flex-1 text-xs font-bold py-2 rounded-full cursor-pointer ${
              subtab === t ? "bg-leaf text-white" : "text-ink-soft"
            }`}
          >
            {t === "overview" ? "Overzicht" : "Performance"}
          </button>
        ))}
      </div>

      {subtab === "overview" && (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <div className="flex items-center gap-2">
            <div className="flex-1 flex bg-bg-card border-[1.5px] border-line rounded-full p-1">
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  onClick={() => selectPeriod(p.key)}
                  className={`flex-1 text-[0.7rem] font-bold py-1.5 rounded-full cursor-pointer ${
                    period === p.key ? "bg-leaf text-white" : "text-ink-soft"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowShare(true)}
              className="w-[38px] h-[38px] rounded-full card flex items-center justify-center text-base shrink-0 cursor-pointer"
            >
              📤
            </button>
          </div>

          <Link
            href="/challenges"
            className="card flex items-center gap-3 px-3.5 py-3 mt-3 cursor-pointer"
          >
            <div className="text-2xl">{activeChallenge?.icon ?? "🎯"}</div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold">
                {activeChallenge?.title ?? "Nog geen actieve challenge"}
              </div>
              <div className="text-[0.7rem] text-ink-soft">
                {activeChallenge
                  ? `${activeChallenge.progress} van de ${activeChallenge.target} — tik voor alle challenges`
                  : "Tik om er een te kiezen"}
              </div>
            </div>
            <span className="text-ink-soft">›</span>
          </Link>

          <div className="card p-4 mt-3 text-center">
            <div className="text-xs font-bold uppercase tracking-wide text-ink-soft">
              {overview.periodLabel}
            </div>
            <div className="flex gap-1.5 justify-center my-2.5">
              {(["gauge", "bar"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setViz(v)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-full border-[1.5px] cursor-pointer ${
                    viz === v ? "bg-leaf text-white border-leaf" : "border-line text-ink-soft"
                  }`}
                >
                  {v === "gauge" ? "Gauge" : "Voortgangsbalk"}
                </button>
              ))}
            </div>

            {viz === "gauge" ? (
              <div className="relative flex flex-col items-center">
                <svg viewBox="0 0 200 110" width="200" height="110">
                  <path
                    d="M14 104 A86 86 0 0 1 186 104"
                    fill="none"
                    stroke="var(--line)"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                  <path
                    d="M14 104 A86 86 0 0 1 186 104"
                    fill="none"
                    stroke={gaugeColor}
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={`${fillLen} ${arcLen}`}
                  />
                </svg>
                <div className="-mt-6">
                  <div className="font-display font-extrabold text-2xl">{overview.current}</div>
                  <div className="text-xs text-ink-soft">van je doel van {overview.goal} punten</div>
                </div>
              </div>
            ) : (
              <div className="pt-2">
                <div className="flex justify-between items-baseline mb-2">
                  <div className="font-display font-extrabold text-2xl">{overview.current}</div>
                  <div className="text-xs text-ink-soft">van {overview.goal} punten</div>
                </div>
                <div className="relative h-4 bg-line rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.min(100, pct)}%`, background: barColor }}
                  />
                </div>
              </div>
            )}
            <div className={`text-sm font-bold mt-2 ${goalReached ? "text-leaf-dark" : "text-[#B5651D]"}`}>
              {goalReached
                ? "Doel behaald! 🎉"
                : `Nog ${Math.max(0, overview.goal - overview.current)} te gaan`}
            </div>
            {overview.trend && (
              <div
                className={`text-xs font-bold mt-1 ${
                  overview.trend.delta >= 0 ? "text-leaf-dark" : "text-[#9C4A3C]"
                }`}
              >
                {overview.trend.delta >= 0 ? "▲" : "▼"} {overview.trend.delta >= 0 ? "+" : ""}
                {overview.trend.delta} t.o.v. {overview.trend.label}
              </div>
            )}
            {period !== "alltime" && (
              <div className="flex items-center justify-center gap-4 mt-3">
                <button
                  onClick={() => adjustGoal(-1)}
                  className="w-7 h-7 rounded-full border-[1.5px] border-line font-bold cursor-pointer"
                >
                  –
                </button>
                <span className="text-xs font-bold">
                  Doel: {overview.goal} / {period === "day" ? "dag" : period === "week" ? "week" : "maand"}
                </span>
                <button
                  onClick={() => adjustGoal(1)}
                  className="w-7 h-7 rounded-full border-[1.5px] border-line font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            )}
          </div>

          <div className="font-display font-bold text-sm mt-4 mb-1.5">
            {period === "month"
              ? "Variatie per week, laatste 4 weken"
              : period === "alltime"
                ? "Variatie per maand, laatste 6 maanden"
                : "Dagelijkse variatie, laatste 7 dagen"}
          </div>
          <div className="flex items-end justify-between gap-1.5 h-28 card p-3">
            {overview.chart.map((b, i) => {
              const h = Math.max(6, Math.min(100, (b.value / Math.max(1, b.goal)) * 100));
              return (
                <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                  <span className="text-[0.6rem]">{b.done ? "✓" : "○"}</span>
                  <div
                    className="w-full rounded-md"
                    style={{
                      height: `${h}%`,
                      background: b.done ? "var(--leaf)" : "var(--gold)",
                      minHeight: 4,
                    }}
                  />
                  <span className="text-[0.6rem] text-ink-soft">{b.label}</span>
                </div>
              );
            })}
          </div>

          <div className="font-display font-bold text-sm mt-4 mb-1.5">Per categorie</div>
          <div className="card p-3.5 space-y-2.5">
            {(
              [
                ["fruit", "Fruit", "var(--cat-fruit)"],
                ["groente", "Groente", "var(--cat-veg)"],
                ["kruid", "Kruiden", "var(--cat-herb)"],
              ] as const
            ).map(([key, label, color]) => (
              <div key={key} className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
                <span className="text-xs font-semibold w-16 shrink-0">{label}</span>
                <div className="flex-1 h-2 bg-line rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${overview.categoryBreakdown[key]}%`, background: color }}
                  />
                </div>
                <span className="text-xs text-ink-soft w-9 text-right shrink-0">
                  {overview.categoryBreakdown[key]}%
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4">
            {overview.stats.map((s, i) => (
              <div key={i} className="card p-3 text-center">
                <div className="font-display font-extrabold text-xl">{s.value}</div>
                <div className="text-[0.65rem] text-ink-soft mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {(["groente", "fruit", "kruid"] as const).map((cat) => (
            <div key={cat}>
              <div className="text-xs font-bold text-ink-soft mt-4 mb-1.5">
                {cat === "groente" ? "Groente" : cat === "fruit" ? "Fruit" : "Kruiden"}-subcategorieën{" "}
                <span className="font-medium">— tik om te ontdekken</span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {overview.subcatByCategory[cat].map((sc) => (
                  <Link
                    key={sc}
                    href={`/discover?categorie=${cat}&subcategorie=${encodeURIComponent(sc)}`}
                    className="shrink-0 text-xs font-semibold bg-white border-[1.5px] border-line rounded-full px-3 py-1.5"
                  >
                    {sc}
                  </Link>
                ))}
              </div>
            </div>
          ))}

          <div className="font-display font-bold text-sm mt-4 mb-1.5">Meest gegeten producten</div>
          <div className="card p-2">
            {overview.top10.length === 0 && (
              <p className="text-xs text-ink-soft p-3">Nog geen producten gelogd in deze periode.</p>
            )}
            {overview.top10.map((t, i) => (
              <div key={t.product.id} className="flex items-center gap-2.5 px-2 py-2">
                <span className="text-xs text-ink-soft w-4 shrink-0">{i + 1}</span>
                <span className="text-lg">{t.product.emoji}</span>
                <span className="text-sm font-semibold flex-1 truncate">{t.product.naam}</span>
                <span className="text-xs text-ink-soft shrink-0">{t.count}x</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {subtab === "performance" && (
        <div>
          <div className="font-display font-bold text-sm mt-2 mb-1">
            Badges{" "}
            <span className="text-ink-soft font-medium">
              {badges ? `(${badges.filter((b) => b.earned).length}/${badges.length} behaald)` : ""}
            </span>
          </div>
          <p className="text-xs text-ink-soft mb-3">
            Verzameld door te loggen en nieuwe producten te proberen.
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {badges?.map((b) => (
              <div key={b.key} className="card relative p-3 text-center">
                {b.count > 1 && (
                  <span className="absolute top-1.5 right-1.5 text-[0.6rem] font-bold bg-gold text-white rounded-full px-1.5 py-0.5">
                    ×{b.count}
                  </span>
                )}
                <div className="text-3xl">{b.earned ? b.icon : "🔒"}</div>
                <div className="text-[0.65rem] font-bold mt-1.5 leading-tight">{b.name}</div>
                {!b.earned && (
                  <div className="text-[0.6rem] text-ink-soft mt-1">
                    {b.progress}/{b.target}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {showShare && (
        <ShareSheet overview={overview} onClose={() => setShowShare(false)} />
      )}
    </div>
  );
}

function ShareSheet({ overview, onClose }: { overview: Overview; onClose: () => void }) {
  const text = `Ik heb ${overview.periodLabel.toLowerCase()} ${overview.current} van mijn doel van ${overview.goal} punten gescoord met Plenty 🌱 — variatie in fruit, groente en kruiden!`;
  const [copied, setCopied] = useState(false);
  return (
    <div className="fixed inset-0 z-[80] bg-black/50 flex items-end justify-center" onClick={onClose}>
      <div
        className="bg-bg-app w-full max-w-md rounded-t-[28px] p-5 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1.5 bg-line rounded-full mx-auto mb-3.5" />
        <h2 className="font-display font-extrabold text-lg mb-2">Deel je voortgang</h2>
        <p className="text-sm text-ink-soft bg-bg-card border-[1.5px] border-line rounded-2xl p-3.5 mb-3">
          {text}
        </p>
        <div className="flex gap-2">
          <button
            onClick={async () => {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="flex-1 text-sm font-bold border-[1.5px] border-line rounded-2xl py-3 cursor-pointer"
          >
            {copied ? "Gekopieerd!" : "Kopieer"}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-sm font-bold text-white bg-leaf rounded-2xl py-3 text-center cursor-pointer"
          >
            WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
