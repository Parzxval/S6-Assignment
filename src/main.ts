// vibe.exe — an AI slop tycoon.
// Approve the AI's edits to earn Completion Points (CP), hire agents, and buy
// gear. Game rules live in game/engine.ts, content in game/data.ts; this file
// is pixels and wiring.

// @deno-types="./asset-url.d.ts"
import logoUrl from "./assets/logo.svg?no-inline";
import { AGENTS, UPGRADES } from "./game/data.ts";
import type { AgentDef, UpgradeDef } from "./game/data.ts";
import * as game from "./game/engine.ts";

const app = document.querySelector<HTMLElement>("#app")!;

const state = game.defaultState();

// --- formatting ---
const UNITS = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];

function fmt(n: number): string {
  if (n < 1000) return (Math.round(n * 10) / 10).toLocaleString("en-US");
  let tier = -1;
  let value = n;
  while (value >= 1000 && tier < UNITS.length - 1) {
    value /= 1000;
    tier++;
  }
  return `${(Math.round(value * 100) / 100).toLocaleString("en-US")}${
    UNITS[tier]
  }`;
}

// --- tiny DOM helper ---
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else node.setAttribute(key, value);
  }
  for (const child of children) node.append(child);
  return node;
}

// --- the fake diff the AI keeps producing ---
const AI_LINES = [
  "const isVibe = true; // trust me",
  "// TODO: ask the AI what this does",
  "if (works) { dontTouch(); }",
  "deployToProd(untested);",
  "catch (error) { /* it's fine */ }",
  "// generated at temperature 0.9",
  "const users = Infinity; // marketing said so",
  "return slop; // it ships",
  "// AI: this follows best practices (probably)",
  "retry(onFire);",
  "const test = production; // close enough",
  "// your code here (the AI got this far)",
];

const diffBox = el("div", { class: "diff", "aria-live": "polite" });
let nextLine = 0;
let pendingLine: HTMLDivElement | null = null;
let pendingSign: HTMLSpanElement | null = null;

function pushPendingLine() {
  const sign = el("span", { class: "diff-sign" }, "+");
  pendingLine = el(
    "div",
    { class: "diff-line pending" },
    sign,
    AI_LINES[nextLine % AI_LINES.length],
  );
  pendingSign = sign;
  nextLine++;
  diffBox.append(pendingLine);
  while (diffBox.childElementCount > 9) diffBox.firstElementChild?.remove();
}

function approveLine() {
  if (pendingLine && pendingSign) {
    pendingLine.classList.remove("pending");
    pendingLine.classList.add("approved");
    pendingSign.textContent = "✓";
    pendingLine = null;
    pendingSign = null;
  }
  pushPendingLine();
}

// --- layout ---
const cpValue = el("b", {}, "0");
const cpsValue = el("b", {}, "+0/s");
const teamValue = el("b", {}, "0");

const topbar = el(
  "header",
  { class: "topbar" },
  el(
    "div",
    { class: "brand" },
    el("img", {
      class: "logo",
      src: logoUrl,
      alt: "vibe.exe logo",
      width: "28",
      height: "28",
    }),
    el(
      "div",
      {},
      el("div", { class: "title" }, "vibe.exe"),
      el("div", { class: "subtitle" }, "ship slop"),
    ),
  ),
  el(
    "div",
    { class: "resources" },
    el(
      "div",
      { class: "res" },
      el("span", { class: "res-label" }, "🧩 Completion Points"),
      cpValue,
    ),
    el(
      "div",
      { class: "res" },
      el("span", { class: "res-label" }, "⚙️ auto-approve"),
      cpsValue,
    ),
    el(
      "div",
      { class: "res" },
      el("span", { class: "res-label" }, "🤖 agents"),
      teamValue,
    ),
  ),
);

const floaters = el("div", { class: "floaters" });

const approveSub = el("span", { class: "approve-sub" }, "+1 CP");

const approveBtn = el(
  "button",
  { class: "approve", type: "button" },
  el("span", { class: "approve-main" }, "✅ Approve edit"),
  approveSub,
);

const statsClicks = el("b", {}, "0");
const statsAuto = el("b", {}, "0");

const left = el(
  "section",
  { class: "panel" },
  el(
    "div",
    { class: "panel-head" },
    el("span", {}, "DIFF REVIEW"),
    el("span", { class: "muted" }, "review.py"),
  ),
  approveBtn,
  diffBox,
  el(
    "div",
    { class: "stats" },
    el("div", { class: "stat" }, el("span", {}, "clicks"), statsClicks),
    el("div", { class: "stat" }, el("span", {}, "auto-approvals"), statsAuto),
  ),
  floaters,
);

// --- shop: one shared row pipeline for every kind of content ---
interface ShopItem {
  emoji: string;
  title: string;
  flavor: string;
  action: string; // button label when available
  effect(): string;
  owned(): string;
  price(): string; // "" hides the price
  locked(): boolean;
  lockedLabel(): string;
  affordable(): boolean;
  buy(): void;
}

interface RowRefs {
  item: ShopItem;
  owned: HTMLElement;
  price: HTMLElement;
  label: HTMLElement;
  button: HTMLButtonElement;
}

const rows: RowRefs[] = [];

