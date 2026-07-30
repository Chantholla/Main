import { el, openSheet, closeSheet } from "../ui.js";
import { updateProfile, signOut } from "../supabase.js";
import { store, render } from "../main.js";

export function openProfileSheet() {
  const dailyInput = el("input", { class: "text-input", type: "number", min: "1", value: store.profile.daily_goal });
  const weeklyInput = el("input", { class: "text-input", type: "number", min: "1", value: store.profile.weekly_goal });
  const savedMsg = el("p", { style: "font-size:0.75rem;color:var(--leaf-dark);font-weight:700;min-height:1.2em;" }, "");

  const saveBtn = el("button", { class: "btn-secondary" }, "Doelen opslaan");
  saveBtn.addEventListener("click", async () => {
    saveBtn.disabled = true;
    await updateProfile(store.session.user.id, {
      daily_goal: Number(dailyInput.value) || 5,
      weekly_goal: Number(weeklyInput.value) || 30,
    });
    store.profile.daily_goal = Number(dailyInput.value) || 5;
    store.profile.weekly_goal = Number(weeklyInput.value) || 30;
    savedMsg.textContent = "Opgeslagen ✓";
    saveBtn.disabled = false;
  });

  const logoutBtn = el("button", { class: "btn-primary", style: "background:var(--coral);" }, "Uitloggen");
  logoutBtn.addEventListener("click", async () => {
    await signOut();
    closeSheet();
    render();
  });

  openSheet(
    el("div", {}, [
      el("div", { style: "text-align:center;margin-bottom:16px;" }, [
        el("div", { style: "width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#3E8562,#2C7A82);display:flex;align-items:center;justify-content:center;font-size:1.4rem;color:#fff;font-weight:800;margin:0 auto 8px;" },
          store.profile.name.trim()[0]?.toUpperCase() || "A"),
        el("p", { style: "font-weight:700;" }, store.profile.name),
        el("p", { style: "font-size:0.8rem;color:var(--ink-soft);" }, store.session.user.email),
      ]),
      el("p", { class: "eyebrow", style: "margin-bottom:6px;" }, "Doelen"),
      el("label", { style: "font-size:0.75rem;color:var(--ink-soft);" }, "Dagdoel (punten)"),
      dailyInput,
      el("label", { style: "font-size:0.75rem;color:var(--ink-soft);display:block;margin-top:8px;" }, "Weekdoel (punten)"),
      weeklyInput,
      saveBtn,
      savedMsg,
      el("p", { class: "eyebrow", style: "margin:18px 0 6px;" }, "Over deze test"),
      el("p", { style: "font-size:0.78rem;color:var(--ink-soft);" },
        "Plenty doet geen medische beloftes — het gaat om bewustwording van variatie in je voeding. Dit is een kleinschalige lokale test."),
      logoutBtn,
    ])
  );
}
