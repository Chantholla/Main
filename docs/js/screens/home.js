import { el, openSheet, closeSheet, showBadgePopup, renderTabBar, accountAvatar } from "../ui.js";
import { pointsForTier, FIRST_TIME_BONUS } from "../lib/points.js";
import { isInSeason } from "../lib/season.js";
import { addDays, dayKey, startOfWeek, startOfDay } from "../lib/dates.js";
import { computeStreak } from "../lib/streak.js";
import { evaluateEarnedBadges } from "../lib/badges.js";
import { insertLog, deleteLog, insertUserBadge } from "../supabase.js";
import { store, navigate, refreshUserData } from "../main.js";

const STARTER_IDS = [
  "appel-elstar", "banaan", "wortel-oranje", "tomaat-rond",
  "komkommer", "spinazie", "ui-geel", "aardappel-vastkokend",
];

const GOAL_MESSAGES = [
  "Je darmen zijn je dankbaar 💚",
  "Je microbioom groeit blij van deze diversiteit 🦠",
  "Dagdoel gehaald — mooi gevarieerd bord vandaag!",
  "Weer een dag vol variatie 🌱",
];

function hashString(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function pointsSince(logs, sinceKey) {
  return logs.filter((l) => l.logged_for >= sinceKey).reduce((sum, l) => sum + l.points, 0);
}

function quickAddProducts() {
  const since = dayKey(addDays(new Date(), -30));
  const counts = new Map();
  for (const l of store.logs) {
    if (l.logged_for < since) continue;
    counts.set(l.product_id, (counts.get(l.product_id) || 0) + 1);
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const result = [];
  for (const id of sorted) {
    if (result.length >= 8) break;
    const p = store.productMap.get(id);
    if (p) result.push(p);
  }
  for (const id of STARTER_IDS) {
    if (result.length >= 8) break;
    if (result.find((p) => p.id === id)) continue;
    const p = store.productMap.get(id);
    if (p) result.push(p);
  }
  return result;
}

function tryNewProducts() {
  const loggedIds = new Set(store.logs.map((l) => l.product_id));
  const all = store.products.filter((p) => !loggedIds.has(p.id));
  if (all.length === 0) return [];
  const inSeason = all.filter((p) => isInSeason(p.seizoenStartMaand, p.seizoenEindMaand));
  const rest = all.filter((p) => !isInSeason(p.seizoenStartMaand, p.seizoenEindMaand));
  const ordered = [...inSeason, ...rest];
  const offset = hashString(dayKey(new Date())) % ordered.length;
  return [...ordered.slice(offset), ...ordered.slice(0, offset)].slice(0, 6);
}

async function logProduct(productId, day, { onCelebrate, onBadges } = {}) {
  const today = dayKey(new Date());
  const targetDay = day === "yesterday" ? dayKey(addDays(new Date(), -1)) : today;

  const alreadyToday = store.logs.some((l) => l.product_id === productId && l.logged_for === targetDay);
  if (alreadyToday) return { alreadyLogged: true };

  const product = store.productMap.get(productId);
  const firstEver = !store.logs.some((l) => l.product_id === productId);
  const points = pointsForTier(product.tier) + (firstEver ? FIRST_TIME_BONUS : 0);

  const beforeTodayPoints = day !== "yesterday" ? pointsSince(store.logs, today) : 0;

  await insertLog({
    user_id: store.session.user.id,
    product_id: productId,
    logged_for: targetDay,
    points,
    first_ever: firstEver,
    source: "manual",
  });

  await refreshUserData();

  if (day !== "yesterday") {
    const afterTodayPoints = pointsSince(store.logs, today);
    if (beforeTodayPoints < store.profile.daily_goal && afterTodayPoints >= store.profile.daily_goal) {
      onCelebrate?.(GOAL_MESSAGES[Math.floor(Math.random() * GOAL_MESSAGES.length)]);
    }
  }

  const streakInfo = computeStreak(store.logs, store.session.user.created_at);
  const earnedKeys = evaluateEarnedBadges(store.badgeCatalog, store.logs, store.productMap, streakInfo.streak);
  const newBadgeKeys = earnedKeys.filter((k) => !store.badgeKeys.has(k));
  for (const key of newBadgeKeys) {
    await insertUserBadge(store.session.user.id, key);
  }
  if (newBadgeKeys.length) {
    await refreshUserData();
    const badges = newBadgeKeys.map((k) => store.badgeCatalog.find((b) => b.key === k)).filter(Boolean);
    onBadges?.(badges);
  }

  return { alreadyLogged: false, points, firstEver };
}

export function renderHomeScreen() {
  let logDay = "today";
  let searchQuery = "";

  const container = el("div", {});

  function rerender() {
    container.replaceChildren(...buildBody());
  }

  async function handleLog(productId, day) {
    const result = await logProduct(productId, day, {
      onCelebrate: (msg) => showCelebration(msg),
      onBadges: (badges) => badges.forEach(showBadgePopup),
    });
    if (!result.alreadyLogged) rerender();
  }

  function showCelebration(msg) {
    const overlay = el("div", { class: "overlay", style: "align-items:center;z-index:90;", onclick: () => overlay.remove() }, [
      el("div", { class: "sheet", style: "border-radius:26px;max-width:320px;text-align:center;", onclick: (e) => e.stopPropagation() }, [
        el("div", { style: "font-size:3rem;" }, "🎉"),
        el("h2", { style: "font-family:'Sora',sans-serif;font-weight:800;" }, "Dagdoel gehaald!"),
        el("p", { style: "color:var(--ink-soft);font-size:0.9rem;" }, msg),
      ]),
    ]);
    document.body.appendChild(overlay);
  }

  function buildBody() {
    const today = dayKey(new Date());
    const weekStart = dayKey(startOfWeek(new Date()));
    const streakInfo = computeStreak(store.logs, store.session.user.created_at);
    const todayPoints = pointsSince(store.logs, today);
    const weekPoints = pointsSince(store.logs, weekStart);
    const weekPct = Math.min(120, Math.round((weekPoints / store.profile.weekly_goal) * 100));

    const todayLogs = store.logs.filter((l) => l.logged_for === today);
    const yesterdayKey = dayKey(addDays(new Date(), -1));
    const yesterdayLogs = store.logs.filter((l) => l.logged_for === yesterdayKey);
    const activeLogs = logDay === "today" ? todayLogs : yesterdayLogs;
    const todayIds = new Set(todayLogs.map((l) => l.product_id));

    const nodes = [];

    nodes.push(
      el("div", { style: "display:flex;align-items:center;gap:8px;padding-top:2px;" }, [
        el("div", { style: "width:30px;height:30px;border-radius:10px;background:linear-gradient(135deg,#3E8562,#2C7A82);display:flex;align-items:center;justify-content:center;font-size:0.85rem;" }, "🦠"),
        el("div", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:0.85rem;" }, [
          "Plenty ",
          el("span", { style: "font-weight:500;color:var(--ink-soft);font-size:0.7rem;" }, "· eet je gevarieerd"),
        ]),
      ])
    );

    nodes.push(
      el("div", { class: "row-flex", style: "padding:12px 0 2px;" }, [
        el("div", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:1.4rem;" }, `Hoi ${store.profile.name} 👋`),
        el("div", { style: "display:flex;align-items:center;gap:8px;" }, [
          el("div", { style: "font-size:0.7rem;font-weight:700;background:var(--gold-bg);color:var(--gold-ink);border-radius:999px;padding:4px 10px;white-space:nowrap;" },
            `🔥 ${streakInfo.streak} ${streakInfo.streak === 1 ? "dag" : "dagen"} op rij`),
          accountAvatar(store.profile.name, () => openProfileSheet()),
        ]),
      ])
    );

    nodes.push(
      el("div", { style: "font-size:0.7rem;color:var(--ink-soft);padding:0 2px 8px;" }, [
        "🕊️ Vrije dag deze week: ",
        el("span", { style: "font-weight:700;color:var(--leaf-dark);" }, streakInfo.freeDayUsedThisWeek ? "gebruikt" : "beschikbaar"),
      ])
    );

    const ringDash = Math.min(100.5, (weekPct / 120) * 100.5);
    nodes.push(
      el("div", { class: "card", style: "display:flex;align-items:center;gap:12px;padding:12px 16px;margin:6px 0;" }, [
        el("svg", { width: "40", height: "40", viewBox: "0 0 40 40", style: "flex-shrink:0;" }, [
          (() => { const c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); c.setAttribute("cx","20"); c.setAttribute("cy","20"); c.setAttribute("r","16"); c.setAttribute("fill","none"); c.setAttribute("stroke","var(--line)"); c.setAttribute("stroke-width","5"); return c; })(),
          (() => { const c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); c.setAttribute("cx","20"); c.setAttribute("cy","20"); c.setAttribute("r","16"); c.setAttribute("fill","none"); c.setAttribute("stroke", weekPct >= 100 ? "var(--leaf)" : "var(--gold)"); c.setAttribute("stroke-width","5"); c.setAttribute("stroke-linecap","round"); c.setAttribute("stroke-dasharray", `${ringDash} 100.5`); c.setAttribute("transform","rotate(-90 20 20)"); return c; })(),
        ]),
        el("div", { style: "flex:1;" }, [
          el("div", { style: "font-size:0.8rem;font-weight:700;" }, `${weekPoints} van ${store.profile.weekly_goal} deze week`),
          el("div", { style: "font-size:0.7rem;color:var(--ink-soft);" }, `${weekPct}% van je weekdoel`),
        ]),
        el("div", { style: "font-size:0.7rem;font-weight:800;color:var(--gold-ink);background:var(--gold-bg);padding:6px 10px;border-radius:999px;white-space:nowrap;" }, `⭐ ${todayPoints} punten vandaag`),
      ])
    );

    // search bar
    const resultsBox = el("div", { class: "card", style: "margin-top:8px;padding:6px;max-height:280px;overflow-y:auto;" });
    const searchInput = el("input", {
      class: "text-input",
      placeholder: "Zoek een product om te loggen...",
      value: searchQuery,
      oninput: (e) => {
        searchQuery = e.target.value;
        paintSearchResults();
      },
    });
    function paintSearchResults() {
      const q = searchQuery.trim().toLowerCase();
      if (!q) { resultsBox.classList.add("hidden"); resultsBox.replaceChildren(); return; }
      resultsBox.classList.remove("hidden");
      const matches = store.products.filter((p) => p.naam.toLowerCase().includes(q)).slice(0, 20);
      if (matches.length === 0) {
        resultsBox.replaceChildren(el("p", { style: "font-size:0.8rem;color:var(--ink-soft);padding:8px;" }, "Geen producten gevonden."));
        return;
      }
      resultsBox.replaceChildren(
        ...matches.map((p) =>
          el("div", { style: "display:flex;align-items:center;justify-content:space-between;padding:8px;" }, [
            el("div", { style: "display:flex;align-items:center;gap:8px;min-width:0;" }, [
              el("span", { style: "font-size:1.1rem;" }, p.emoji),
              el("span", { style: "font-size:0.85rem;font-weight:600;" }, p.naam),
            ]),
            el("button", {
              style: "font-size:0.7rem;font-weight:700;background:var(--leaf);color:#fff;border:none;border-radius:999px;padding:6px 12px;cursor:pointer;flex-shrink:0;",
              onclick: async () => { await handleLog(p.id, logDay); searchQuery = ""; },
            }, `+ ${pointsForTier(p.tier)}`),
          ])
        )
      );
    }
    resultsBox.classList.add("hidden");
    nodes.push(el("div", { style: "position:relative;margin-top:6px;" }, [
      el("div", { style: "display:flex;align-items:center;gap:8px;background:var(--bg-card);border:1.5px solid var(--line);border-radius:16px;padding:10px 14px;" }, ["🔍", searchInput]),
    ]));
    nodes.push(resultsBox);

    // voice
    nodes.push(
      el("button", {
        style: "display:inline-flex;align-items:center;gap:6px;background:var(--bg-card);border:1.5px solid var(--line);border-radius:999px;padding:7px 13px;font-size:0.72rem;font-weight:700;color:var(--ink-soft);cursor:pointer;margin-top:8px;",
        onclick: openVoiceSheet,
      }, "🎙️ Spraak-invoer"),
    );

    // today/yesterday log list
    nodes.push(
      el("div", { class: "card", style: "padding:14px 14px 6px;margin:12px 0 4px;" }, [
        el("div", { class: "row-flex", style: "margin-bottom:8px;" }, [
          el("div", { style: "font-size:0.8rem;font-weight:800;" }, `${logDay === "today" ? "Vandaag" : "Gisteren"} gelogd (${activeLogs.length})`),
          el("div", { style: "display:flex;gap:4px;" }, [
            el("span", { class: `pill${logDay === "today" ? " active" : ""}`, style: "padding:5px 10px;font-size:0.68rem;", onclick: () => { logDay = "today"; rerender(); } }, "Vandaag"),
            el("span", { class: `pill${logDay === "yesterday" ? " active" : ""}`, style: "padding:5px 10px;font-size:0.68rem;", onclick: () => { logDay = "yesterday"; rerender(); } }, "Gisteren"),
          ]),
        ]),
        ...(activeLogs.length === 0
          ? [el("p", { style: "font-size:0.78rem;color:var(--ink-soft);padding-bottom:12px;" },
              logDay === "today" ? "Nog niets gelogd vandaag." : "Nog niets gelogd voor gisteren — dit is je kans om een gemiste dag in te halen.")]
          : activeLogs.map((log) => {
              const p = store.productMap.get(log.product_id);
              return el("div", { style: "display:flex;align-items:center;justify-content:space-between;padding:6px 0;" }, [
                el("div", { style: "display:flex;align-items:center;gap:8px;min-width:0;" }, [
                  el("span", { style: "font-size:1.1rem;" }, p?.emoji || "🍽️"),
                  el("span", { style: "font-size:0.85rem;font-weight:600;" }, p?.naam || log.product_id),
                  log.first_ever ? el("span", { style: "font-size:0.6rem;font-weight:700;background:var(--gold-bg);color:var(--gold-ink);border-radius:999px;padding:2px 6px;" }, "+5 nieuw") : null,
                  el("span", { style: "font-size:0.7rem;color:var(--ink-soft);" }, `+${log.points}`),
                ]),
                el("button", {
                  style: "background:none;border:none;color:var(--ink-soft);font-size:0.9rem;cursor:pointer;",
                  onclick: async () => { await deleteLog(log.id); await refreshUserData(); rerender(); },
                }, "✕"),
              ]);
            })),
      ])
    );

    // quick add
    nodes.push(el("div", { class: "row-flex", style: "margin-top:16px;margin-bottom:4px;align-items:baseline;" }, [
      el("span", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:0.95rem;" }, "Jouw meest frequente producten"),
      el("span", { style: "font-size:0.7rem;color:var(--ink-soft);" }, "tik om te loggen"),
    ]));
    nodes.push(
      el("div", { class: "grid4" },
        quickAddProducts().map((p) => {
          const logged = todayIds.has(p.id);
          return el("button", { class: "tile", onclick: () => handleLog(p.id, "today") }, [
            el("span", { class: "emoji" }, p.emoji),
            el("span", { class: "name" }, p.naam),
            el("span", { class: "pts" }, `+${pointsForTier(p.tier)}`),
            el("span", { class: `status${logged ? " done" : ""}` }, logged ? "✓ gelogd" : "Klik om te loggen"),
          ]);
        })
      )
    );

    // try new
    nodes.push(el("div", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:0.95rem;margin-top:16px;margin-bottom:4px;" }, "Probeer iets nieuws"));
    nodes.push(
      el("div", { style: "display:flex;gap:10px;overflow-x:auto;padding-bottom:4px;" },
        tryNewProducts().map((p) => {
          const inSeason = isInSeason(p.seizoenStartMaand, p.seizoenEindMaand);
          return el("button", { class: "tile", style: "width:92px;flex-shrink:0;", onclick: () => handleLog(p.id, "today") }, [
            el("span", { class: "emoji" }, p.emoji),
            el("span", { class: "name" }, p.naam),
            inSeason ? el("span", { style: "font-size:0.55rem;color:var(--leaf-dark);font-weight:700;" }, "🗓️ seizoen") : null,
            el("span", { class: "pts" }, `+${pointsForTier(p.tier)}`),
          ]);
        })
      )
    );

    nodes.push(renderTabBar("home", navigate));

    return nodes;
  }

  function openVoiceSheet() {
    const Impl = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Impl) {
      openSheet(el("div", { style: "text-align:center;padding:20px 4px;" }, [
        el("p", { style: "font-weight:600;" }, "Spraakherkenning wordt niet ondersteund in deze browser."),
        el("p", { style: "font-size:0.8rem;color:var(--ink-soft);" }, "Probeer Chrome/Safari, of gebruik de zoekbalk."),
      ]));
      return;
    }
    const body = el("div", { style: "text-align:center;padding:20px 4px;" }, [
      el("div", { style: "width:80px;height:80px;border-radius:50%;margin:0 auto 16px;background:linear-gradient(135deg,#3E8562,#2C7A82);display:flex;align-items:center;justify-content:center;font-size:1.8rem;" }, "🎙️"),
      el("p", { style: "font-weight:600;" }, "Ik luister… noem de producten die je at"),
    ]);
    openSheet(body);

    const recognition = new Impl();
    recognition.lang = "nl-NL";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      showVoiceConfirm(transcript);
    };
    recognition.onerror = () => closeSheet();
    recognition.start();
  }

  function matchProductsFromTranscript(transcript) {
    const phrases = transcript.split(/,| en |\n/gi).map((p) => p.trim()).filter(Boolean);
    const recognized = [];
    const unrecognized = [];
    for (const phrase of phrases) {
      const np = phrase.toLowerCase();
      const match = store.products.find((p) => p.naam.toLowerCase().includes(np) || np.includes(p.naam.split(" – ")[0].toLowerCase()));
      if (match && !recognized.find((r) => r.id === match.id)) recognized.push(match);
      else if (!match) unrecognized.push(phrase);
    }
    return { recognized, unrecognized };
  }

  function showVoiceConfirm(transcript) {
    const { recognized, unrecognized } = matchProductsFromTranscript(transcript);
    const checked = new Set(recognized.map((p) => p.id));
    const chipRow = el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:8px 0 4px;" });
    function paintChips() {
      chipRow.replaceChildren(
        ...recognized.map((p) =>
          el("button", {
            style: `font-size:0.72rem;font-weight:700;border-radius:999px;padding:7px 13px;border:1.5px solid ${checked.has(p.id) ? "var(--leaf)" : "var(--line)"};background:${checked.has(p.id) ? "var(--leaf)" : "#fff"};color:${checked.has(p.id) ? "#fff" : "var(--ink-soft)"};cursor:pointer;`,
            onclick: () => { checked.has(p.id) ? checked.delete(p.id) : checked.add(p.id); paintChips(); },
          }, `${p.emoji} ${p.naam}`)
        ),
        ...unrecognized.map((u) =>
          el("span", { style: "font-size:0.72rem;font-weight:600;border-radius:999px;padding:7px 13px;border:1.5px solid var(--line);color:var(--ink-soft);text-decoration:line-through;" }, u)
        )
      );
    }
    paintChips();
    const logBtn = el("button", { class: "btn-primary" }, `Log ${checked.size} producten`);
    logBtn.addEventListener("click", async () => {
      for (const id of checked) await handleLog(id, "today");
      closeSheet();
    });
    openSheet(el("div", {}, [
      el("p", { style: "text-align:center;font-weight:600;margin-bottom:8px;" }, "Dit hebben we gehoord:"),
      chipRow,
      unrecognized.length ? el("p", { style: "font-size:0.72rem;color:var(--ink-soft);text-align:center;" }, "Niet herkend: gebruik de zoekbalk om deze alsnog toe te voegen.") : null,
      logBtn,
    ]));
  }

  function openProfileSheet() {
    import("./profile.js").then((m) => m.openProfileSheet());
  }

  container.replaceChildren(...buildBody());
  return container;
}
