// vibe.exe — an AI slop tycoon.
// Approve the AI's edits to earn Completion Points (CP), hire agents, buy
// gear, and publish named, levelable slop programs for money. Game rules live
// in game/engine.ts, content in game/data.ts; this file is pixels and wiring.

// @deno-types="./asset-url.d.ts"
import logoUrl from "./assets/logo.svg?no-inline";
import { AGENTS, INTERN_IDLE_LINES, PROGRAMS, UPGRADES } from "./game/data.ts";
import type { AgentDef, ProgramDef, UpgradeDef } from "./game/data.ts";
import * as game from "./game/engine.ts";
import * as save from "./game/save.ts";

const app = document.querySelector<HTMLElement>("#app")!;

const state = game.defaultState();
const loaded = save.load();
if (loaded) Object.assign(state, loaded.state);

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

function fmtMoney(n: number): string {
  return n < 0 ? `-$${fmt(Math.abs(n))}` : `$${fmt(n)}`;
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

// --- toasts ---
const toasts = el("div", { class: "toasts" });

function toast(text: string) {
  const item = el("div", { class: "toast" }, text);
  toasts.append(item);
  while (toasts.childElementCount > 4) toasts.firstElementChild?.remove();
  setTimeout(() => {
    item.classList.add("gone");
    setTimeout(() => item.remove(), 350);
  }, 5200);
}

// --- layout: header ---
const cpValue = el("b", {}, "0");
const cpsValue = el("b", {}, "+0/s");
const teamValue = el("b", {}, "0");
const usersValue = el("b", {}, "0");
const moneyValue = el("b", {}, "$250");
const netValue = el("b", {}, "+$0/s");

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
      {
        class: "res",
        title:
          "Completion Points earned per second from agents, autoclickers and clout",
      },
      el("span", { class: "res-label" }, "⚡ CP/s"),
      cpsValue,
    ),
    el(
      "div",
      { class: "res" },
      el("span", { class: "res-label" }, "🤖 agents"),
      teamValue,
    ),
    el(
      "div",
      { class: "res" },
      el("span", { class: "res-label" }, "👥 users"),
      usersValue,
    ),
    el(
      "div",
      { class: "res" },
      el("span", { class: "res-label" }, "💵 bank"),
      moneyValue,
    ),
    el(
      "div",
      { class: "res" },
      el("span", { class: "res-label" }, "📈 net"),
      netValue,
    ),
  ),
);

// --- layout: left panel ---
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
const statsSlop = el("b", {}, "0");
const statsTotal = el("b", {}, "0");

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
    el("div", { class: "stat" }, el("span", {}, "slop shipped"), statsSlop),
    el("div", { class: "stat" }, el("span", {}, "CP all-time"), statsTotal),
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
    effect: () => `${fmt(def.cps)} CP/s · $${fmt(def.upkeep)}/s each`,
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
    case "allMult":
      return `×${def.amount} ALL Completion Points`;
    case "autoRate":
      return `+${def.amount} approvals/s`;
    case "revenueMult":
      return `+${Math.round(def.amount * 100)}% program revenue`;
    case "userMult":
      return `+${Math.round(def.amount * 100)}% users`;
    case "breachResist":
      return `API key leaks ${
        def.amount < 1
          ? `${def.amount * 100}% as often`
          : `×${def.amount} more often`
      }`;
  }
}

function upgradePriceLabel(def: UpgradeDef): string {
  return def.currency === "money"
    ? fmtMoney(game.upgradeCost(state, def))
    : `${fmt(game.upgradeCost(state, def))} CP`;
}

function upgradeAffordable(def: UpgradeDef): boolean {
  return def.currency === "money"
    ? state.money >= game.upgradeCost(state, def)
    : state.cp >= game.upgradeCost(state, def);
}

function upgradeItem(def: UpgradeDef): ShopItem {
  return {
    emoji: def.emoji,
    title: def.name,
    flavor: def.flavor,
    action: "buy",
    effect: () => upgradeEffectLabel(def) + (def.note ? ` · ${def.note}` : ""),
    owned: () => {
      const count = state.upgrades[def.id] ?? 0;
      return count > 0 ? `×${count}` : "";
    },
    price: () => {
      if (game.upgradeMaxed(state, def)) return "";
      return upgradePriceLabel(def);
    },
    locked: () =>
      game.upgradeMaxed(state, def) || game.upgradeLocked(state, def),
    lockedLabel: () => (game.upgradeMaxed(state, def) ? "max" : "locked"),
    affordable: () => upgradeAffordable(def),
    buy: () => {
      game.buyUpgrade(state, def);
    },
  };
}

