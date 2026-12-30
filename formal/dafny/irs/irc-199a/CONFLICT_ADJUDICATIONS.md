# Conflict Adjudications

[../../CONFLICTS.md](../../CONFLICTS.md) has the rules: the statute comes first, then the regulations, then the form and its instructions. A choice that departs from that order links published evidence here. Each entry has the id of its record in the code. **OPEN** marks a question for a tax professional.

## § 199A (`IRC_199A_QBI`)

Pure statute checker covering 26 U.S.C. § 199A for TY 2025. Regulation-only rules (26 CFR §§ 1.199A-1 through -7: self-employment tax deduction split, oldest-first suspended losses, aggregation, pro-rata loss netting, REIT/PTP loss carryforward) are out of scope here and belong in a separate regulation checker.

Three statute-level choices are recorded. Two depart from the literal 2025 USC text in the library and link published authority; one follows the statute and remains open for a tax professional.

### `199A-EFFDATE-2026-RANGE`: the phase-in range for 2025

The library's 2025 USC text prints § 199A(b)(3)(B) and (d)(3) with a phase-in range of `$75,000` (`$150,000` on a joint return). The module uses `$50,000` (`$100,000`) for TY 2025.

- [Pub. L. 119-21, § 70105](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm): subsection (a) replaces `$50,000 ($100,000 in the case of a joint return)` with `$75,000 ($150,000)`; subsection (c) provides that _"The amendments made by this section shall apply to taxable years beginning after December 31, 2025."_

### `199A-B1A-SUM-FLOOR`: the sum of business amounts cannot be below zero

§ 199A(b)(1)(A) sums the deductible amounts determined under paragraph (2) for each qualified trade or business and prints no `$0` floor. Without a floor, a negative sum would reduce 20% of qualified REIT dividends and PTP income under (b)(1)(B). The module floors the (b)(1)(A) sum at `$0`.

- [JCS-1-18](https://www.govinfo.gov/content/pkg/CPRT-115JPRT33137/html/CPRT-115JPRT33137.htm), footnote 166, on _"the sum of the deductible amounts determined for each qualified trade or business"_: _"This amount cannot be less than zero. A technical correction may be necessary to reflect this intent."_

### `199A-B7-PATRON-FLOOR`: per-business floor after cooperative patron reduction (OPEN)

§ 199A(b)(7) reduces a patron business's deductible amount and prints no _"not below zero"_ floor. Line 15 of Form 8995-A says _"If zero or less, enter zero"_ for each business. The module follows the statute (allowing a business's post-reduction amount to be negative before summing with other businesses).

- Differs when a patron business's § 199A(b)(7) reduction exceeds its § 199A(b)(2) amount alongside another profitable business (e.g., `$20,000` farm QBI with `$100,000` cooperative payments and `$50,000` allocable wages → `$4,000 − $9,000 = −$5,000`, reducing another business's `$20,000` deduction to `$15,000` under the statute vs. `$20,000` on Form 8995-A).
- **OPEN:** No published guidance in 26 CFR §§ 1.199A-1 to -7, T.D. 9847, T.D. 9947, or JCS-1-18 addresses a per-business floor.
