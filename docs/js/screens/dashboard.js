import { el, renderTabBar, accountAvatar } from "../ui.js";
import { pointsForTier } from "../lib/points.js";
import { addDays, dayKey, startOfWeek, startOfMonth, monthKey } from "../lib/dates.js";
import { computeBadgeProgress } from "../lib/badges.js";
import { computeStreak } from "../lib/streak.js";
import { store, navigate } from "../main.js";

const CAT_COLORS = { fruit: "var(--cat-fruit)", groente: "var(--cat-veg)", kruid: "var(--cat-herb)" };
const CAT_LABELS = { fruit: "Fruit", groente: "Groente", kruid: "Kruiden" };

function periodRange(period, at = new Date()) {
  if (period === "day") return { start: dayKey(at), goal: store.profile.daily_goal, label: "VANDAAG" };
  if (period === "week") return { start: dayKey(startOfWeek(at)), goal: store.profile.weekly_goal, label: "DEZE WEEK" };
  if (period === "month") return { start: dayKey(startOfMonth(at)), goal: store.profile.monthly_goal ?? 50, label: "DEZE MAAND" };
  return { start: "0000-01-01", goal: null, label: "ALTIJD" };
}

function logsInPeriod(period) {
  const { start } = periodRange(period);
  return store.logs.filter((l) => l.logged_for >= start);
}

