export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "class") node.className = v;
    else if (k === "html") node.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null && v !== false) node.setAttribute(k, v === true ? "" : v);
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

let sheetOverlay = null;

export function openSheet(contentNode, { onClose } = {}) {
  closeSheet();
  const overlay = el("div", { class: "overlay", onclick: (e) => { if (e.target === overlay) closeSheet(); } }, [
    el("div", { class: "sheet", onclick: (e) => e.stopPropagation() }, [
      el("div", { class: "sheet-handle" }),
      contentNode,
    ]),
  ]);
  document.body.appendChild(overlay);
  sheetOverlay = overlay;
  sheetOverlay._onClose = onClose;
  return overlay;
}

export function closeSheet() {
  if (sheetOverlay) {
    sheetOverlay._onClose?.();
    sheetOverlay.remove();
    sheetOverlay = null;
  }
}

const CONFETTI_COLORS = ["#3E8562", "#FF7A5C", "#2C7A82", "#E8A93B", "#8B5FBF"];

function confettiPieces() {
  const pieces = [];
  for (let i = 0; i < 18; i++) {
    pieces.push(
      el("span", {
        style: `position:absolute;top:-14px;left:${(i * 53) % 100}%;width:8px;height:14px;border-radius:2px;background:${CONFETTI_COLORS[i % CONFETTI_COLORS.length]};animation:confetti-fall 1.9s linear forwards;animation-delay:${(i % 6) * 0.1}s;`,
      })
    );
  }
  return pieces;
}

const badgeQueue = [];
let badgeShowing = false;

export function showBadgePopup(badge) {
  badgeQueue.push(badge);
  if (!badgeShowing) drainBadgeQueue();
}

function drainBadgeQueue() {
  const badge = badgeQueue.shift();
  if (!badge) {
    badgeShowing = false;
    return;
  }
  badgeShowing = true;
  const overlay = el(
    "div",
    {
      class: "overlay",
      style: "align-items:center;z-index:100;",
      onclick: () => {
        overlay.remove();
        drainBadgeQueue();
      },
    },
    [
      el(
        "div",
        {
          class: "sheet",
          style: "border-radius:26px;max-width:340px;text-align:center;position:relative;overflow:hidden;",
          onclick: (e) => e.stopPropagation(),
        },
        [
          ...confettiPieces(),
          el("div", { style: "font-size:3.6rem;margin-bottom:8px;" }, badge.icon),
          el("p", { style: "font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--leaf-dark);margin:0 0 4px;" }, "Badge behaald!"),
          el("h2", { style: "font-family:'Sora',sans-serif;font-weight:800;font-size:1.3rem;margin:0 0 8px;" }, badge.name),
          el("p", { style: "font-size:0.85rem;color:var(--ink-soft);margin:0 0 18px;" }, badge.benefitText),
          el("button", {
            class: "btn-primary",
            style: "margin-top:0;",
            onclick: () => { overlay.remove(); drainBadgeQueue(); },
          }, "Mooi zo!"),
        ]
      ),
    ]
  );
  document.body.appendChild(overlay);
}

const TAB_ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 11.5 12 4l8 7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10v9a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-9" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dashboard: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="12" width="4" height="8" rx="1" stroke="currentColor" stroke-width="2"/><rect x="10" y="7" width="4" height="13" rx="1" stroke="currentColor" stroke-width="2"/><rect x="16" y="3" width="4" height="17" rx="1" stroke="currentColor" stroke-width="2"/></svg>',
  discover: '<svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};

export function renderTabBar(active, onNavigate) {
  const tabs = [
    ["home", "Loggen"],
    ["dashboard", "Dashboard"],
    ["discover", "Ontdekken"],
  ];
  return el(
    "div",
    { class: "tabbar" },
    tabs.map(([key, label]) =>
      el(
        "button",
        { class: `tab${key === active ? " active" : ""}`, onclick: () => onNavigate(key) },
        [el("span", { class: "icon", html: TAB_ICONS[key] }), el("span", {}, label)]
      )
    )
  );
}

export function accountAvatar(name, onClick) {
  const initial = name ? name.trim()[0]?.toUpperCase() : "A";
  return el("button", {
    onclick: onClick,
    style: "width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#3E8562,#2C7A82);display:flex;align-items:center;justify-content:center;font-size:0.9rem;color:#fff;font-weight:800;border:none;cursor:pointer;flex-shrink:0;",
  }, initial);
}
