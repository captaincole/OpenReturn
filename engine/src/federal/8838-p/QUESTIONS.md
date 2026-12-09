# Form 8838-P: open questions

Form 8838-P (Rev. October 2021) computes no amount. It names dates and the contribution. Each item below is a place where the form and its instructions do not settle a rule. None changes a dollar amount.

## Two texts conflict

1. **Which tax year the allocation part of line 1a names** (row 8838-p-1 of `DECISIONS.md`, the `DECISION` comment in `lines.ts`). The instructions extend the (b)(5)(ii) period "for the subsequent two years through the date that is 72 months after the close of such tax year" (irs-8838p-form-2025::sec::line-1a::b01), where "such tax year" reads as the year of the contribution. The regulation runs the 72 months from the close of the U.S. transferor's year "with which, or within which, the partnership's taxable year ends" (cfr-26-2025::sec::s1.721(c)-6::b-5-ii), and its annual reporting counts the same partnership years (b-3, b-3-ii). The engine follows the regulation. It shows in three cases of the blind fill:
   - **The allocation part in the contribution year** (blind cases 1, 2, 10, 11, 12). The blind fill read "for the subsequent two years" as the two years after the contribution. The regulation counts "the partnership's taxable year that includes the date of the gain deferral contribution and the subsequent two years" (b-5-ii). The engine keeps the contribution's partnership year.
   - **From which close the 72 months run** (blind cases 5, 6: 2030 and 2029 against 2031).
   - **Which years file** (blind case 8: a September 2022 contribution to a June 30 partnership). The blind fill counted the transferor's years (2022 to 2024). The regulation counts partnership years, which end June 30 of 2023, 2024 and 2025, so the 2025 form files.
   - **A contribution after the partnership's year end** (tax review, 2026-11-29). August 15, 2025 to a June 30 partnership: the instructions' reading prints 12/31/2025 and 12/31/2031 on the 2025 form; the engine leaves the part blank in 2025 and prints 12/31/2026 and 12/31/2032 in 2026, the year the partnership year's items reach the return. Unit test in `tests/unit/federal/8838-p/lines.test.ts`.

   The statute leaves the rule to regulations ("The Secretary may provide by regulations", usc-26-2025::sec::s721::c).

## Should we do this now

1. **The transferor's tax year closes on December 31.** Not now: the engine prepares a calendar-year Form 1040, so every "tax year ended" box prints 12, 31 and the year, and a fiscal-year individual is out of scope.
2. **The gain deferral part of line 1a repeats on a later year's form.** Done: How To File asks for the form "annually as required under Regulations section 1.721(c)-6(b)(5)" (how-to-file::b01) and line 1a names both parts for "the contribution described on line 5", so a later form (for the allocation part) still prints the contribution's tax year and its 96-month date. No text says otherwise; the blind fill left it blank (cases 5, 6, 8).
3. **The partnership's three years end in three calendar years.** Not now: a short partnership year (a termination, a change of year) or a 52-53 week year is rare for this taxpayer, so the stated year end (MM-DD) holds for all three years, and February 29 is not taken as a year end.
4. **The five-year window of line 1b is stated, not derived from prior returns.** Done as a stated answer (`withinFivePartnershipYearsOfPriorGainDeferral` in `facts/kinds/section721cContribution.ts`), required whenever a property has `gainDeferralMethod: false`. Line 1b applies to a contribution "made within five partnership tax years following the partnership tax year that includes a gain deferral contribution" (line-1b::b01; 26 CFR § 1.721(c)-6(b)(5)(iii)), and the earlier gain deferral contribution can be on an older return, so Cade asks it and `lineOne` gates line 1b on `withinFivePartnershipYearsOfPriorGainDeferral === true`.
5. **One contribution with both kinds of property.** Done: "For each section 721(c) property, indicate whether the gain deferral method is being applied" (line-5::b01), so line 5b lists every property on the contribution, while line 1b populates only when `withinFivePartnershipYearsOfPriorGainDeferral` is `true` (a mixed contribution in an initial year with no prior gain deferral contribution leaves line 1b blank).
6. **Line 5a prints MM/DD/YYYY.** Done: the form gives no format for the date of contribution.
7. **Line 5b and 5c have one or two rows.** Done for what fits: line 5b's text lies over its two rows (64 and 98 characters at the widget's 8-point font) and line 5c's over one row (98 characters); a longer text is `unsupported` (see "Pattern change").
8. **The identifying number is the first SSN on the return.** Done: "The identifying number of an individual is the social security number" (specific-instructions::b01); on a joint return the spouse's SSN goes in the next box (face-page-1::b01).
9. **The signature block has no fields.** Nothing to do: the blank PDF has no widget for a signature or a date, and the joint-return rule ("both husband and wife must sign", line-5c::b01) is on paper only.
10. **The spouse's SSN prints without dashes.** Not now: the binding gives 400-00-8839, but the renderer prints digits only in every federal widget typed `ssn` (`render/fillFromCatalog.ts`, written for comb boxes), and this widget is an 11-character box that is not a comb. The identifying-number box is typed text, so it keeps the dashes. The IRS reads both; a change belongs to the renderer rule for all forms.
11. **The Form 8865 schedules of a gain deferral contribution.** Not now: the regulation also asks for Form 8865 Schedules A-1, A-2, G, H and O (cfr-26-2025::sec::s1.721(c)-6::b-2-i, b-2-v). These are foreign entity forms; the engine has none of them yet, and Form 8838-P reads none.

## Pattern change

1. **An attached statement for a long line 5.** Before: a line 5b or 5c text longer than the form's rows is `unsupported`, because the engine writes no attached statement for any form. After: the engine would print the text on a statement page named in the row ("see attached statement"), a mechanism every form with a fixed text row could use.

## Second opinions

- **PolicyEngine-US 2.154.4 (commit 8769cc75bc), 2026-11-28.** It does not model Form 8838-P, section 721(c) or the period of limitations: no variable or parameter names them. Nothing to compare.
- **IRS Direct File.** No checkout here, and its scope has no partnership items or Form 8838-P. Not compared.

## Confidence

| Field group                   | Confidence                                                             |
| ----------------------------- | ---------------------------------------------------------------------- |
| Header (names, SSNs, address) | Stated rule (specific-instructions::b01, the form face)                |
| Line 1a, gain deferral dates  | Stated rule (line-1a::b01; regulation b-5-i)                           |
| Line 1a, allocation dates     | Own reading of two texts (DECISIONS.md 8838-p-1)                       |
| Line 1b dates                 | Stated rule (line-1b::b01; regulation b-5-iii)                         |
| Line 5a, 5b, 5c               | Stated answers; the layout is own reading (items 6, 7)                 |
| Who files, copies             | Stated rule (who-must-file::b01, how-to-file::b01), with items 2 and 4 |

No published example with dates exists for this form, in its instructions or elsewhere in the corpus.
