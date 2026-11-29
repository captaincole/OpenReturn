# Form 8838-P: open questions

Form 8838-P (Rev. October 2021) computes no amount. It names dates and the contribution. Each item below is a place where the form and its instructions do not settle a rule. None changes a dollar amount. The two-text conflict is row 8838-p-1 of `DECISIONS.md`.

## Doubts

1. **The transferor's tax year closes on December 31.** Lines 1a and 1b count months "after the close of the tax year" (irs-8838p-form-2025::sec::line-1a::b01, line-1b::b01). The engine prepares a calendar-year Form 1040, so every "tax year ended" box prints 12, 31 and the year. A fiscal-year individual is out of scope. Dollars: none.
2. **The gain deferral part of line 1a prints on each year's form.** How To File says to attach the form "for the tax year in which the gain deferral contribution is made and annually as required under Regulations section 1.721(c)-6(b)(5)" (how-to-file::b01). A later year's form (for the allocation part) still prints the contribution's tax year and its 96-month date. The text does not say whether a later form repeats it. Default: it repeats, because line 1a names both parts for "the contribution described on line 5". Dollars: none.
3. **The partnership's three years end in three calendar years.** The engine finds the partnership year that includes the contribution from the stated year end (MM-DD), then adds one year twice. A short partnership year (a termination, a change of year) or a 52-53 week year is not modeled; February 29 is not taken as a year end. Default: the stated year end holds for all three years. Dollars: none.
4. **The five-year window of line 1b is stated, not checked.** Line 1b applies to a contribution "made within five partnership tax years following the partnership tax year that includes a gain deferral contribution" (line-1b::b01). The engine does not know the earlier gain deferral contribution unless it is on this return. A property with `gainDeferralMethod: false` is recorded only when the window holds. Cade asks it. Dollars: none.
5. **One contribution with both kinds of property.** Line 5 says "For each section 721(c) property, indicate whether the gain deferral method is being applied" (line-5::b01), so one contribution can hold both. Such a form prints line 1a and line 1b. Whether a recognized-gain property contributed in the same partnership year as the gain deferral property is "within five partnership tax years following" that year is not settled; the engine trusts the stated answer (item 4). Dollars: none.
6. **Line 5a prints MM/DD/YYYY.** The form gives no format for the date of contribution. Dollars: none.
7. **Line 5b and 5c have one or two rows and no statement.** The engine lays line 5b's text over its two rows (64 and 98 characters at the widget's 8-point font) and line 5c's over one row (98 characters). A longer text is `unsupported`: the engine writes no attached statement. Dollars: none.
8. **The identifying number is the first SSN on the return.** "The identifying number of an individual is the social security number" (specific-instructions::b01). On a joint return the taxpayer's SSN goes in this box and the spouse's in the next one (face-page-1::b01). Dollars: none.
9. **The signature block has no fields.** The blank PDF has no widget for a signature or a date. The joint-return rule ("both husband and wife must sign", line-5c::b01) is on paper only. Dollars: none.

## Forms that come later

The regulation also asks a gain deferral contribution for information on Form 8865: Schedule A-1, Schedule A-2, Schedule G (Statement of Application of the Gain Deferral Method Under Section 721(c)), Schedule H (Acceleration Events and Exceptions Reporting), and Schedule O (cfr-26-2025::sec::s1.721(c)-6::b-2-i, b-2-v). These are foreign entity forms. The engine has none of them yet, and Form 8838-P reads none.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header (names, SSNs, address) | Stated rule (specific-instructions::b01, the form face) |
| Line 1a, gain deferral dates | Stated rule (line-1a::b01; regulation b-5-i) |
| Line 1a, allocation dates | Own reading of two texts (DECISIONS.md 8838-p-1) |
| Line 1b dates | Stated rule (line-1b::b01; regulation b-5-iii) |
| Line 5a, 5b, 5c | Stated answers; the layout is own reading (items 6, 7) |
| Who files, copies | Stated rule (who-must-file::b01, how-to-file::b01), with items 2 and 4 |

No published example with dates exists for this form, in its instructions or elsewhere in the corpus.