function buildRow(item: ShopItem): HTMLDivElement {
  const owned = el("b", { class: "owned" }, "");
  const price = el("span", { class: "cost" }, "");
  const label = el("span", { class: "buy-label" }, item.action);
  const button = el("button", { class: "buy", type: "button" }, label, price);
  button.addEventListener("click", () => {
    if (item.locked() || !item.affordable()) return; // invalid purchases prevented
    item.buy();
    refreshRows();
    updateHeader();
  });
  rows.push({ item, owned, price, label, button });
  return el(
    "div",
    { class: "shop-row" },
    el("span", { class: "shop-emoji" }, item.emoji),
    el(
      "div",
      { class: "shop-info" },
      el("div", { class: "shop-name" }, item.title, owned),
      el("div", { class: "shop-flavor muted" }, item.flavor),
      el("div", { class: "shop-rate" }, item.effect()),
    ),
    button,
  );
}

function refreshRows() {
  for (const row of rows) {
    row.owned.textContent = row.item.owned();
    row.price.textContent = row.item.price();
    row.label.textContent = row.item.locked()
      ? row.item.lockedLabel()
      : row.item.action;
  }
}

function updateAffordability() {
  for (const row of rows) {
    row.button.disabled = row.item.locked() || !row.item.affordable();
  }
}

function agentItem(def: AgentDef): ShopItem {
  return {
    emoji: def.emoji,
    title: def.name,
    flavor: def.flavor,
    action: "hire",
    effect: () => `${fmt(def.cps)} CP/s each`,
    owned: () => `×${state.agents[def.id] ?? 0}`,
    price: () => `${fmt(game.agentCost(state, def))} CP`,
    locked: () => false,
    lockedLabel: () => "",
    affordable: () => state.cp >= game.agentCost(state, def),
    buy: () => {
      game.buyAgent(state, def);
    },
  };
}

function upgradeEffectLabel(def: UpgradeDef): string {
  switch (def.kind) {
    case "clickAdd":
      return `+${fmt(def.amount)} CP per click`;
    case "clickMult":
      return `×${def.amount} click power`;
    case "agentMult":
      return `+${Math.round(def.amount * 100)}% agent output`;
    case "autoRate":
      return `+${def.amount} approvals/s`;
  }
}

function upgradeItem(def: UpgradeDef): ShopItem {
  return {
    emoji: def.emoji,
    title: def.name,
    flavor: def.flavor,
    action: "buy",
    effect: () => upgradeEffectLabel(def),
    owned: () => {
      const count = state.upgrades[def.id] ?? 0;
      return count > 0 ? `×${count}` : "";
    },
    price: () => {
      if (game.upgradeMaxed(state, def)) return "";
      return `${fmt(game.upgradeCost(state, def))} CP`;
    },
    locked: () =>
      game.upgradeMaxed(state, def) || game.upgradeLocked(state, def),
    lockedLabel: () => (game.upgradeMaxed(state, def) ? "max" : "locked"),
    affordable: () => state.cp >= game.upgradeCost(state, def),
    buy: () => {
      game.buyUpgrade(state, def);
    },
  };
}

const right = el(
  "aside",
  { class: "panel" },
  el(
    "div",
    { class: "panel-head" },
    el("span", {}, "SHOP"),
    el("span", { class: "muted" }, "vibecoding gear"),
  ),
  el("div", { class: "section-title" }, "🛠️ Tools & hardware"),
  ...UPGRADES.map(upgradeItem).map(buildRow),
  el("div", { class: "section-title" }, "🤖 AI agents"),
  ...AGENTS.map(agentItem).map(buildRow),
);

const layout = el("main", { class: "layout" }, left, right);
const footer = el(
  "footer",
  { class: "footer" },
  "vibe.exe · progress autosaves locally · an AI slop tycoon",
);

app.append(topbar, layout, footer);

// --- actions ---
function updateHeader() {
  const stats = game.computeStats(state);
  cpValue.textContent = Math.floor(state.cp).toLocaleString("en-US");
  cpsValue.textContent = `+${fmt(stats.cpPerSec)}/s`;
  teamValue.textContent = stats.agentCount.toLocaleString("en-US");
  statsClicks.textContent = state.clicks.toLocaleString("en-US");
  statsAuto.textContent = state.autoApprovals.toLocaleString("en-US");
  approveSub.textContent = `+${fmt(stats.cpPerClick)} CP`;
}

approveBtn.addEventListener("click", (event) => {
  const gain = game.approve(state);
  approveLine();

  const floater = el("span", { class: "floater" }, `+${fmt(gain)} CP`);
  const panelRect = left.getBoundingClientRect();
  floater.style.left = `${
    event.clientX - panelRect.left + (Math.random() * 48 - 24)
  }px`;
  floater.style.top = `${event.clientY - panelRect.top - 12}px`;
  floaters.append(floater);
  floater.addEventListener("animationend", () => floater.remove());

  updateHeader();
});

// --- main loop: growth depends on elapsed seconds, not frame count ---
let lastFrame = performance.now();
let visualAcc = 0;

function frame(now: number) {
  const dt = Math.min(1, (now - lastFrame) / 1000);
  lastFrame = now;

  game.tick(state, dt);

  // the shop's diff lines tick along as long as anything is approving
  visualAcc += dt;
  const stats = game.computeStats(state);
  if (visualAcc >= 0.7 && (stats.cpPerSec > 0 || stats.autoRate > 0)) {
    visualAcc = 0;
    approveLine();
  }

  updateHeader();
  updateAffordability();
  requestAnimationFrame(frame);
}

// --- boot ---
pushPendingLine();
refreshRows();
updateHeader();
requestAnimationFrame(frame);