export function renderDashboardScreen() {
  let period = "week";
  let tab = "overzicht";
  const container = el("div", {});

  function rerender() {
    container.replaceChildren(...build());
  }

  function build() {
    const nodes = [];
    nodes.push(
      el("div", { class: "row-flex", style: "padding-top:4px;" }, [
        el("h1", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:1.3rem;margin:0;" }, "Dashboard"),
        accountAvatar(store.profile.name, () => import("./profile.js").then((m) => m.openProfileSheet())),
      ])
    );

    nodes.push(
      el("div", { style: "display:flex;gap:6px;background:var(--bg-card);border-radius:16px;padding:4px;margin:12px 0 10px;" },
        ["overzicht", "performance"].map((t) =>
          el("button", {
            style: `flex:1;border:none;border-radius:12px;padding:8px;font-size:0.78rem;font-weight:700;cursor:pointer;background:${tab === t ? "var(--leaf)" : "transparent"};color:${tab === t ? "#fff" : "var(--ink)"};font-family:'Sora',sans-serif;`,
            onclick: () => { tab = t; rerender(); },
          }, t === "overzicht" ? "Overzicht" : "Performance")
        )
      )
    );

    if (tab === "performance") {
      nodes.push(...buildPerformance());
      nodes.push(renderTabBar("dashboard", navigate));
      return nodes;
    }

    nodes.push(
      el("div", { class: "chiprow" },
        [["day", "Dag"], ["week", "Week"], ["month", "Maand"], ["always", "Altijd"]].map(([key, label]) =>
          el("span", { class: `pill${period === key ? " active" : ""}`, onclick: () => { period = key; rerender(); } }, label)
        )
      )
    );

    nodes.push(...buildOverzicht());
    nodes.push(renderTabBar("dashboard", navigate));
    return nodes;
  }

  function buildOverzicht() {
    const nodes = [];
    const { start, goal, label } = periodRange(period);
    const logs = logsInPeriod(period);
    const totalPoints = logs.reduce((s, l) => s + l.points, 0);
    const uniqueProducts = new Set(logs.map((l) => l.product_id)).size;

    if (goal !== null) {
      const pct = Math.min(120, Math.round((totalPoints / goal) * 100));
      const goalReached = totalPoints >= goal;
      nodes.push(
        el("div", { class: "card", style: "text-align:center;padding:20px 16px;" }, [
          el("p", { class: "eyebrow" }, label),
          el("div", { style: "height:10px;background:var(--line);border-radius:999px;margin:14px 0 8px;overflow:hidden;" }, [
            el("div", { style: `height:100%;width:${Math.min(100, pct)}%;background:${goalReached ? "var(--leaf)" : "var(--gold)"};border-radius:999px;` }),
          ]),
          el("p", { style: "font-size:1.6rem;font-weight:800;font-family:'Sora',sans-serif;margin:4px 0;" }, `${totalPoints}`),
          el("p", { style: "font-size:0.8rem;color:var(--ink-soft);" }, `van je doel van ${goal} punten`),
          goalReached ? el("p", { style: "font-weight:800;color:var(--leaf-dark);font-size:0.85rem;" }, "Doel behaald! 🎉") : null,
        ])
      );
    }

    // category breakdown
    const catCounts = { fruit: 0, groente: 0, kruid: 0 };
    for (const l of logs) {
      const p = store.productMap.get(l.product_id);
      if (p && catCounts[p.categorie] !== undefined) catCounts[p.categorie]++;
    }
    const catTotal = Object.values(catCounts).reduce((a, b) => a + b, 0) || 1;
    nodes.push(el("p", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:0.9rem;margin:16px 0 8px;" }, "Per categorie"));
    nodes.push(
      el("div", { class: "card", style: "padding:14px;" },
        Object.entries(catCounts).map(([cat, count]) => {
          const pct = Math.round((count / catTotal) * 100);
          return el("div", { style: "display:flex;align-items:center;gap:8px;margin:6px 0;" }, [
            el("span", { style: `width:8px;height:8px;border-radius:50%;background:${CAT_COLORS[cat]};flex-shrink:0;` }),
            el("span", { style: "font-size:0.78rem;width:64px;flex-shrink:0;" }, CAT_LABELS[cat]),
            el("div", { style: "flex:1;height:8px;background:var(--line);border-radius:999px;overflow:hidden;" }, [
              el("div", { style: `height:100%;width:${pct}%;background:${CAT_COLORS[cat]};border-radius:999px;` }),
            ]),
            el("span", { style: "font-size:0.75rem;font-weight:700;width:36px;text-align:right;flex-shrink:0;" }, `${pct}%`),
          ]);
        })
      )
    );

    // subcategory pills
    const byCat = { fruit: new Set(), groente: new Set(), kruid: new Set() };
    for (const p of store.products) byCat[p.categorie]?.add(p.subcategorie);
    for (const [cat, subs] of Object.entries(byCat)) {
      nodes.push(el("p", { style: "font-size:0.75rem;font-weight:700;color:var(--ink-soft);margin:14px 2px 6px;" }, `${CAT_LABELS[cat]}-subcategorieën — tik om te ontdekken`));
      nodes.push(
        el("div", { class: "chiprow" },
          [...subs].sort().map((sub) =>
            el("span", { class: "pill", onclick: () => { store.pendingDiscoverFilter = { categorie: cat, subcategorie: sub }; navigate("discover"); } }, sub)
          )
        )
      );
    }

    // stat tiles
    const tileLabels = period === "always"
      ? ["Totaal ooit", "Gem. per dag", "Unieke soorten"]
      : ["Punten", "Producten gelogd", "Unieke soorten"];
    const days = Math.max(1, Math.round((Date.now() - new Date(start === "0000-01-01" ? store.session.user.created_at : start).getTime()) / 86400000) + 1);
    const tileValues = period === "always"
      ? [totalPoints, Math.round((totalPoints / days) * 10) / 10, uniqueProducts]
      : [totalPoints, logs.length, uniqueProducts];
    nodes.push(
      el("div", { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:16px 0;" },
        tileLabels.map((label, i) =>
          el("div", { class: "card", style: "text-align:center;padding:12px 4px;" }, [
            el("p", { style: "font-size:1.2rem;font-weight:800;font-family:'Sora',sans-serif;margin:0;" }, String(tileValues[i])),
            el("p", { style: "font-size:0.65rem;color:var(--ink-soft);margin:2px 0 0;" }, label),
          ])
        )
      )
    );

    // top products
    const counts = new Map();
    for (const l of logs) counts.set(l.product_id, (counts.get(l.product_id) || 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
    nodes.push(el("p", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:0.9rem;margin:8px 0 8px;" }, "Top 10 meest gegeten producten"));
    nodes.push(
      el("div", { class: "card", style: "padding:6px 14px;" },
        top.length === 0
          ? [el("p", { style: "font-size:0.8rem;color:var(--ink-soft);padding:10px 0;" }, "Nog niets gelogd in deze periode.")]
          : top.map(([id, count], i) => {
              const p = store.productMap.get(id);
              return el("div", { style: "display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);" }, [
                el("span", { style: "font-size:0.75rem;color:var(--ink-soft);width:14px;" }, String(i + 1)),
                el("span", { style: "font-size:1.05rem;" }, p?.emoji || "🍽️"),
                el("span", { style: "font-size:0.82rem;font-weight:600;flex:1;" }, p?.naam || id),
                el("span", { style: "font-size:0.78rem;color:var(--ink-soft);" }, `${count}x`),
              ]);
            })
      )
    );

    return nodes;
  }

  function buildPerformance() {
    const streakInfo = computeStreak(store.logs, store.session.user.created_at);
    return [
      el("div", { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:4px;" },
        store.badgeCatalog.map((badge) => {
          const earned = store.badgeKeys.has(badge.key);
          const { progress, target } = computeBadgeProgress(badge.criteria, store.logs, store.productMap, streakInfo.streak);
          return el("div", { class: "card", style: `text-align:center;padding:14px 6px;${earned ? "" : "opacity:.55;"}` }, [
            el("div", { style: "font-size:1.7rem;" }, earned ? badge.icon : "🔒"),
            el("p", { style: "font-size:0.68rem;font-weight:700;margin:6px 0 2px;" }, badge.name),
            el("p", { style: "font-size:0.62rem;color:var(--ink-soft);" }, earned ? "Behaald" : `${Math.min(progress, target)}/${target}`),
          ]);
        })
      ),
    ];
  }

  container.replaceChildren(...build());
  return container;
}
