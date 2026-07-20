"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { pointsForTier } from "@/lib/points";
import { AccountAvatar } from "@/components/AccountAvatar";

type Product = {
  id: string;
  naam: string;
  emoji: string;
  categorie: string;
  subcategorie: string;
  tier: string;
  seizoenTekst: string;
  voordeel1: string;
  voordeel2: string;
  microbioomTip: string;
  timesLogged: number;
  everTried: boolean;
  inSeason: boolean;
  isFavorite: boolean;
};

type Sort = "az" | "za" | "most" | "least" | "never" | "season";

const SORTS: { key: Sort; label: string }[] = [
  { key: "az", label: "A-Z" },
  { key: "za", label: "Z-A" },
  { key: "most", label: "Meest gegeten" },
  { key: "least", label: "Minst gegeten" },
  { key: "never", label: "🆕 Nog nooit gegeten" },
  { key: "season", label: "🗓️ In het seizoen" },
];

const TIER_LABEL: Record<string, string> = {
  algemeen: "Algemeen — het hele jaar breed verkrijgbaar",
  zeldzaam: "Zeldzaam — minder gangbaar, extra waardevol voor variatie",
  seizoensgebonden: "Seizoensgebonden — nu op zijn best, en goed voor lokaal/duurzaam eten",
};

