import { el } from "../ui.js";
import { signIn, signUp } from "../supabase.js";

export function renderAuthScreen() {
  let mode = "login"; // scoped to this render — always starts fresh (e.g. after logout)
  const container = el("div", { style: "min-height:100vh;display:flex;flex-direction:column;justify-content:center;padding:24px 8px;" });

  function paint() {
    const errorNode = el("p", { style: "color:var(--coral);font-size:0.85rem;font-weight:600;min-height:1.2em;" }, "");

    const emailInput = el("input", { class: "text-input", type: "email", placeholder: "E-mailadres", autocomplete: "email" });
    const passwordInput = el("input", { class: "text-input", type: "password", placeholder: "Wachtwoord (min. 8 tekens)", autocomplete: mode === "login" ? "current-password" : "new-password" });
    const nameInput = el("input", { class: "text-input", placeholder: "Je naam" });
    const consentCheckbox = el("input", { type: "checkbox", style: "margin-top:2px;accent-color:var(--leaf);" });

    const submitBtn = el("button", { class: "btn-primary", type: "submit" }, mode === "login" ? "Inloggen" : "Account aanmaken");

    const form = el(
      "form",
      {
        style: "display:flex;flex-direction:column;gap:10px;",
        onsubmit: async (e) => {
          e.preventDefault();
          errorNode.textContent = "";
          submitBtn.disabled = true;
          submitBtn.textContent = "Bezig…";
          try {
            if (mode === "signup") {
              if (!nameInput.value.trim()) throw new Error("Vul je naam in.");
              if (!consentCheckbox.checked) throw new Error("Je moet akkoord gaan met de privacyverklaring.");
              if (passwordInput.value.length < 8) throw new Error("Wachtwoord moet minstens 8 tekens zijn.");
              await signUp(emailInput.value.trim(), passwordInput.value, nameInput.value.trim());
            } else {
              await signIn(emailInput.value.trim(), passwordInput.value);
            }
            // onAuthStateChange in main.js triggers the re-render
          } catch (err) {
            errorNode.textContent = err.message || "Er ging iets mis.";
            submitBtn.disabled = false;
            submitBtn.textContent = mode === "login" ? "Inloggen" : "Account aanmaken";
          }
        },
      },
      [
        mode === "signup" ? nameInput : null,
        emailInput,
        passwordInput,
        mode === "signup"
          ? el("label", { style: "display:flex;gap:8px;align-items:flex-start;font-size:0.75rem;color:var(--ink-soft);" }, [
              consentCheckbox,
              el("span", {}, "Ik ga akkoord dat Plenty bijhoudt welke producten ik log, om mijn voortgang te tonen. Dit is een kleinschalige test."),
            ])
          : null,
        errorNode,
        submitBtn,
      ]
    );

    const toggle = el(
      "p",
      { style: "text-align:center;font-size:0.85rem;color:var(--ink-soft);margin-top:16px;" },
      [
        mode === "login" ? "Nog geen account? " : "Al een account? ",
        el("a", {
          href: "#",
          style: "color:var(--leaf-dark);font-weight:700;text-decoration:none;",
          onclick: (e) => {
            e.preventDefault();
            mode = mode === "login" ? "signup" : "login";
            paint();
          },
        }, mode === "login" ? "Registreer je" : "Log in"),
      ]
    );

    container.replaceChildren(
      el("div", { style: "display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:24px;" }, [
        el("div", { style: "width:36px;height:36px;border-radius:12px;background:linear-gradient(135deg,#3E8562,#2C7A82);display:flex;align-items:center;justify-content:center;font-size:1.1rem;" }, "🦠"),
        el("span", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:1.3rem;" }, "Plenty"),
      ]),
      el("h1", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:1.4rem;text-align:center;margin:0 0 4px;" },
        mode === "login" ? "Welkom terug" : "Maak een account"),
      el("p", { style: "color:var(--ink-soft);font-size:0.85rem;text-align:center;margin:0 0 20px;" },
        "Kleinschalige lokale test — eet je gevarieerd."),
      form,
      toggle
    );
  }

  paint();
  return container;
}