// --- AI-powered HR: the unpaid CS major intern ---
const hrOwned = el("b", { class: "owned" }, "");
const hrStatus = el("div", { class: "shop-flavor muted" }, "");
const hrIdle = el("div", { class: "shop-flavor muted hr-idle" }, "");
const hrPrice = el("span", { class: "cost" }, "");
const hrHireBtn = el(
  "button",
  { class: "buy", type: "button" },
  el("span", { class: "buy-label" }, "🤖 AI-hire"),
  hrPrice,
);
const hrLayoffBtn = el(
  "button",
  { class: "buy hidden", type: "button" },
  el("span", { class: "buy-label" }, "🤖 AI-offboard"),
);
const hrReq = el("div", { class: "req" }, "");

const hrRow = el(
  "div",
  { class: "shop-row hr-row" },
  el("span", { class: "shop-emoji" }, "🎓"),
  el(
    "div",
    { class: "shop-info" },
    el("div", { class: "shop-name" }, "Unpaid CS Major Intern", hrOwned),
    hrStatus,
    el(
      "div",
      { class: "shop-rate" },
      `+${game.INTERN_AUTO_RATE} approvals/s · API key leaks ×${game.INTERN_BREACH_MULT} as often`,
    ),
    hrIdle,
  ),
  el("div", { class: "slop-side" }, hrHireBtn, hrLayoffBtn, hrReq),
);

function updateHr() {
  if (state.intern) {
    hrOwned.textContent = "×1";
    hrStatus.textContent = `Hired by AI because: ${state.intern.reason}`;
    const lines = INTERN_IDLE_LINES;
    hrIdle.textContent = `Currently: ${
      lines[Math.floor(performance.now() / 8000) % lines.length]
    }`;
    hrHireBtn.classList.add("hidden");
    hrLayoffBtn.classList.remove("hidden");
    hrReq.textContent = "";
    return;
  }
  const blocker = game.internHireBlocker(state);
  const cost = game.internHireCost(state);
  hrOwned.textContent = "";
  hrStatus.textContent =
    "Nobody yet. The AI recruiter is scanning résumés for the word 'passionate'.";
  hrIdle.textContent = "";
  hrHireBtn.classList.remove("hidden");
  hrLayoffBtn.classList.add("hidden");
  hrPrice.textContent = fmtMoney(cost);
  hrHireBtn.disabled = blocker !== null || state.money < cost;
  hrReq.textContent = blocker ?? "";
}

hrHireBtn.addEventListener("click", () => {
  if (!game.hireIntern(state).ok || !state.intern) return;
  toast(`🎓 The AI hired an unpaid CS major. ${state.intern.reason}`);
  updateHr();
  updateHeader();
});

hrLayoffBtn.addEventListener("click", () => {
  const result = game.layOffIntern(state);
  if (!result) return;
  if (result.misfire) {
    toast(
      `🤖 Restructuring complete. ${result.agentName} was deemed redundant. The intern stays (they asked nicely).`,
    );
  } else {
    toast(
      `📧 ${result.line} (+${fmt(result.bonusCp)} CP of "efficiency gains")`,
    );
  }
  refreshRows();
  updateHr();
  updateHeader();
});

const agentsPane = el(
  "div",
  { class: "pane" },
  hrRow,
  ...AGENTS.map(agentItem).map(buildRow),
);
const upgradesPane = el(
  "div",
  { class: "pane hidden" },
  ...UPGRADES.map(upgradeItem).map(buildRow),
);

// --- slop pane: published programs ---
interface SlopRowRefs {
  inst: game.ProgramInstance;
  button: HTMLButtonElement;
  price: HTMLElement;
  req: HTMLElement;
  rate: HTMLElement;
}

const slopRows: SlopRowRefs[] = [];
const slopList = el("div", {});

const publishBtn = el(
  "button",
  { class: "publish", type: "button" },
  "🚀 Publish new slop",
);

