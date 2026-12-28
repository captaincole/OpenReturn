# Conflict Adjudications

[../../CONFLICTS.md](../../CONFLICTS.md) has the rules: the statute comes first, then the regulations, then the form and its instructions. A choice that departs from that order links published evidence here. Each entry has the id of its record in the code. **OPEN** marks a question for a tax professional.

## Section 164(b)(6)–(7): the 2025 SALT deduction cap

Module `IRC_164_SaltCap.dfy`. Models the 2025 SALT limitation as amended by [Pub. L. 119-21 § 70120](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm) ($40,000 base cap, $500,000 MAGI threshold, 30% phasedown, $10,000 floor; half for married filing separately).

### `164-MFS-1`: order of MFS halving and the 30% MAGI phasedown

- **The text:** [26 U.S.C. § 164(b)(6)(B)](https://www.law.cornell.edu/uscode/text/26/164) limits the deduction to `"the applicable limitation amount (half the applicable limitation amount in the case of a married individual filing a separate return)"`. Subparagraph `(b)(7)(B)(i)` reduces `"the applicable limitation amount"` by 30% of the excess of MAGI over `"the threshold amount (half the threshold amount in the case of a married individual filing a separate return)"`, subject to the `(b)(7)(B)(iii)` floor of `$10,000`.
- **Followed (`HalveAfterFloor`):** Compute the phased-down `applicable limitation amount` using the `$40,000` base, `$250,000` MFS threshold, `30%` reduction, and `$10,000` floor, then halve the resulting amount for MFS. This yields an effective 15% MFS phase-down across `$250,000–$350,000`, reaching the `$5,000` MFS floor at `$350,000`. Matches literal § 164(b)(6)(B) and [2025 Schedule A Instructions, State and Local Tax Deduction Worksheet lines 1 and 5–10](https://www.irs.gov/instructions/i1040sca).
- **Not followed (`HalveEachConstant`):** Halve the `$40,000` base to `$20,000` and the `$10,000` floor to `$5,000` before applying the 30% reduction over `$250,000`, reaching `$5,000` at `$300,000`.
- **Where they differ:** Only for MFS filers with `$250,000 < MAGI < $350,000` (proved by `SaltReadingsAgreeOutsideMfsPhaseout`). At MFS MAGI of `$300,000`: `HalveAfterFloor` gives `$12,500`; `HalveEachConstant` gives `$5,000` (a `$7,500` difference).
