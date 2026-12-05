// vibe.exe — an AI slop tycoon.
// Approve the AI's edits to earn Completion Points (CP).

// @deno-types="./asset-url.d.ts"
import logoUrl from "./assets/logo.svg?no-inline";

const app = document.querySelector<HTMLElement>("#app")!;

// --- state: one resource so far, Completion Points (CP) ---
let cp = 0;
let clicks = 0;
const CP_PER_CLICK = 1;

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
  ),
);

const floaters = el("div", { class: "floaters" });

const approveBtn = el(
  "button",
  { class: "approve", type: "button" },
  el("span", { class: "approve-main" }, "✅ Approve edit"),
  el("span", { class: "approve-sub" }, `+${CP_PER_CLICK} CP`),
);

const statsClicks = el("b", {}, "0");

const left = el(
  "section",
  { class: "panel left" },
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
  ),
  floaters,
);

const right = el(
  "aside",
  { class: "panel" },
  el("div", { class: "panel-head" }, el("span", {}, "SHOP")),
  el(
    "p",
    { class: "muted" },
    "No tools for sale yet. The AI is currently unionizing.",
  ),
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
  cpValue.textContent = Math.floor(cp).toLocaleString("en-US");
  statsClicks.textContent = clicks.toLocaleString("en-US");
}

approveBtn.addEventListener("click", (event) => {
  cp += CP_PER_CLICK;
  clicks++;
  approveLine();

  const floater = el("span", { class: "floater" }, `+${CP_PER_CLICK} CP`);
  const panelRect = left.getBoundingClientRect();
  floater.style.left = `${
    event.clientX - panelRect.left + (Math.random() * 48 - 24)
  }px`;
  floater.style.top = `${event.clientY - panelRect.top - 12}px`;
  floaters.append(floater);
  floater.addEventListener("animationend", () => floater.remove());

  updateHeader();
});

// --- boot ---
pushPendingLine();
updateHeader();