function renderSlopPane() {
  slopList.replaceChildren();
  slopRows.length = 0;

  if (state.programs.length === 0) {
    slopList.append(
      el(
        "p",
        { class: "muted" },
        "Nothing shipped yet. Publish your first program and the money (finally) starts flowing in.",
      ),
    );
  }

  for (const [index, inst] of state.programs.entries()) {
    const def = game.programDef(inst.defId);
    if (!def) continue;
    const price = el("span", { class: "cost" }, "");
    const req = el("div", { class: "req" }, "");
    const rate = el("div", { class: "shop-rate slop-rate" }, "");
    const button = el(
      "button",
      { class: "buy", type: "button" },
      el("span", { class: "buy-label" }, `Lv ${inst.level + 1} →`),
      price,
    );
    button.addEventListener("click", () => {
      if (!game.levelUpProgram(state, index).ok) return;
      renderSlopPane();
      updateHeader();
    });
    slopRows.push({ inst, button, price, req, rate });
    slopList.append(
      el(
        "div",
        { class: "shop-row slop-row" },
        el("span", { class: "shop-emoji" }, def.emoji),
        el(
          "div",
          { class: "shop-info" },
          el(
            "div",
            { class: "shop-name" },
            `«${inst.name}»`,
            el("span", { class: "lvl" }, `Lv ${inst.level}`),
          ),
          el("div", { class: "shop-flavor muted" }, def.name),
          rate,
        ),
        el(
          "div",
          { class: "slop-side" },
          button,
          req,
        ),
      ),
    );
  }
}

const slopPane = el(
  "div",
  { class: "pane hidden" },
  publishBtn,
  slopList,
);

// per-frame numbers for the slop pane
function updateSlopPane() {
  const stats = game.computeStats(state);
  for (const row of slopRows) {
    const def = game.programDef(row.inst.defId);
    if (!def) continue;
    const revenue = game.programRevenue(row.inst, def) * stats.revenueMult;
    const users = game.programUsers(row.inst, def) * stats.userMult;
    row.rate.textContent = `+$${fmt(revenue)}/s · ${fmt(users)} users`;
    const cost = game.levelUpCost(row.inst);
    const missing = game.missingLevelReq(state, row.inst);
    row.price.textContent = `${fmt(cost.cp)} CP${
      cost.money > 0 ? ` + ${fmtMoney(cost.money)}` : ""
    }`;
    row.req.textContent = missing ? `needs: ${missing}` : "";
    row.button.disabled = missing !== null ||
      state.cp < cost.cp || state.money < cost.money;
  }
}

// --- tabs ---
const tabAgents = el(
  "button",
  { class: "tab active", type: "button" },
  "🤖 Agents",
);
const tabUpgrades = el(
  "button",
  { class: "tab", type: "button" },
  "🛠️ Upgrades",
);
const tabSlop = el("button", { class: "tab", type: "button" }, "🚀 Slop");
const tabs = [tabAgents, tabUpgrades, tabSlop];
const panes = [agentsPane, upgradesPane, slopPane];

function selectTab(active: HTMLButtonElement) {
  for (const [i, tab] of tabs.entries()) {
    tab.classList.toggle("active", tab === active);
    panes[i].classList.toggle("hidden", tab !== active);
  }
}

tabAgents.addEventListener("click", () => selectTab(tabAgents));
tabUpgrades.addEventListener("click", () => selectTab(tabUpgrades));
tabSlop.addEventListener("click", () => selectTab(tabSlop));

const right = el(
  "aside",
  { class: "panel" },
  el(
    "div",
    { class: "panel-head" },
    el("span", {}, "SHOP"),
    el("span", { class: "muted" }, "vibecoding gear"),
  ),
  el("div", { class: "tabs" }, ...tabs),
  ...panes,
);

const layout = el("main", { class: "layout" }, left, right);
const footer = el(
  "footer",
  { class: "footer" },
  "vibe.exe · progress autosaves locally · an AI slop tycoon",
);

// --- incident banner (shown while the API key is exposed) ---
const breachText = el("span", { class: "breach-text" }, "");
const breachBanner = el(
  "div",
  { class: "breach-banner hidden" },
  breachText,
  el("button", { class: "breach-fix", type: "button" }, "🛠 Fix now"),
);

// --- publish modal ---
const modalRoot = el("div", { class: "modal-root hidden" });

