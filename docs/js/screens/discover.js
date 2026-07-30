import { el, openSheet, renderTabBar, accountAvatar } from "../ui.js";
import { pointsForTier } from "../lib/points.js";
import { isInSeason } from "../lib/season.js";
import { store, navigate, refreshUserData } from "../main.js";
import { updateProfile, insertLog } from "../supabase.js";

const CAT_LABELS = { fruit: "Fruit", groente: "Groente", kruid: "Kruiden" };
const TIER_LABELS = {
  algemeen: "Algemeen — overal verkrijgbaar (+1 punt)",
  zeldzaam: "Zeldzaam — minder alledaags (+2 punten)",
  seizoensgebonden: "Seizoensgebonden — stimuleert lokaal eten (+3 punten)",
};

export function renderDiscoverScreen() {
  let categorie = store.pendingDiscoverFilter?.categorie ?? "alles";
  let subcategorie = store.pendingDiscoverFilter?.subcategorie ?? null;
  let query = "";
  let sort = "az";
  let favoritesOnly = false;
  store.pendingDiscoverFilter = null;

  const loggedCounts = new Map();
  for (const l of store.logs) loggedCounts.set(l.product_id, (loggedCounts.get(l.product_id) || 0) + 1);
  const favorites = new Set(store.profile.favorites || []);

  const container = el("div", {});

  async function toggleFavorite(id) {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    await updateProfile(store.session.user.id, { favorites: [...favorites] });
    store.profile.favorites = [...favorites];
    rerender();
  }

  async function quickLog(product) {
    const today = new Date().toISOString().slice(0, 10);
    if (store.logs.some((l) => l.product_id === product.id && l.logged_for === today)) return;
    const firstEver = !store.logs.some((l) => l.product_id === product.id);
    const points = pointsForTier(product.tier) + (firstEver ? 5 : 0);
    await insertLog({
      user_id: store.session.user.id, product_id: product.id, logged_for: today,
      points, first_ever: firstEver, source: "search",
    });
    await refreshUserData();
    rerender();
  }

  function filteredSorted() {
    let list = store.products;
    if (categorie !== "alles") list = list.filter((p) => p.categorie === categorie);
    if (subcategorie) list = list.filter((p) => p.subcategorie === subcategorie);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((p) => p.naam.toLowerCase().includes(q));
    }
    if (favoritesOnly) list = list.filter((p) => favorites.has(p.id));

    list = [...list];
    if (sort === "az") list.sort((a, b) => a.naam.localeCompare(b.naam));
    else if (sort === "za") list.sort((a, b) => b.naam.localeCompare(a.naam));
    else if (sort === "most") list.sort((a, b) => (loggedCounts.get(b.id) || 0) - (loggedCounts.get(a.id) || 0));
    else if (sort === "least") list.sort((a, b) => (loggedCounts.get(a.id) || 0) - (loggedCounts.get(b.id) || 0));
    else if (sort === "never") list = list.filter((p) => !loggedCounts.has(p.id)).sort((a, b) => a.naam.localeCompare(b.naam));
    else if (sort === "season") list = list.filter((p) => isInSeason(p.seizoenStartMaand, p.seizoenEindMaand)).sort((a, b) => a.naam.localeCompare(b.naam));
    return list;
  }

  function rerender() {
    container.replaceChildren(...build());
  }

  function openDetail(p) {
    openSheet(
      el("div", {}, [
        el("div", { style: "font-size:3rem;text-align:center;margin-bottom:4px;" }, p.emoji),
        el("h2", { style: "font-family:'Sora',sans-serif;font-weight:800;text-align:center;margin:0;" }, p.naam),
        el("p", { style: "text-align:center;color:var(--teal);font-weight:700;font-size:0.8rem;margin:2px 0 0;" }, p.subcategorie),
        el("div", { class: "card", style: "margin-top:12px;display:flex;gap:10px;padding:12px 14px;" }, [
          el("span", {}, "🗓️"), el("span", { style: "font-size:0.8rem;font-weight:600;" }, p.seizoenTekst),
        ]),
        el("div", { class: "card", style: "margin-top:10px;display:flex;gap:10px;padding:12px 14px;" }, [
          el("span", {}, "⭐"), el("span", { style: "font-size:0.8rem;font-weight:600;" }, `+${pointsForTier(p.tier)} punten — ${TIER_LABELS[p.tier]}`),
        ]),
        el("div", { class: "card", style: "margin-top:10px;display:flex;gap:10px;padding:12px 14px;" }, [
          el("span", {}, "💚"), el("span", { style: "font-size:0.8rem;font-weight:600;" }, p.voordeel1),
        ]),
        el("div", { class: "card", style: "margin-top:10px;display:flex;gap:10px;padding:12px 14px;" }, [
          el("span", {}, "💚"), el("span", { style: "font-size:0.8rem;font-weight:600;" }, p.voordeel2),
        ]),
        el("div", { class: "card", style: "margin-top:10px;display:flex;gap:10px;padding:12px 14px;" }, [
          el("span", {}, "🦠"), el("span", { style: "font-size:0.8rem;font-weight:600;" }, p.microbioomTip),
        ]),
        el("button", { class: "btn-primary", onclick: () => quickLog(p) }, "Voeg toe aan log"),
      ])
    );
  }

  function build() {
    const nodes = [];
    nodes.push(
      el("div", { class: "row-flex", style: "padding-top:4px;" }, [
        el("h1", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:1.3rem;margin:0;" }, "Ontdekken"),
        accountAvatar(store.profile.name, () => import("./profile.js").then((m) => m.openProfileSheet())),
      ])
    );

    nodes.push(
      el("div", { style: "display:flex;align-items:center;gap:8px;background:var(--bg-card);border:1.5px solid var(--line);border-radius:16px;padding:10px 14px;margin:12px 0;" }, [
        "🔍",
        el("input", {
          class: "text-input", style: "border:none;padding:0;",
          placeholder: "Zoek in 250+ fruit, groente & kruiden", value: query,
          oninput: (e) => { query = e.target.value; rerender(); },
        }),
      ])
    );

    nodes.push(
      el("div", { class: "chiprow" },
        [["alles", "Alles"], ["fruit", "Fruit"], ["groente", "Groente"], ["kruid", "Kruiden"]].map(([key, label]) =>
          el("span", {
            class: `pill${categorie === key ? " active" : ""}`,
            onclick: () => { categorie = key; subcategorie = null; rerender(); },
          }, label)
        )
      )
    );

    if (categorie !== "alles") {
      const subs = [...new Set(store.products.filter((p) => p.categorie === categorie).map((p) => p.subcategorie))].sort();
      nodes.push(
        el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 8px;" },
          subs.map((sub) =>
            el("span", { class: `pill${subcategorie === sub ? " active" : ""}`, onclick: () => { subcategorie = subcategorie === sub ? null : sub; rerender(); } }, sub)
          )
        )
      );
    }

    nodes.push(el("p", { style: "font-size:0.75rem;font-weight:700;color:var(--ink-soft);margin:10px 2px 6px;" }, "Sorteren & filteren"));
    nodes.push(
      el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;" }, [
        ...[["az", "A-Z"], ["za", "Z-A"], ["most", "Meest gegeten"], ["least", "Minst gegeten"], ["never", "Nog nooit gegeten"], ["season", "In het seizoen"]].map(([key, label]) =>
          el("span", { class: `pill${sort === key ? " active" : ""}`, onclick: () => { sort = key; rerender(); } }, label)
        ),
        el("span", {
          class: `pill${favoritesOnly ? " active" : ""}`,
          style: favoritesOnly ? "background:var(--gold);border-color:var(--gold);" : "",
          onclick: () => { favoritesOnly = !favoritesOnly; rerender(); },
        }, "⭐ Favorieten"),
      ])
    );

    const list = filteredSorted();
    nodes.push(
      el("div", {},
        list.length === 0
          ? [el("p", { style: "text-align:center;color:var(--ink-soft);font-size:0.85rem;padding:30px 0;" }, "Geen producten gevonden.")]
          : list.map((p) => {
              const neverTried = !loggedCounts.has(p.id);
              const inSeason = isInSeason(p.seizoenStartMaand, p.seizoenEindMaand);
              return el("div", { class: "card", style: "display:flex;align-items:center;gap:10px;padding:12px 14px;margin-bottom:8px;cursor:pointer;" }, [
                el("span", {
                  style: `font-size:1rem;cursor:pointer;color:${favorites.has(p.id) ? "var(--gold)" : "var(--ink-soft)"};`,
                  onclick: (e) => { e.stopPropagation(); toggleFavorite(p.id); },
                }, favorites.has(p.id) ? "★" : "☆"),
                el("span", { style: "font-size:1.3rem;", onclick: () => openDetail(p) }, p.emoji),
                el("div", { style: "flex:1;min-width:0;", onclick: () => openDetail(p) }, [
                  el("p", { style: "font-size:0.85rem;font-weight:700;margin:0;" }, p.naam),
                  el("p", { style: "font-size:0.68rem;color:var(--ink-soft);margin:2px 0 0;" }, p.subcategorie),
                  el("div", { style: "display:flex;gap:4px;margin-top:3px;" }, [
                    neverTried ? el("span", { style: "font-size:0.6rem;font-weight:700;background:#EAF3EE;color:var(--leaf-dark);border-radius:999px;padding:2px 6px;" }, "🆕 Nooit geprobeerd") : null,
                    inSeason ? el("span", { style: "font-size:0.6rem;font-weight:700;background:var(--gold-bg);color:var(--gold-ink);border-radius:999px;padding:2px 6px;" }, "🗓️ In seizoen") : null,
                  ]),
                ]),
                el("div", { style: "display:flex;flex-direction:column;align-items:flex-end;gap:4px;width:52px;flex-shrink:0;" }, [
                  el("span", { style: "font-size:0.72rem;font-weight:700;color:var(--leaf-dark);" }, `+${pointsForTier(p.tier)}`),
                  el("button", {
                    style: "width:26px;height:26px;border-radius:50%;background:var(--leaf);color:#fff;border:none;font-size:0.9rem;cursor:pointer;line-height:1;",
                    onclick: (e) => { e.stopPropagation(); quickLog(p); },
                  }, "+"),
                ]),
              ]);
            })
      )
    );

    nodes.push(renderTabBar("discover", navigate));
    return nodes;
  }

  container.replaceChildren(...build());
  return container;
}
