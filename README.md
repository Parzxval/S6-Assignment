# vibe.exe

You had an idea at 2:47 AM. Now you have a tycoon.

**vibe.exe** is an incremental game about shipping AI slop: approve edits by
hand, hire AI agents to approve them for you, burn money on API bills, and
publish named, levelable slop programs — B2B SaaS GPT wrappers, vibecoded iOS
apps, Roblox and Steam games, an AI influencer channel, a crypto coin, and
finally an "'AGI' browser tab" — until you can afford the endgame capstone:
**16GB DDR5** at 250,000,000,000 CP.

🔗 **Play it here:** https://parzxval.github.io/S6-Assignment/

## How to play

1. **Click "Approve edit"** to earn Completion Points (CP). It feels pointless.
   That's the point.
2. **🤖 Agents tab** — hire AI agents (Tab Autocomplete Goblin → Recursive
   Self-Improver). Each adds CP/s and adds an API bill in $. You start with a
   small funding runway, and **you will go negative** until your first
   publish. Watch the red numbers.
3. **🛠️ Upgrades tab** — one-time and repeatable purchases: click power,
   agent multipliers, autoclickers, and hardware. Most cost CP, but the
   **operations line** is paid from your **bank** — and it feeds back into
   CP: bootcamps and inference budgets boost agent output, nightly batch
   jobs auto-approve while you're away, ads and referral loops grow
   revenue and users. That's the core loop: **CP → publish slop → money →
   more CP.** Some upgrades gate content (a friend's MacBook unlocks iOS
   slop; the Steam Direct fee unlocks Steam slop; the RTX 5090 unlocks
   program level 7+).
4. **🚀 Slop tab** — publish a program and **name it yourself**. Each program
   earns $/s and users. Level programs up (up to 10) to multiply revenue and
   users — later levels require more agents, more users, or specific hardware.
5. **🔑 Incidents** — once you hire agents, your production API key will
   eventually leak (it was only a matter of time). While it's out, API bills
   run **×10** until you fix it. Each fix costs something different:
   **rotate the key** (instant, costs 12% of your bank, and your agents go
   offline for 20 seconds while they redeploy), **purge git history** (free
   in money, but the force-push wipes 15% of your CP and the leak runs 20
   more seconds), **post an apology thread** (free and instant, but a coin
   flip: 50% viral for bonus CP, 50% ratio'd for −25% of your bank), or —
   if you have an intern — **blame the intern** (free and instant, but you
   lose the intern, and 15% of the time they leak the key again on the way
   out). Secrets managers make leaks rarer.
6. **🎓 Unpaid CS Major Intern** — top of the Agents tab, unlocked once you
   have an AI agent to run HR. The AI hires one for cash (each rehire costs
   ×1.6 more) and tells you why; the intern clicks Approve for you
   (+0.5/s) but keeps the API key on a sticky note (leaks ×1.3 as often).
   The AI can also lay them off for a small CP bonus, but 10% of the time it
   "restructures" one of your agents instead. After an intern leaves, HR
   needs 60 seconds before the next hire.
7. Progress autosaves to localStorage every 10 seconds; coming back within 8
   hours grants offline catch-up at half rate.

Tip for recording the demo video: open the game with **`?debug`** for a panel
that grants CP/money, triggers and clears breaches, and wipes the save.

## Running locally

Requires [Deno](https://deno.com).

```sh
deno task setup   # one-time: install the git pre-commit hook (runs CI)
deno task dev     # dev server with HMR
```

Other tasks: `deno task build` (production build to `dist/`), `deno task
preview` (serve the build), `deno task ci` (format + lint + type-check +
build — the pre-commit hook runs this).

## Where things live

| I want to…                      | Edit                                |
| ------------------------------- | ----------------------------------- |
| add/change agents               | `AGENTS` in `src/game/data.ts`      |
| add/change upgrades             | `UPGRADES` in `src/game/data.ts`    |
| add/change publishable programs | `PROGRAMS` in `src/game/data.ts`    |
| change level requirements       | `LEVEL_REQS` in `src/game/data.ts`  |
| change rules/balance math       | `src/game/engine.ts` (pure, no DOM) |
| change UI/behavior              | `src/main.ts`                       |
| change save format              | `src/game/save.ts`                  |

Everything purchasable is plain data; the shared shop rendering and rules
pick it up automatically. **Adding content means adding one object to a
list.**

## The big revision

The first half of the assignment (click → counter → timed growth → upgrades)
was built as three hand-rolled shop sections. Commit
[`5841549`](https://github.com/Parzxval/S6-Assignment/commit/5841549) ("Refactor shop
into one data-driven pipeline") restructured the code along single-
responsibility lines: `data.ts` holds all content as plain data,
`engine.ts` holds the rules as pure functions over a serializable state, and
`main.ts` renders one generic shop from item descriptors. That revision is
what made the second half cheap: the entire money economy, named/levelable
programs, and the incident system were added as data + rules without touching
the UI plumbing again. Browse the history commit-by-commit to see the
sequence.

## Credits

- Tooling and scaffold adapted from the
  [CMPM 121 Fall 2026 S01 starter](https://github.com/ucsc-cmpm-121-f26/s01-starter/tree/8974888efb6537be82e8eb069db139ea885039da),
  which has no explicit repository license. No new license is assigned to
  that material. The D1 scaffold and original SVG were authored with OpenAI
  GPT-6 Astra assistance. Dependencies retain their respective licenses.
- Game design, code and balance were developed with AI assistance — the
  OpenCode coding agent running **Z.ai GLM-5.3-Flash** (via OpenRouter) —
  per the course AI policy. See the commit history for the
  increment-by-increment record (`Assisted-by: Z.ai-GLM-5.3-Flash/openrouter:z-ai/glm-5.3-flash`
  trailers on each agent-authored commit).