function closeModal() {
  modalRoot.classList.add("hidden");
}

function openModal(content: HTMLElement) {
  modalRoot.replaceChildren(content);
  modalRoot.classList.remove("hidden");
}

modalRoot.addEventListener("click", (event) => {
  if (event.target === modalRoot) closeModal();
});

function openPublishModal() {
  let selected: ProgramDef | null = null;
  const nameInput = el("input", {
    class: "oc-input name-input",
    type: "text",
    placeholder: "Untitled Slop",
    maxlength: "40",
  });
  const shipBtn = el(
    "button",
    { class: "publish ship", type: "button" },
    "Pick a program type first",
  );
  shipBtn.disabled = true;

  const cards: HTMLButtonElement[] = [];

  function refreshFooter() {
    if (!selected) {
      shipBtn.textContent = "Pick a program type first";
      shipBtn.disabled = true;
      return;
    }
    shipBtn.textContent = `Ship it — ${
      fmt(game.publishCost(state, selected))
    } CP`;
    shipBtn.disabled = state.cp < game.publishCost(state, selected);
  }

  function select(def: ProgramDef) {
    selected = def;
    for (const [i, card] of cards.entries()) {
      card.classList.toggle("selected", PROGRAMS[i] === def);
    }
    refreshFooter();
  }

  const mstats = game.computeStats(state);
  for (const def of PROGRAMS) {
    const locked = game.publishLocked(state, def);
    const card = el(
      "button",
      { class: "prog-card", type: "button" },
      el("div", { class: "prog-emoji" }, def.emoji),
      el("div", { class: "prog-name" }, def.name),
      el("div", { class: "prog-flavor muted" }, def.flavor),
      el(
        "div",
        { class: "prog-stats" },
        locked
          ? `needs: ${
            UPGRADES.find((u) => u.id === def.requires)?.name ?? "an upgrade"
          }`
          : `+${fmtMoney(def.revenue * mstats.revenueMult)}/s · +${
            fmt(def.users * mstats.userMult)
          } users · ${fmt(game.publishCost(state, def))} CP`,
      ),
    );
    if (locked) card.disabled = true;
    card.addEventListener("click", () => {
      if (!locked) select(def);
    });
    cards.push(card);
  }

  const card = el(
    "div",
    { class: "modal-card" },
    el(
      "div",
      { class: "panel-head" },
      el("span", {}, "PUBLISH NEW SLOP"),
      el("button", { class: "close", type: "button" }, "✕"),
    ),
    el("div", { class: "prog-grid" }, ...cards),
    el("div", { class: "name-row" }, nameInput, shipBtn),
  );
  card.querySelector(".close")?.addEventListener("click", closeModal);
  shipBtn.addEventListener("click", () => {
    if (!selected) return;
    const name = nameInput.value;
    if (!game.publishProgram(state, selected, name).ok) return;
    toast(
      `Shipped «${
        name.trim() === "" ? "Untitled Slop" : name.trim()
      }» — users incoming`,
    );
    closeModal();
    renderSlopPane();
    updateHeader();
  });
  openModal(card);
}

publishBtn.addEventListener("click", openPublishModal);

