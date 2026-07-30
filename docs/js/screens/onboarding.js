import { el } from "../ui.js";

const SLIDES = [
  { emoji: "🦠", title: "Je darmen houden van variatie", body: "Je darmen herbergen duizenden soorten bacteriën. Hoe meer verschillende planten je eet, hoe diverser die gemeenschap kan worden." },
  { emoji: "🌈", title: "Niet hoeveel, maar hoe verschillend", body: "De meeste mensen eten genoeg groente en fruit qua hoeveelheid, maar steeds dezelfde paar soorten. Plenty draait om variatie, niet volume." },
  { emoji: "🎮", title: "Ontdek, verzamel, deel", body: "Log wat je eet en verzamel badges voor nieuwe producten en streaks." },
];

export function onboardingKey(userId) {
  return `plenty_onboarded_${userId}`;
}

export function renderOnboardingScreen(userId, onDone) {
  let step = 0;

  const content = el("div", {});
  const dots = el("div", { style: "display:flex;gap:6px;justify-content:center;margin:16px 0;" });
  const nextBtn = el("button", { class: "btn-primary" }, "Volgende");
  const skipBtn = el("button", { class: "btn-secondary" }, "Sla over");

  function finish() {
    localStorage.setItem(onboardingKey(userId), "1");
    onDone();
  }

  function paint() {
    const s = SLIDES[step];
    content.replaceChildren(
      el("div", { style: "font-size:3.2rem;text-align:center;margin-bottom:6px;" }, s.emoji),
      el("h1", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:1.2rem;text-align:center;margin:0 0 6px;" }, s.title),
      el("p", { style: "color:var(--ink-soft);font-size:0.85rem;text-align:center;" }, s.body)
    );
    dots.replaceChildren(
      ...SLIDES.map((_, i) =>
        el("div", { style: `width:6px;height:6px;border-radius:50%;background:${i === step ? "var(--leaf)" : "var(--line)"};` })
      )
    );
    nextBtn.textContent = step === SLIDES.length - 1 ? "Aan de slag" : "Volgende";
  }

  nextBtn.addEventListener("click", () => {
    if (step === SLIDES.length - 1) finish();
    else { step += 1; paint(); }
  });
  skipBtn.addEventListener("click", finish);

  paint();

  return el("div", { style: "min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;" }, [
    el("div", { class: "card", style: "width:100%;max-width:360px;padding:24px;" }, [content, dots, nextBtn, skipBtn]),
  ]);
}
