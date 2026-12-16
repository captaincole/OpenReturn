# Formal Verification Spike: Lean 4 — 2025 SALT Cap

Exploratory spike proving properties of [`engine/src/federal/schedule-a/saltCap.ts`](../../engine/src/federal/schedule-a/saltCap.ts) against **IRC § 164(b)(6)–(7)** (TY2025, P.L. 119-73) using **Lean 4** (zero external dependencies; compiles in seconds).

## What Lean 4 proves

[`SaltCap.lean`](./SaltCap.lean) defines `engineCap`, `statuteCapTwentieths` (exact IRC formula scaled by 20 so `30%` and `/ 2` require zero floating point or division), and `naiveMfsCapTwentieths`, then proves six theorems checked by Lean's proof kernel:

| Theorem                                | What Lean's kernel verifies                                                                              |
| :------------------------------------- | :------------------------------------------------------------------------------------------------------- |
| `engineCap_bounds`                     | `5,000 <= engineCap <= 20,000` (MFS) and `10,000 <= engineCap <= 40,000` (non-MFS) for all `magi : Int`. |
| `engineCap_mono`                       | Earning more MAGI can never increase the SALT cap.                                                       |
| `engineCap_within_70_cents_of_statute` | `                                                                                                        | engine - statute | <= $0.70` across all integer MAGIs and both filing statuses. |
| `engineCap_non_mfs_within_50_cents`    | Non-MFS filers (single rounding) are always within `<= $0.50` of the exact statute.                      |
| `double_rounding_reaches_70_cents`     | Witness at `MFS, MAGI = $250,018` proving the `$0.70` bound is tight (`$19,998` vs. `$19,997.30`).       |
| `naive_mfs_diverges_by_7500`           | Proves halving before the 30% phasedown is off by `$7,500` at `MFS, MAGI = $300,000`.                    |

## Run locally

```bash
cd formal/lean
lake build
```

## Trade-offs observed

- **Strengths:** Readable functional code + permanent, kernel-checked proof artifacts; scales to arbitrary-length lists (e.g. summing `N` property tax payments) and cross-form theorems.
- **Limits:** Does not automatically hand you counterexamples when a conjecture is false (Z3 had to discover `MAGI = $250,018` first); still verifies a Lean copy of `saltCap.ts` rather than the TypeScript runtime directly.