// --- breach incident modal ---
function openBreachModal() {
  if (!state.breach) return;
  const rotateCost = game.breachRotateCost(state);

  const rotateBtn = el(
    "button",
    { class: "fix-option", type: "button" },
    el("div", { class: "fix-title" }, "🔁 Rotate the key"),
    el(
      "div",
      { class: "fix-sub muted" },
      `${fmtMoney(rotateCost)} (${
        Math.round(game.BREACH_ROTATE_BANK_SHARE * 100)
      }% of bank) · instant · agents offline ${game.BREACH_ROTATE_DOWNTIME}s while they redeploy`,
    ),
  );
  rotateBtn.disabled = state.money < rotateCost;
  rotateBtn.addEventListener("click", () => {
    if (!game.fixBreachRotate(state).ok) return;
    closeModal();
  });

  const purgeBtn = el(
    "button",
    { class: "fix-option", type: "button" },
    el("div", { class: "fix-title" }, "🧹 Purge git history & force-push"),
    el(
      "div",
      { class: "fix-sub muted" },
      `free · −${
        fmt(game.breachPurgeCpLoss(state))
      } CP (the force-push wiped a coworker's branch) · ${game.BREACH_PURGE_SECONDS}s of ×${game.BREACH_USAGE_MULT} API bills while it runs`,
    ),
  );
  purgeBtn.addEventListener("click", () => {
    if (!game.fixBreachPurge(state).ok) return;
    closeModal();
  });

  const apologyBtn = el(
    "button",
    { class: "fix-option", type: "button" },
    el("div", { class: "fix-title" }, "🧵 Post an apology thread"),
    el(
      "div",
      { class: "fix-sub muted" },
      `free · instant · 50% viral (+CP), 50% ratio'd (−${
        Math.round(game.BREACH_REFUND_SHARE * 100)
      }% of your bank)`,
    ),
  );
  apologyBtn.addEventListener("click", () => {
    const result = game.fixBreachApology(state);
    if (result?.viral) {
      toast("📣 Your apology went viral. The drama paid in CP.");
    } else if (result?.backfired) {
      toast("💀 The thread got ratio'd. Refund wave incoming.");
    }
    closeModal();
  });

  // only an option when there's someone to throw under the bus
  const blameBtn = el(
    "button",
    { class: "fix-option", type: "button" },
    el("div", { class: "fix-title" }, "🙋 Blame the intern"),
    el(
      "div",
      { class: "fix-sub muted" },
      `free · instant · you lose the intern · ${
        Math.round(game.BREACH_BLAME_RELAPSE * 100)
      }% chance they leak it again on the way out`,
    ),
  );
  blameBtn.addEventListener("click", () => {
    const result = game.fixBreachBlameIntern(state);
    if (!result) return;
    toast(`🙋 ${result.line}`);
    if (result.relapsed) {
      toast(
        "🔁 On the way out, the intern pushed the key to their 'portfolio' repo. 47 stars.",
      );
    }
    closeModal();
  });

  const card = el(
    "div",
    { class: "modal-card breach-card" },
    el(
      "div",
      { class: "panel-head" },
      el("span", { class: "breach-title" }, "🚨 API KEY EXPOSED"),
      el("button", { class: "close", type: "button" }, "✕"),
    ),
    el(
      "p",
      { class: "breach-body" },
      "Your API key was pushed to a public repo. Bots found it within minutes and are running their own 'side projects' on your card. Fix it before the bill eats you.",
    ),
    rotateBtn,
    purgeBtn,
    apologyBtn,
    ...(state.intern ? [blameBtn] : []),
  );
  card.querySelector(".close")?.addEventListener("click", closeModal);
  openModal(card);
}

breachBanner.querySelector(".breach-fix")?.addEventListener("click", () => {
  if (state.breach) openBreachModal();
});

app.append(topbar, breachBanner, layout, footer, toasts, modalRoot);

// --- actions ---
function updateHeader() {
  const stats = game.computeStats(state);
  cpValue.textContent = Math.floor(state.cp).toLocaleString("en-US");
  cpsValue.textContent = state.agentDowntime > 0
    ? `offline ${Math.ceil(state.agentDowntime)}s`
    : `+${fmt(stats.cpPerSec)}/s`;
  cpsValue.classList.toggle("bad", state.agentDowntime > 0);
  teamValue.textContent = stats.agentCount.toLocaleString("en-US");
  usersValue.textContent = fmt(stats.users);
  moneyValue.textContent = fmtMoney(state.money);
  moneyValue.classList.toggle("bad", state.money < 0);
  netValue.textContent = `${stats.netPerSec >= 0 ? "+" : "-"}$${
    fmt(Math.abs(stats.netPerSec))
  }/s`;
  netValue.classList.toggle("bad", stats.netPerSec < 0);
  statsClicks.textContent = state.clicks.toLocaleString("en-US");
  statsAuto.textContent = state.autoApprovals.toLocaleString("en-US");
  statsSlop.textContent = state.programs.length.toLocaleString("en-US");
  statsTotal.textContent = fmt(state.totalCp);
  approveSub.textContent = `+${fmt(stats.cpPerClick)} CP`;
}

function maybeMilestone(id: string, text: string) {
  if (game.grantMilestone(state, id)) toast(text);
}