export function DiscoverClient({
  initialProducts,
  subcategories,
  userName,
}: {
  initialProducts: Product[];
  subcategories: { fruit: string[]; groente: string[]; kruid: string[] };
  userName: string;
}) {
  const searchParams = useSearchParams();
  const [q, setQ] = useState("");
  const [categorie, setCategorie] = useState(searchParams.get("categorie") ?? "all");
  const [subcategorie, setSubcategorie] = useState(searchParams.get("subcategorie") ?? "");
  const [sort, setSort] = useState<Sort>("az");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [products, setProducts] = useState(initialProducts);
  const [detail, setDetail] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function refresh() {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (categorie !== "all") params.set("categorie", categorie);
    if (subcategorie) params.set("subcategorie", subcategorie);
    params.set("sort", sort);
    if (favoritesOnly) params.set("favoritesOnly", "true");
    const res = await fetch(`/api/discover?${params.toString()}`);
    const data = await res.json();
    setProducts(data.products);
  }

  useEffect(() => {
    const t = setTimeout(refresh, q ? 250 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, categorie, subcategorie, sort, favoritesOnly]);

  async function logProduct(productId: string) {
    const res = await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, day: "today", source: "discover" }),
    });
    const data = await res.json();
    setToast(data.alreadyLoggedToday ? "Al gelogd vandaag" : `+${data.pointsEarned} punten gelogd`);
    setTimeout(() => setToast(null), 1800);
    refresh();
  }

  async function toggleFavorite(productId: string) {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, isFavorite: !p.isFavorite } : p))
    );
    await fetch(`/api/favorites/${productId}`, { method: "POST" });
  }

  const subcatOptions =
    categorie === "fruit"
      ? subcategories.fruit
      : categorie === "groente"
        ? subcategories.groente
        : categorie === "kruid"
          ? subcategories.kruid
          : [];

  return (
    <div className="pb-4">
      <div className="flex items-center justify-between pt-2 pb-1">
        <div className="font-display font-extrabold text-xl">Ontdekken</div>
        <AccountAvatar name={userName} />
      </div>

      <div className="flex items-center gap-2 bg-bg-card border-[1.5px] border-line rounded-2xl px-3.5 py-2.5 mt-2">
        🔍
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Zoek in 250+ fruit, groente & kruiden"
          className="flex-1 outline-none bg-transparent text-[0.85rem] placeholder:text-ink-soft"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 mt-2.5">
        {(["all", "fruit", "groente", "kruid"] as const).map((c) => (
          <button
            key={c}
            onClick={() => {
              setCategorie(c);
              setSubcategorie("");
            }}
            className={`shrink-0 text-xs font-bold px-3 py-1.5 rounded-full border-[1.5px] cursor-pointer ${
              categorie === c ? "bg-leaf text-white border-leaf" : "bg-white border-line text-ink"
            }`}
          >
            {c === "all" ? "Alles" : c === "fruit" ? "Fruit" : c === "groente" ? "Groente" : "Kruiden"}
          </button>
        ))}
      </div>

      {subcatOptions.length > 0 && (
        <div className="flex gap-2 flex-wrap mt-2">
          {subcatOptions.map((sc) => (
            <button
              key={sc}
              onClick={() => setSubcategorie(subcategorie === sc ? "" : sc)}
              className={`text-xs font-bold px-3 py-1.5 rounded-full border-[1.5px] cursor-pointer ${
                subcategorie === sc ? "bg-leaf text-white border-leaf" : "bg-white border-line text-ink"
              }`}
            >
              {sc}
            </button>
          ))}
        </div>
      )}

      <div className="text-xs font-bold text-ink-soft mt-3.5 mb-1.5">Sorteren & filteren</div>
      <div className="flex gap-2 flex-wrap">
        {SORTS.map((s) => (
          <button
            key={s.key}
            onClick={() => setSort(s.key)}
            className={`text-xs font-bold px-3 py-1.5 rounded-full border-[1.5px] cursor-pointer ${
              sort === s.key ? "bg-leaf text-white border-leaf" : "bg-white border-line text-ink"
            }`}
          >
            {s.label}
          </button>
        ))}
        <button
          onClick={() => setFavoritesOnly((v) => !v)}
          className={`text-xs font-bold px-3 py-1.5 rounded-full border-[1.5px] cursor-pointer ${
            favoritesOnly ? "bg-gold text-white border-gold" : "bg-white border-line text-ink"
          }`}
        >
          ⭐ Favorieten
        </button>
      </div>

      <div className="mt-3">
        {products.length === 0 && (
          <p className="text-sm text-ink-soft p-4 text-center">Geen producten gevonden.</p>
        )}
        {products.map((p) => (
          <div
            key={p.id}
            onClick={() => setDetail(p)}
            className="flex items-center gap-3 bg-bg-card rounded-2xl shadow-sm px-3.5 py-3 mb-2.5 cursor-pointer"
          >
            <span className="text-2xl w-9 text-center shrink-0">{p.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(p.id);
                  }}
                  className="text-sm shrink-0 cursor-pointer"
                >
                  {p.isFavorite ? "⭐" : "☆"}
                </button>
                <span className="text-sm font-bold truncate">{p.naam}</span>
              </div>
              <div className="flex items-center gap-1 flex-wrap mt-1">
                <span className="text-[0.6rem] font-bold text-ink-soft bg-bg-app rounded-full px-2 py-0.5">
                  {p.subcategorie}
                </span>
                {!p.everTried && (
                  <span className="text-[0.6rem] font-bold text-leaf-dark bg-[#EAF4EE] rounded-full px-2 py-0.5">
                    🆕 Nooit geprobeerd
                  </span>
                )}
                {p.inSeason && (
                  <span className="text-[0.6rem] font-bold text-[#B5651D] bg-[#FFF3E6] rounded-full px-2 py-0.5">
                    🗓️ In seizoen
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 w-[72px] justify-end">
              <span className="text-xs font-bold text-ink-soft">+{pointsForTier(p.tier)}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  logProduct(p.id);
                }}
                className="w-6 h-6 rounded-full bg-leaf text-white text-sm font-extrabold flex items-center justify-center cursor-pointer shrink-0"
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      {detail && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex items-end justify-center"
          onClick={() => setDetail(null)}
        >
          <div
            className="bg-bg-app w-full max-w-md rounded-t-[28px] p-5 pb-8 max-h-[85%] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-9 h-1.5 bg-line rounded-full mx-auto mb-3.5" />
            <div className="text-5xl text-center mb-1">{detail.emoji}</div>
            <div className="font-display font-extrabold text-xl text-center">{detail.naam}</div>
            <div className="text-xs font-bold text-teal text-center mt-0.5">
              {detail.subcategorie}
            </div>
            <div className="card p-3.5 mt-3 flex gap-2.5 items-start">
              <span className="text-base">🗓️</span>
              <span className="text-xs font-semibold">{detail.seizoenTekst}</span>
            </div>
            <div className="card p-3.5 mt-2.5 flex gap-2.5 items-start">
              <span className="text-base">⭐</span>
              <span className="text-xs font-semibold">
                +{pointsForTier(detail.tier)} punten — {TIER_LABEL[detail.tier]}
              </span>
            </div>
            <div className="card p-3.5 mt-2.5 flex gap-2.5 items-start">
              <span className="text-base">🦠</span>
              <span className="text-xs font-semibold">{detail.microbioomTip}</span>
            </div>
            <div className="card p-3.5 mt-2.5 flex gap-2.5 items-start">
              <span className="text-base">✅</span>
              <span className="text-xs font-semibold">{detail.voordeel1}</span>
            </div>
            <div className="card p-3.5 mt-2.5 flex gap-2.5 items-start">
              <span className="text-base">✅</span>
              <span className="text-xs font-semibold">{detail.voordeel2}</span>
            </div>
            <button
              onClick={() => {
                logProduct(detail.id);
                setDetail(null);
              }}
              className="w-full bg-leaf text-white font-display font-bold rounded-2xl py-3.5 mt-4 cursor-pointer"
            >
              Voeg toe aan log
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 bg-ink text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg z-[95]">
          {toast}
        </div>
      )}
    </div>
  );
}
