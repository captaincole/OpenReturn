# Dafny 4.11 Statute-Up Return Checkers (`formal/dafny/`)

Independent, clause-atomic **Dafny 4.11** return checkers translated blindly from verbatim federal (**26 U.S.C.** + IRS forms/instructions) and California (**Cal. R&TC** + FTB forms/instructions) tax law.

Every module:
- Uses **exact unbounded integer arithmetic** (`Dollars = int`, `BasisPoints = int`, `RoundRatio`), with **zero escape hatches** (`0` `assume`, `0` `{:verify false}`, `0` `expect`, `0` floating-point `real`).
- Proves statutory soundness, completeness, uniqueness, monotonicity, and conflict-zone boundaries in **Z3**.
- Compiles via `dafny translate js --include-runtime` into standalone JavaScript bundles (`generated/IrsChecker.js`, `generated/CaChecker.js`) that check live OpenReturn TypeScript engine outputs in microseconds per return.

## Directory Layout

```
formal/dafny/
├── README.md                 # This guide
├── CONFLICTS.md              # In-code conflict taxonomy + Pass-3 web adjudication protocol
├── shared/
│   └── TaxCore.dfy           # Exact integer math, FilingStatus, RuleChoice/RuleOverride, ClauseViolation
├── scripts/
│   ├── verify.mjs            # Escape-hatch audit + parallel SHA-256 cached Z3 + JS compile
│   ├── listConflicts.mjs     # Prints active in-code conflicts from compiled JS (--irs, --ca, --substantive, --json)
│   ├── buildPackets.mjs      # Corpus/law blind-packet generator (core Federal waves)
│   └── buildTier1Packets.mjs # Corpus/law blind-packet generator (Tier-1+ IRS & California)
├── irs/                      # Federal (IRC / IRS) modules, IrsChecker.dfy, sweeps, adjudications, report
└── ca/                       # California (R&TC / FTB) modules, CaChecker.dfy, sweep, adjudications, report
```

## 3-Pass Verification Workflow

1. **Pass 1 — Blind Authoring + Z3 Verification:** Author each `.dfy` module strictly from its extracted statute/instruction packet (`buildPackets.mjs` / `buildTier1Packets.mjs`) with zero visibility into `engine/src/`. Verify with Z3 (`verify.mjs`).
2. **Pass 2 — Live Engine Sweep & Injected-Bug Tests:** Compile to standalone JS and sweep every applicable TY 2025 OpenReturn scenario (`sweepIrs.ts`, `sweepCa.ts`) plus negative tests with injected statutory bugs.
3. **Pass 3 — Web-Verified Conflict Adjudication:** Extract every substantive in-code conflict (`listConflicts.mjs --substantive`), verify against primary external authority (26 U.S.C., 26 C.F.R., Cal. R&TC, 18 CCR, IRS Rev. Ruls / Pubs / Form Instructions, FTB Instructions, Tax Court / SBE / OTA precedent), flip any erroneous Pass-1 defaults, and record citations in `irs/CONFLICT_ADJUDICATIONS.md` and `ca/CONFLICT_ADJUDICATIONS.md`.

## Commands

Run from `formal/` (or repo root via `npm --prefix formal run ...`):

```bash
# Escape-hatch audit + parallel Z3 verify + compile standalone JS bundles
npm --prefix formal run dafny:verify
node formal/dafny/scripts/verify.mjs --no-cache       # cold Z3 verification
node formal/dafny/scripts/verify.mjs --scope=irs      # Federal only
node formal/dafny/scripts/verify.mjs --scope=ca       # California only

# Inspect active in-code rule conflicts directly from compiled JS
npm --prefix formal run dafny:conflicts
node formal/dafny/scripts/listConflicts.mjs --irs --substantive
node formal/dafny/scripts/listConflicts.mjs --ca --substantive

# Run live OpenReturn engine sweeps + injected-bug negative tests
npm --prefix formal run dafny:sweep:irs
npm --prefix formal run dafny:sweep:ca
```

Requires Dafny 4.11 (`brew install dafny` on macOS, or set `DAFNY_BIN`).