function checkMilestones(stats: game.Stats) {
  if (stats.agentCount > 0) {
    maybeMilestone(
      "first-agent",
      "🤖 An agent is approving edits for you. You are a manager now.",
    );
  }
  if (state.programs.length > 0) {
    maybeMilestone(
      "first-slop",
      "🚀 First slop shipped. Real users, fake software.",
    );
  }
  if (state.money < 0) {
    maybeMilestone(
      "in-debt",
      "💰 Negative balance — congratulations, you are a startup now.",
    );
  }
  if (state.totalCp >= 1000000) {
    maybeMilestone(
      "million",
      "🎉 1,000,000 CP earned all-time. Your AI is proud. Probably.",
    );
  }
  if ((state.upgrades["ddr5"] ?? 0) > 0) {
    maybeMilestone(
      "ram",
      "🧬 16GB DDR5 installed. Comically large. Achievable.",
    );
  }
}

let hadBreach = false;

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

  checkMilestones(stats);

  // breach lifecycle: popup on start, persistent banner while leaking
  if (state.breach && !hadBreach) {
    hadBreach = true;
    toast("🚨 Your API key was exposed! Money is leaking.");
    openBreachModal();
  } else if (!state.breach && hadBreach) {
    hadBreach = false;
    toast("🧯 Crisis survived. The key is safe. The trust is not.");
  }

  if (state.breach) {
    breachBanner.classList.remove("hidden");
    breachText.textContent = state.breach.purgeRemaining !== null
      ? `🧹 Purging git history… ${
        Math.ceil(state.breach.purgeRemaining)
      }s — losing ${fmtMoney(stats.leakPerSec)}/s`
      : `🚨 API key exposed — losing ${fmtMoney(stats.leakPerSec)}/s`;
  } else {
    breachBanner.classList.add("hidden");
  }

  updateHeader();
  updateAffordability();
  updateSlopPane();
  updateHr();
  requestAnimationFrame(frame);
}

// --- boot: offline catch-up, autosave, debug panel ---
if (loaded) {
  const elapsed = Math.min(8 * 3600, (Date.now() - loaded.at) / 1000);
  if (elapsed > 90) {
    const stats = game.computeStats(state);
    const cpBefore = state.cp;
    state.cp += stats.cpPerSec * elapsed * 0.5;
    state.totalCp += stats.cpPerSec * elapsed * 0.5;
    state.money += stats.netPerSec * elapsed * 0.5;
    state.autoApprovals += Math.floor(stats.autoRate * elapsed * 0.5);
    toast(
      `🌙 While you were away (~${
        Math.round(elapsed / 60)
      } min), the agents banked +${fmt(state.cp - cpBefore)} CP.`,
    );
  }
}

setInterval(() => save.save(state), 10000);
globalThis.addEventListener("pagehide", () => save.save(state));

if (new URLSearchParams(location.search).has("debug")) {
  const panel = el(
    "div",
    { class: "debug" },
    el("div", { class: "panel-head" }, el("span", {}, "DEBUG (?debug)")),
  );
  const dButton = (label: string, fn: () => void) => {
    const button = el("button", { class: "buy", type: "button" }, label);
    button.addEventListener("click", fn);
    panel.append(button);
  };
  dButton("+100 CP", () => {
    state.cp += 100;
  });
  dButton("+10K CP", () => {
    state.cp += 10000;
  });
  dButton("+1M CP", () => {
    state.cp += 1000000;
  });
  dButton("+$500", () => {
    state.money += 500;
  });
  dButton("+$10K", () => {
    state.money += 10000;
  });
  dButton("trigger breach", () => game.debugTriggerBreach(state));
  dButton("end breach", () => game.debugEndBreach(state));
  dButton("grant intern", () => game.debugGrantIntern(state));
  const wipeBtn = el("button", { class: "buy", type: "button" }, "wipe save");
  wipeBtn.addEventListener("click", () => {
    if (wipeBtn.dataset.armed === "1") {
      save.wipe();
      location.reload();
      return;
    }
    wipeBtn.dataset.armed = "1";
    wipeBtn.textContent = "sure? click again";
    setTimeout(() => {
      wipeBtn.dataset.armed = "";
      wipeBtn.textContent = "wipe save";
    }, 2500);
  });
  panel.append(wipeBtn);
  app.append(panel);
}

pushPendingLine();
refreshRows();
renderSlopPane();
updateHeader();
requestAnimationFrame(frame);
