# California (FTB) statute checkers: what is done and what is not

Each module writes one California tax rule in Dafny and checks a finished return against it. [../README.md](../README.md) says what each gate proves.

| Module | Rule | Form lines it checks |
| --- | --- | --- |
| `17041_TaxBrackets` | Tax of a resident | Form 540 lines 7 to 19 and 31 to 35 |
| `17041_NR_NonresidentRatio` | Tax of a nonresident or part-year resident | Form 540NR, most lines from 13 to 74; Schedule CA (540NR) Part IV |
| `17052_10_PteCredit` | Pass-through entity elective tax credit | Form FTB 3804-CR |
| `17072_ScheduleCA_Conformity` | California's differences from federal income and deductions | Schedule CA (540) |
| `17561_PassiveLoss` | Passive losses and credits | Forms FTB 3801 and 3801-CR |
| `18031_InstallmentLikeKind` | Installment sales and like-kind exchanges | Forms FTB 3805E and 3840 |

Each is written clause by clause from the statute. A second reader checked it against the law, and an outside review of the pull request found more, which is fixed or recorded. California has other rules with no checker here yet: exemption credits, the minimum tax, the mental health tax, the credit for tax paid to another state, and more. They come in later pull requests.

## Gates

| Gate | Result |
| --- | --- |
| Source ids | 70 sections, 686 blocks, up to date |
| Proofs | 252 verified, 0 errors, no escape hatches |
| Wiring | 263 clauses reachable, 0 violations |
| Coverage | 332 subdivisions: 141 cited, 191 out of scope with a reason |
| Numbers | 175 match their text |
| Conflicts | 60 recorded, 6 of them open for a tax professional; [CONFLICT_ADJUDICATIONS.md](./CONFLICT_ADJUDICATIONS.md) holds the evidence |

A proof shows that a module agrees with itself. It does not show that the module matches the law.

## Sweeps

`npm --prefix formal run dafny:sweep:ca` runs six sweeps over the 361 scenarios. All pass.

| Sweep | Checks passed | Planted errors caught |
| --- | ---: | ---: |
| `sweep17041.ts` | 108 | 112 |
| `sweep17041nr.ts` | 25 | 161 |
| `sweep17052.ts` | 52 | 113 |
| `sweep17072.ts` | 127 | 280 |
| `sweep17561.ts` | 73 | 140 |
| `sweep18031.ts` | 26 | 327 |

What a pass does not show:

- A sweep tests only what the scenarios and its made-up returns contain. Each one prints the limits that no scenario reaches.
- **An amount that comes from another rule is taken from the engine,** and nothing here checks it. The header of each sweep lists those lines.
- **A pass can hold a known difference.** Where the engine and the law disagree, the sweep names the case and prints both amounts. It fails when either amount changes. The engine is not changed in this work.
