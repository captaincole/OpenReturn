# California (FTB) statute checkers: what is done and what is not

Each module writes one California tax rule in Dafny and checks a finished return against it. [../README.md](../README.md) says what each gate proves.

**Not every module has had the same treatment.** Compare the two groups before you rely on one.

| | Modules | What was done |
| --- | --- | --- |
| Converted | 6 of 18 | Written clause by clause from the statute. Each number is compared with the text it quotes. Each conflict is a choice that the code reads. A second reader checked it against the law. It has a sweep of its own. |
| First version | 12 of 18 | The proofs pass and each citation exists. No gate compares the numbers with the text. A first review found gaps in some. |

**Converted:** `17041_TaxBrackets`, `17041_NR_NonresidentRatio`, `17052_10_PteCredit`, `17072_ScheduleCA_Conformity`, `17561_PassiveLoss`, `18031_InstallmentLikeKind`.

**Never run on a scenario:** `17085_EarlyDistPenalty`, `17250_Depreciation`, `18151_CapitalGains`, `19136_17041g_EstTaxKiddie`. Only their own proofs check them.

## Gates

| Gate | Result |
| --- | --- |
| Source ids | 79 sections, 974 blocks, up to date |
| Proofs | 631 verified, 0 errors, no escape hatches |
| Wiring | 662 clauses reachable, 0 violations; 12 places in 5 first-version modules cannot change a result |
| Coverage | 461 subdivisions: 226 cited, 235 out of scope with a reason |
| Numbers | 175 match their text (converted modules only) |
| Conflicts | 101 recorded; [CONFLICT_ADJUDICATIONS.md](./CONFLICT_ADJUDICATIONS.md) holds the evidence |

A proof shows that a module agrees with itself. It does not show that the module matches the law.

## Sweeps

`npm --prefix formal run dafny:sweep:ca` runs seven sweeps over the 361 scenarios. All pass.

| Sweep | Checks passed | Planted errors caught |
| --- | ---: | ---: |
| `sweep17041.ts` | 107 | 106 |
| `sweep17041nr.ts` | 13 | 156 |
| `sweep17052.ts` | 51 | 108 |
| `sweep17072.ts` | 121 | 276 |
| `sweep17561.ts` | 63 | 132 |
| `sweep18031.ts` | 25 | 327 |
| `sweepCore.ts` (8 first-version modules) | 353 | 8 |

What a pass does not show:

- A sweep tests only what the scenarios contain. Each converted module's sweep prints the limits that no scenario reaches.
- `sweepCore.ts` takes many of its inputs from the engine's own lines, so the engine partly checks itself there.
- **A pass can hold a known difference.** Where the engine and the law disagree, the sweep names the case and prints both amounts. It fails when either amount changes. The engine is not changed in this work.
