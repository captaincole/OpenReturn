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
