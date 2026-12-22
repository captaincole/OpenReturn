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

Independent, strictly blind Dafny 4.11 return checkers translated directly from verbatim federal (26 U.S.C., 26 C.F.R., and IRS forms/instructions) and California (Cal. R&TC and FTB forms/instructions) tax law. Each module is machine-verified with Z3 (`0` `assume`, `0` `{:verify false}`, `0` `expect`, `0` floating-point `real`) and compiled to standalone JavaScript (`dafny/generated/`) to check live OpenReturn engine outputs across all scenarios.

**What each layer establishes (and what it does not):**

- **Z3 proofs** establish internal mathematical consistency, conservation, bounds, monotonicity, uniqueness, conflict-zone boundaries, and soundness/completeness of each Dafny module's own predicates. Z3 does **not** prove that hardcoded statutory dollar thresholds or formulas match Congress's or the California Legislature's enacted text.
- **Law-to-model fidelity** is enforced by blind authoring from verbatim `law/` and `corpus.db` packets (zero visibility into `engine/src/`), compiled block-ID constants (`generateSourceIds.mjs` stamped with corpus/law manifest release versions and SHA-256 digests), exhaustive statutory subdivision coverage (`checkCoverage.mjs`), static dead-code/field-usage/conflict-wiring/raw-literal checks (`checkWiring.mjs`), and Pass-3 web-verified conflict adjudication against primary authorities.
- **Live sweeps** cross-check OpenReturn engine form outputs and raw scenario inputs against the compiled Dafny checkers, validate every read field ID against `engine/src/catalogFieldIds.ts` (`sweepHelpers.ts`), run injected-bug negative tests, and exit non-zero on any violation or missed negative test. Every scope limit (e.g., IRS Tax Table < \$100k, Form 6251 Part III) must be declared inside the `.dfy` module itself and its `OutOfScopeSubdivisions()`, not only in sweep filters.

- **`dafny/shared/`** — `TaxCore.dfy` exact-integer arithmetic, `RuleChoice<T>` / `RuleOverride` conflict annotations, `ClauseViolation`, and `ModuleCoverage` / `ClauseCitation` / `OutOfScopeBlock` traceability types.
- **`dafny/scripts/`** — source-ID generator (`generateSourceIds.mjs`), static wiring checker (`checkWiring.mjs`), subdivision coverage checker (`checkCoverage.mjs`), catalog-validated sweep helpers (`sweepHelpers.ts`), escape-hatch audit + parallel SHA-256-cached Z3 verification (`verify.mjs`), conflict extractor (`listConflicts.mjs`), and corpus packet builders.
- **`dafny/irs/`** — Federal IRS checkers (`IRC_*.dfy`), `IrsSourceIds.dfy`, `IrsChecker.dfy`, live Federal scenario sweeps (`sweepIrs.ts`), and Pass-3 web-verified conflict adjudications.
- **`dafny/ca/`** — California FTB checkers (`CA_RTC_*.dfy`), `CaSourceIds.dfy`, `CaChecker.dfy`, live California scenario sweeps (`sweepCa.ts`), and Pass-3 web-verified conflict adjudications.

See [dafny/README.md](dafny/README.md) and [dafny/CONFLICTS.md](dafny/CONFLICTS.md).
