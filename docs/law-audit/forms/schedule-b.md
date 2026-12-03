# Schedule B — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-b`
- **Audit date:** 2026-11-30
- **Kept findings:** 3 Class 1 / 0 Class 2 / 2 Class 3 / 0 Class 4 (5 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**schedule-b-F1** (high confidence). Line 4 treats unsupported line 3 exclusion as $0.

- Text, `irs-1040sb-face-2025::sec::face-part-i::b01`: "4 Subtract line 3 from line 2. Enter the result here and on Form 1040 or 1040-SR, line 2b"
- Engine: When Form 8815 files and triggers a Form 8815 line 9 MAGI gap (info.savingsBondExclusionGap), line 3 returns unsupported(info.savingsBondExclusionGap) at bindings.ts:135. Line 4 (bindings.ts:138-143) does not check info.savingsBondExclusionGap: makeFormAccessor (defineForm.ts:145-146) returns undefined for any non-ok/unsupported field, so line 4 computes total - (undefined ?? 0) = total and commits an ok numeric value. Form 1040 line 2b (1040/income.ts:116) then copies that unexcluded total into Form 1040 line 9, AGI, taxable income, and tax.
- Effect: A taxpayer with $3,000 on line 2 (including $1,000 of qualified series EE savings bond interest eligible for Form 8815) who also files Form 2555 or has W-2 box 12 code T adoption benefits gets unsupported on line 3, but line 4 and Form 1040 line 2b silently commit $3,000 instead of guarding the line, overstating taxable interest and AGI by up to $1,000 ($220 excess tax at a 22% marginal rate).
- Who meets this: rare
- Code: `engine/src/federal/schedule-b/bindings.ts:138`

**schedule-b-F2** (high confidence). Line 1 and $1,500 threshold omit Form 1099-INT box 10 market discount.

- Text, `irs-1040sb-inst-2025::sec::general-instructions::b01`: "Use Schedule B (Form 1040) if any of the following applies. • You had over $1,500 of taxable interest or ordinary dividends."
- Text, `irs-1040sb-inst-2025::sec::line-1::b01`: "Also include any accrued market discount that is includible in income"
- Text, `irs-1040sb-inst-2025::sec::line-1::b01`: "The market discount on a tax-exempt bond is taxable interest income and not tax-exempt interest."
- Text, `irs-1099int-inst-2025::sec::box-10-market-discount::b01`: "For a covered security acquired with market discount, if the recipient notified you that a section 1278(b) election was made, enter the amount of market discount that accrued on the debt instrument during the tax year in the amount of $10 or more."
- Text, `usc-26-2025::sec::s1278::b-1`: "market discount on any market discount bond shall be included in the gross income of the taxpayer for the taxable years to which it is attributable (as determined under the rules of subsection (b) of section 1276)."
- Text, `usc-26-2025::sec::s1278::b-1`: "Except for purposes of sections 103, 871(a), 881, 1441, 1442, and 6049 (and such other provisions as may be specified in regulations), any amount included in gross income under subparagraph (B) shall be treated as interest for purposes of this title."
- Engine: InterestBoxes (engine/src/facts/kinds/interest.ts:18) accepts box10 (Market discount), but resolveInfo.ts:93 sums only value.box1 and value.box3 for each Form 1099-INT payer, silently ignoring box10 with no guard. Because resolveInfo.ts:112,121 checks the $1,500 filing threshold from interestPayers (and 1040/investmentSlots.ts:38 also sums only box1 and box3), box 10 market discount (including on tax-exempt bonds) is omitted from the must-file test, Schedule B lines 1, 2, and 4, and Form 1040 line 2b.
- Effect: A taxpayer with a Form 1099-INT showing $1,200 in box 1 (or $1,200 of tax-exempt interest in box 8) and $500 in box 10 (accrued market discount under a section 1278(b) election) fails to file Schedule B (since $1,200 <= $1,500) and understates taxable interest by $500 ($120 too little tax at a 24% marginal rate). With $2,000 in box 1 and $500 in box 10, Schedule B lines 1, 2, and 4 and Form 1040 line 2b are $500 too low.
- Who meets this: rare
- Code: `engine/src/federal/schedule-b/resolveInfo.ts:93`

**schedule-b-F3** (high confidence). Schedule B ignores Form 1099-INT boxes 11 and 12 bond premium.

- Text, `irs-1040sb-inst-2025::sec::general-instructions::b01`: "You are reporting interest income of less than the amount shown on a Form 1099 due to amortizable bond premium."
- Text, `irs-1040sb-inst-2025::sec::line-1::b04`: "If you elect to reduce your interest income on a taxable bond by the amount of taxable amortizable bond premium, follow the rules earlier under Nominees to see how to report the interest. But identify the amount to be subtracted as "ABP Adjustment.""
- Text, `irs-1099int-inst-2025::sec::box-11-bond-premium::b01`: "For a taxable covered security acquired at a premium (other than a U.S. Treasury obligation), enter the amount of bond premium amortization allocable to the interest paid during the tax year, unless you were notified in writing that the holder did not want to amortize bond premium under section 171. See Regulations sections 1.6045-1(n)(5) and 1.6049-9(b). If you are required to report bond premium amortization and you reported a net amount of interest in box 1, leave this box blank."
- Text, `irs-1099int-inst-2025::sec::box-12-bond-premium-on-treasury-obligations::b01`: "For a U.S. Treasury obligation that is a covered security, enter the amount of bond premium amortization allocable to the interest paid during the tax year, unless you were notified in writing that the holder did not want to amortize bond premium under section 171. See Regulations sections 1.6045-1(n)(5) and 1.6049-9(b). If you are required to report bond premium amortization and you reported a net amount of interest in box 3, leave this box blank."
- Text, `usc-26-2025::sec::s171::e`: "in lieu of any deduction under subsection (a), the amount of any premium so allocated to any interest payment shall be applied against (and operate to reduce) the amount of such interest payment."
- Engine: InterestBoxes (engine/src/facts/kinds/interest.ts:19-20) accepts box11 (Bond premium) and box12 (Bond premium on Treasury obligations), which brokers populate only when reporting gross interest in box 1 or box 3 and the holder has not opted out of section 171 amortization. However, resolveInfo.ts:93 sums only value.box1 and value.box3, resolveInfo.ts:115-144 never triggers Schedule B when box11 or box12 is present, and neither resolveInfo.ts nor bindings.ts subtracts an ABP adjustment, asks whether the taxpayer elects section 171 amortization, or guards box11/box12 with unsupported.
- Effect: An electing taxpayer with a Form 1099-INT reporting $2,000 gross interest in box 1 (or box 3) and $300 in box 11 (or box 12) has Schedule B lines 2 and 4 and Form 1040 line 2b overstated by $300 ($72 excess tax at a 24% marginal rate). With $1,000 in box 1 and $300 in box 11, Schedule B also fails to file when required and Form 1040 line 2b is $300 too high.
- Who meets this: common
- Code: `engine/src/federal/schedule-b/resolveInfo.ts:93`

## Class 3: a text is unclear, in error, or not in the library

**schedule-b-F4** (high confidence). Undated foreign-currency interest/dividends use unverified 2025 yearly average rate.

- Text, `cfr-26-2025::sec::s1.988-2::b-2-ii-B`: "With respect to an instrument described in paragraph (b)(2)(i) of this section, interest income or expense received or paid that is not required to be accrued by the taxpayer prior to receipt or payment shall be translated at the spot rate on the date of receipt or payment."
- Text, `irs-pub-54-2025::sec::foreign-currency::b01`: "If you receive all or part of your income, or pay some or all of your expenses, in foreign currency, you must translate the foreign currency into U.S. dollars."
- Engine: Schedule B instructions are silent on foreign-currency conversion. For a foreign-currency Form 1099-INT or 1099-DIV fact, incomeInDollars.ts:132-142 translates dated amounts using Federal Reserve H.10 daily spot rates (h10-daily.json) and any remaining undated portion using a hardcoded 2025 IRS yearly average exchange rate table (irs-yearly-average-2025.json in currency/rates.ts). Neither the IRS.gov yearly-average guidance/table nor the H.10 rate table is in the library, and 26 CFR § 1.988-2(b)(2)(ii)(B) specifies the receipt-date spot rate for cash-method interest.
- Effect: For an undated EUR 2,000 interest or dividend payment received when the daily spot rate differs by 5% from the 2025 yearly average (e.g., 0.88 vs 0.924 EUR/USD), Schedule B line 1/5 and Form 1040 line 2b/3b differ by ~$108 ($2,273 vs $2,165); the embedded 2025 exchange rates themselves are not checkable in the library.
- Who meets this: rare
- Code: `engine/src/incomeInDollars.ts:132`
- Note from the check: Extends 1116-F9 with 26 CFR 1.988-2(b)(2)(ii)(B) receipt-date spot rate for cash-method interest.

**schedule-b-F5** (high confidence). Line 7a Q2 FBAR conversion and rules unverified outside Title 31.

- Text, `irs-1040sb-inst-2025::sec::line-7a-question-2-see-fincen-form-114-and-its::b01`: "A U.S. person that has a financial interest in or signature authority over foreign financial accounts must file the form if the aggregate value of foreign financial accounts exceeds $10,000 at any time during 2025. Do not attach FinCEN Form 114 to your tax return."
- Engine: resolveInfo.ts:49 (via 8938/resolveInfo.ts:56-59 and 8938/assetCurrency.ts:32-40) checks line 7a Question 2 'Yes' when any single recorded Form 8938 financial account exceeds $10,000 after converting foreign-currency maximum values with a hardcoded Dec. 31, 2025 Treasury Reporting Rate of Exchange table (treasury-year-end-2025.json), and guards all other non-No cases with unsupported(FINCEN_GAP). Because FinCEN Form 114 instructions, 31 U.S.C. / 31 CFR Part 1010, and the 2025 Treasury exchange-rate table are outside the library, the FBAR valuation/conversion rule, the embedded rates, and FBAR filing exceptions cannot be verified from the library.
- Effect: no dollars (determines whether line 7a Question 2 is checked Yes and whether line 7b lists foreign countries for foreign-currency accounts near $10,000).
- Who meets this: rare
- Code: `engine/src/federal/schedule-b/resolveInfo.ts:49`

## Candidates the check rejected

None.
