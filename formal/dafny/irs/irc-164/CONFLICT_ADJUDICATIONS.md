# Conflict Adjudications

[../../CONFLICTS.md](../../CONFLICTS.md) has the rules: the statute comes first, then the regulations, then the form and its instructions. A choice that departs from that order links published evidence here. Each entry has the id of its record in the code. **OPEN** marks a question for a tax professional.

## Section 164(b)(6)–(7): the 2025 SALT deduction cap

Module `IRC_164_SaltCap.dfy`. Models the 2025 SALT limitation as amended by [Pub. L. 119-21 § 70120](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm) ($40,000 base cap, $500,000 MAGI threshold, 30% phasedown, $10,000 floor; half for married filing separately). Both choices follow the standard order `statute > regulation > form`.

### `164-MFS-1`: order of MFS halving and the 30% MAGI phasedown (textual ambiguity)

- **The text:** [26 U.S.C. § 164(b)(6)(B)](https://www.law.cornell.edu/uscode/text/26/164) limits the deduction to `"the applicable limitation amount (half the applicable limitation amount in the case of a married individual filing a separate return)"`. Subparagraph `(b)(7)(B)(i)` reduces `"the applicable limitation amount"` by 30% of the excess of MAGI over `"the threshold amount (half the threshold amount in the case of a married individual filing a separate return)"`, subject to the `(b)(7)(B)(iii)` floor of `$10,000`.
- **Followed (`HalveAfterFloor`):** Compute the phased-down `applicable limitation amount` using the `$40,000` base, `$250,000` MFS threshold, `30%` reduction, and `$10,000` floor, then halve the resulting amount for MFS. This yields an effective 15% MFS phase-down across `$250,000–$350,000`, reaching the `$5,000` MFS floor at `$350,000`. Matches literal § 164(b)(6)(B) and [2025 Schedule A Instructions, State and Local Tax Deduction Worksheet lines 1 and 5–10](https://www.irs.gov/instructions/i1040sca).
- **Not followed (`HalveEachConstant`):** An alternative reading that halves `$40,000` to `$20,000` and `$10,000` to `$5,000` before applying the 30% reduction over `$250,000`. **No published authority adopts this reading**; it is recorded as a textual ambiguity so Z3 proves the exact divergence zone (`$250,000 < MAGI < $350,000`, up to `$7,500` at `$300,000`).

### `164-B7BIV-HOUSING-DEDUCTION`: foreign housing deduction in SALT MAGI (OPEN)

- **Followed (`AddNoDeduction`):** [26 U.S.C. § 164(b)(7)(B)(iv)](https://www.law.cornell.edu/uscode/text/26/164) defines MAGI as `"adjusted gross income increased by any amount excluded from gross income under section 911, 931, or 933"`. A self-employed taxpayer's foreign housing amount under § 911(c)(4)(A) is a **deduction** in computing AGI, not an amount excluded from gross income.
- **Not followed (`AddHousingDeduction`):** [2025 Schedule A Instructions, State and Local Tax Deduction Worksheet line 3c](https://www.irs.gov/instructions/i1040sca), which adds Form 2555 line 50 (the foreign housing deduction) into MAGI.
- **Dollars:** Single filer with AGI `$490,000`, `$30,000` foreign housing deduction (Form 2555 line 50), and `$45,000` of state and local taxes paid. Followed (`AddNoDeduction`): MAGI `$490,000`, cap `$40,000`. Not followed (`AddHousingDeduction`): MAGI `$520,000`, cap `$34,000` (`$6,000` lower).
- **OPEN:** Same statutory wording and unresolved tension as `24-B1-HOUSING-DEDUCTION` in `irc-024`. The OpenReturn engine currently returns `unsupported` on Schedule A line 5e whenever Form 2555 is filed.
