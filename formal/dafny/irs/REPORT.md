# Federal (IRS) statute checkers: what is done and what is not

Each module writes one federal tax rule in Dafny and checks a finished return against it. [../README.md](../README.md) says what each gate proves.

| Module | Rule | Checks passed (scenarios and made-up returns) | Planted errors caught |
| --- | --- | ---: | ---: |
| `024_ChildTaxCredit` | Child tax credit, credit for other dependents | 91 | 65 |
| `025A_Education` | Education credits | 65 | 68 |
| `036B_PremiumTaxCredit` | Premium tax credit | 722 | 60 |
| `038_GeneralBusinessCredit` | General business credit | 66 | 554 |
| `055_AMT` | Alternative minimum tax | 719 | 130 |
| `072t_4973_RetirementPenalties` | Extra taxes on retirement accounts | 411 | 293 |
| `083_422_EquityComp` | Shares received for work | 62 | 947 |
| `1031_LikeKindExchange` | Like-kind exchanges | 26 | 118 |
| `1091_WashSales` | Wash sales, and the totals of Form 8949 | 61 | 85 |
| `1291_1296_PFIC` | Passive foreign investment companies | 2 | 219 |
| `1366_704d_PassThroughBasis` | Basis in an S corporation and a partnership | 96 | 614 |
| `170_MultiTierCharity` | Gifts to charity | 80 | 22 |
| `199A_QBI` | Deduction for qualified business income | 365 | 98 |
| `408_ProRataIraBasis` | IRA distributions and basis | 26 | 147 |
| `469_PassiveLoss` | Passive losses | 62 | 285 |
| `911_ForeignEarnedIncome` | Foreign earned income and housing | 3 | 324 |

Each is written clause by clause from the statute. A second reader checked it against the law, and an outside review of the pull request found more, which is fixed or recorded.

**Three more modules are helpers and are not finished:** `001h_CapitalGains`, `001j_RateSchedule` and `062_Adjustments`. The modules on foreign income, the minimum tax and IRAs, or their sweeps, call them. Their proofs pass, but nothing compares their numbers with the law, and no sweep checks them by themselves.

Many federal rules have no checker here yet, among them home sales, mortgage interest, depreciation and the foreign tax credit. They come in later pull requests.

## Gates

| Gate | Result |
| --- | --- |
| Source ids | 159 sections, 6,472 blocks, up to date |
| Proofs | 1,360 verified, 0 errors, no escape hatches |
| Wiring | 723 clauses reachable, 0 violations |
| Coverage | 1,872 subdivisions: 687 cited, 1,185 out of scope with a reason |
| Numbers | 858 match their text (not the three helpers) |
| Conflicts | 153 recorded; [CONFLICT_ADJUDICATIONS.md](./CONFLICT_ADJUDICATIONS.md) holds the evidence and marks the open questions for a tax professional |

A proof shows that a module agrees with itself. It does not show that the module matches the law.

## Sweeps

`npm --prefix formal run dafny:sweep:irs` runs 16 sweeps over the 361 scenarios, one for each finished module. All pass.

What a pass does not show:

- A sweep tests only what the scenarios and its made-up returns contain. For some rules that is little: two scenarios have a passive foreign company, and three persons have foreign earned income. Each sweep prints the limits that no scenario reaches.
- **An amount that comes from another rule is taken from the engine,** and nothing here may check it. The header of each sweep lists those lines.
- **A pass can hold a known difference.** Where the engine and the law disagree, the sweep names the case and prints both amounts. It fails when either amount changes. The engine is not changed in this work.
- `1091_WashSales` and most of `083_422_EquityComp` check rules that the engine does not compute: it takes the broker's and the employer's amounts as given.
