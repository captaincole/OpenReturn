# Formal Verification Spike: Z3 (SMT-LIB 2) — 2025 SALT Cap

Exploratory spike comparing **IRC § 164(b)(6)–(7)** (TY2025, P.L. 119-73) against [`engine/src/federal/schedule-a/saltCap.ts`](../../engine/src/federal/schedule-a/saltCap.ts) using the **Z3** SMT solver.

## What Z3 checks

[`saltCap.smt2`](./saltCap.smt2) models three functions over the full infinite input domain (`magi ∈ ℤ`, `mfs ∈ {true, false}`):

1. **`statute-cap`** — exact rational math directly from IRC § 164(b)(6)(B) and § 164(b)(7)(A)–(B).
2. **`engine-cap`** — `saltCap.ts` with both IRS Schedule A worksheet `roundDollars()` steps (`30%` reduction + MFS `/ 2`).
3. **`naive-mfs-cap`** — the common misreading that halves the \$40,000 / \$10,000 cap _before_ applying the 30% phasedown.

| Check                              | Verdict                | Meaning                                                                                                                                                      |
| :--------------------------------- | :--------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CHECK_1_BOUNDS`                   | `unsat` (PROVED)       | Cap is always in `[$5,000, $20,000]` for MFS and `[$10,000, $40,000]` for all other statuses — even for negative MAGI.                                       |
| `CHECK_2_MONOTONICITY`             | `unsat` (PROVED)       | Increasing MAGI can never increase the SALT cap.                                                                                                             |
| `CHECK_3_SINGLE_ROUND_EQUIVALENCE` | `sat` (COUNTEREXAMPLE) | MFS double-rounding can push the engine more than \$0.50 away from the unrounded statute (e.g. `MAGI = $250,017`: statute = \$19,997.45, engine = \$19,998). |
| `CHECK_4A_BOUND_65_CENTS`          | `sat` (COUNTEREXAMPLE) | Worst-case rounding drift exceeds \$0.65: at `MFS, MAGI = $250,018`, exact statute is \$19,997.30 while engine returns \$19,998 (**+\$0.70**).               |
| `CHECK_4B_TIGHT_BOUND_70_CENTS`    | `unsat` (PROVED)       | `                                                                                                                                                            | engine - statute | <= $0.70` holds for **all** integer MAGIs (exact tight bound). |
| `CHECK_5_NAIVE_MFS_MISREADING`     | `sat` (COUNTEREXAMPLE) | Halving before the 30% phasedown disagrees with IRC § 164(b)(6)–(7).                                                                                         |

## Run locally

```bash
z3 formal/z3/saltCap.smt2
npx tsx formal/z3/verify.ts
```

## Trade-offs observed

- **Strengths:** Push-button automated proofs + automatic counterexample generation; catches subtle rounding and boundary bugs (`$250,018`) humans miss.
- **Limits:** Verifies a hand-encoded SMT model of `saltCap.ts` rather than the TypeScript runtime directly (though an AST-to-SMT extractor is plausible for pure engine rules), and does not address unbounded lists (e.g. `N` W-2s).
