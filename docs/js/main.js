import { configured, client, getSession, fetchProfileWithRetry, fetchLogs, fetchUserBadgeKeys } from "./supabase.js";
import { loadAll } from "./data.js";
import { el } from "./ui.js";
import { renderAuthScreen } from "./screens/auth.js";
import { renderOnboardingScreen, onboardingKey } from "./screens/onboarding.js";
import { renderHomeScreen } from "./screens/home.js";
import { renderDashboardScreen } from "./screens/dashboard.js";
import { renderDiscoverScreen } from "./screens/discover.js";

const appRoot = document.getElementById("app");

export const store = {
  session: null,
  profile: null,
  logs: [],
  badgeKeys: new Set(),
  products: [],
  productMap: new Map(),
  badgeCatalog: [],
  screen: "home",
};

export async function refreshUserData() {
  const userId = store.session.user.id;
  const [logs, badgeKeys] = await Promise.all([fetchLogs(userId), fetchUserBadgeKeys(userId)]);
  store.logs = logs;
  store.badgeKeys = badgeKeys;
}

export function navigate(screen) {
  store.screen = screen;
  render();
}

function renderNotConfigured() {
  appRoot.replaceChildren(
    el("div", { style: "padding-top:20vh;text-align:center;" }, [
      el("div", { style: "font-size:2.5rem;" }, "🛠️"),
      el("h1", { style: "font-family:'Sora',sans-serif;" }, "Nog niet ingesteld"),
      el("p", { style: "color:var(--ink-soft);font-size:0.9rem;padding:0 20px;" },
        "config.js mist nog de Supabase URL en anon key. Vul die in en herlaad de pagina."),
    ])
  );
}

export async function render() {
  if (!configured) return renderNotConfigured();

  if (!store.session) {
    appRoot.replaceChildren(renderAuthScreen());
    return;
  }

  if (!store.profile) {
    store.profile = await fetchProfileWithRetry(store.session.user.id);
  }
  if (!store.profile) {
    appRoot.replaceChildren(
      el("p", { style: "padding-top:40vh;text-align:center;color:var(--ink-soft);" }, "Profiel laden mislukt…")
    );
    return;
  }

  if (!localStorage.getItem(onboardingKey(store.session.user.id))) {
    appRoot.replaceChildren(renderOnboardingScreen(store.session.user.id, render));
    return;
  }

  await refreshUserData();

  let screenNode;
  if (store.screen === "dashboard") screenNode = renderDashboardScreen();
  else if (store.screen === "discover") screenNode = renderDiscoverScreen();
  else screenNode = renderHomeScreen();

  appRoot.replaceChildren(screenNode);
}

async function init() {
  if (!configured) return renderNotConfigured();

  const [session] = await Promise.all([getSession(), loadAll().then((d) => Object.assign(store, d))]);
  store.session = session;

  client.auth.onAuthStateChange((_event, session) => {
    store.session = session;
    store.profile = null;
    render();
  });

  render();
}

init();
