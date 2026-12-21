# Formal Verification (`formal/`)

Universal ($\forall x$) equivalence proofs verifying that pure TypeScript rules in `engine/src/` match an independent Lean 4 tax specification ([Lexifina's CC0-1.0 US model](vendor/lexifina/UPSTREAM.md)).

## Pipeline

1. **Extract (`npm run formal:extract`)** — runs [LemmaScript](https://github.com/midspiral/LemmaScript) (`lsc gen --backend=lean`) on the explicit manifest in `scripts/extract.mjs` and writes pure Lean mirrors (`*.types.lean`) into `generated/`.
2. **Prove (`proofs/`)** — proves $\forall x$ equality between the generated Lean mirror of our shipping TypeScript and Lexifina's `TaxCode.Individual.*` definitions, with `#print axioms` auditing the trusted base.
3. **Verify (`npm run formal:verify`)** — checks `generated/` freshness (`--check`), builds all proofs via `lake build`, and rejects any `sorryAx`.

## Adding a new proof

1. Mark the pure calculation function in `engine/src/` with `//@ pure` (use integer-ratio helpers like `roundRatio` from `engine/src/money.ts` rather than float literals).
2. Add the file path to `VERIFIED_SOURCES` in `scripts/extract.mjs` and add its `«<name>.types»` root to `lakefile.toml`.
3. Run `npm run formal:extract`.
4. Add `proofs/<Rule>.lean`, register `<Rule>` in `lakefile.toml` (`Proofs` `roots`), and run `npm run formal:verify`.

---

## Statute-Up Dafny 4.11 Return Checkers (`formal/dafny/`)

Independent, strictly blind Dafny 4.11 return checkers translated directly from verbatim federal (26 U.S.C. + IRS forms/instructions) and California (Cal. R&TC + FTB forms/instructions) tax law. Each module is machine-verified with Z3 (`0` `assume`, `0` `{:verify false}`, `0` `expect`, `0` floating-point `real`) and compiled to standalone JavaScript (`dafny/generated/`) to check live OpenReturn engine outputs across all scenarios.

- **`dafny/shared/`** — `TaxCore.dfy` exact-integer arithmetic, `RuleChoice<T>` / `RuleOverride` conflict annotations, and `ClauseViolation`.
- **`dafny/scripts/`** — escape-hatch audit, parallel SHA-256-cached Z3 verification (`verify.mjs`), conflict extractor (`listConflicts.mjs`), and corpus packet builders.
- **`dafny/irs/`** — Federal IRS checkers (`IRC_*.dfy`), `IrsChecker.dfy`, live Federal scenario sweeps (`sweepIrs.ts`), and Pass-3 web-verified conflict adjudications.
- **`dafny/ca/`** — California FTB checkers (`CA_RTC_*.dfy`), `CaChecker.dfy`, live California scenario sweeps (`sweepCa.ts`), and Pass-3 web-verified conflict adjudications.

See [dafny/README.md](dafny/README.md) and [dafny/CONFLICTS.md](dafny/CONFLICTS.md).
