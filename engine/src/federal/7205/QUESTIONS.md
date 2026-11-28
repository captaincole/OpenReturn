# Form 7205: open questions

Form 7205 (Rev. December 2023) with the December 2025 instructions (`irs-7205-inst-2025`), tax year 2025. Each item says what the engine does and whether it changes dollars.

## Doubts

1. **Column 2(a) keeps cents.** The worksheet: "Divide line 1 by line 2. Enter this amount on Form 7205, line 2, column (a)" (`part-ii-computation-of-energy::b01`). No rounding rule. The engine rounds to cents, like the other per-square-foot columns. Changes dollars: yes, a little. $10,000 over 30,000 sq ft is $0.33, and column 2(f) on 30,000 sq ft moves by up to $150.
2. **Column 2(b) is never below 0.** The form says "Subtract column 2(a) from the maximum amount allowed". Prior deductions above the maximum would print a negative amount. The engine prints 0: "Once the limit is reached, no further section 179D deductions may be taken" (`part-i-building-and-eep-information::b04`). Changes dollars: no; column 2(h) is 0 either way.
3. **Worksheet line 2a rounds half up.** "rounded to two decimal places (for example, 26.22% enter as '0.26')" (`part-iv-designer-allocation::b01`). The engine rounds 26.50% to 0.27. Changes dollars: yes, 2 cents (12 cents with the increased amount) per square foot at an exact half.
4. **Column 1(c) prints with no percent sign.** The widget holds five characters, so "41.37" fits and "41.37%" does not. Changes dollars: no.
5. **Column 1(c) for EEBRP is a percentage.** The instructions call the EUI reduction "expressed as energy per square foot per year" (`part-i-building-and-eep-information::b01`), but the worksheet takes "the percentage from Part I, line 1(c)". The fact holds the percentage reduction of energy use intensity. Changes dollars: no.
6. **Column 2(g) is a stated amount.** The taxpayer states the cost of the EEP (an allocated share for a partial owner, `part-ii-computation-of-energy::b03`). For EEBRP, see the law note below. Changes dollars: no.
7. **The termination date does not apply in 2025.** "terminated ... for property the construction of which begins after June 30, 2026" (`what-s-new::b01`). Property placed in service in 2025 began construction before that date, so no fact asks it. Changes dollars: no.
8. **Schedule E line 19 lists the deduction by name.** With other stated line 19 expenses, the description joins both ("Repairs reserve; Energy efficient commercial buildings deduction (Form 7205)"). A stated amount with no description leaves the description blank, as before. Changes dollars: no.
9. **The increased amount box is one stated answer.** Column 1(d) is met by installation begun before January 29, 2023, or by the wage and apprenticeship rules (`part-i-building-and-eep-information::b02`). The statement and the records stay with the taxpayer. Changes dollars: no.
10. **The 25% test comes before the rounding.** Worksheet line 2a: "If the percentage is less than 25%, STOP ... If the percentage is 25% or greater, enter the percentage as a decimal, rounded to two decimal places" (`part-iv-designer-allocation::b01`). The engine tests the stated percentage, so 24.80% claims nothing; rounding first would give 0.25 and $0.58 a square foot. The blind fill read it the same way. Changes dollars: yes, at a percentage from 24.50% to 24.99%.
11. **Column 1(h) uses the whole building; column 2(h) takes the share.** Column 1(h) multiplies column 1(f) by column 1(g) (`irs-7205-face-2025::sec::face-part-i::b01`), and column 2(h) allocates the deduction among owners (`part-ii-computation-of-energy::b03`). The engine applies the share once, at 2(h). The blind fill did the same. Changes dollars: yes, if the share were applied twice.
12. **The prior-years window is in the stated amount.** Column 2(a) counts deductions "claimed for the building in the prior 3 (or 4, if applicable) tax years", by the taxpayer and others, previous owners included; "Use a 4-tax-year period if the deduction is allowable to the designer" (`part-ii-computation-of-energy::b01`). The fact holds the dollars the taxpayer states for that window; the engine does not pick the years. For a 2025 return, a 2023 deduction counts (2022 to 2024). Changes dollars: yes, when the stated amount is wrong.

## Statute and instructions (for docs/law-findings.md)

- **Column 2(g) for EEBRP.** The form: "Cost of EEP placed in service during the tax year" (`irs-7205-face-2025::sec::face-part-ii::b01`). The statute: "the aggregate adjusted basis (determined after taking into account all adjustments with respect to such taxable year other than the reduction under subsection (e)) of energy efficient building retrofit property" (`usc-26-2025::sec::s179d::f-1`). The engine uses the stated column 2(g) amount.
- **Rounding the percentage.** The worksheet rounds to two decimals (`part-iv-designer-allocation::b01`). The statute: "$0.02 for each percentage point by which the total annual energy and power costs ... are certified to be reduced by a percentage greater than 25 percent" (`usc-26-2025::sec::s179d::b-2`), which can be read as whole points only. The engine follows the worksheet.

## Decided by the author

- EEBRP is claimed in the year of its final certification (`figures.ts`, `DECISION (2026-11-28, by the author)`; `docs/rule-decisions.md`).

## Gaps (unsupported, with a reason)

- Both statuses on one return, or more than four buildings: header boxes and line 3; the activities' lines.
- EECBP placed in service outside 2025; EEBRP whose certification is not in 2025 and more than one year after it was placed in service: column 2(k) and line 3.
- A row whose business or rental is not on the return: line 3.
- An owner's EECBP row with no named 2025 asset, an asset cost below the deduction, or a business that also states line 27a: Schedule C lines 13, 27a, 28 to 31 or Schedule E lines 18 to 21, and Form 4562 line 22.
- California: Schedule CA (540) lines 3 and 5 when the deduction is on a business or a rental ("Section 179D ... shall not apply", `ca-rtc-2025::sec::s17257.2::text`).

## Proposals for a discussion

- **California add-back.** California does not allow section 179D. A full rule needs two pieces: Schedule CA line 3 or 5 column C adds the federal deduction back, and FTB 3885A depreciates the asset on its basis before the reduction (the asset's `californiaBasis`). No FTB instruction in the corpus names the line, so the engine keeps it a gap until a person picks the line.

## Second opinions

- Blind fill (2026-11-28, 15 cases, `.scratch/blind`): every dollar and per-foot amount matches the engine. The only differences are 12 blank-against-0 values: column 2(e) when column 2(c) is checked. The instructions say "skip column 2(e) and column 2(f)" (`part-ii-computation-of-energy::b02`); the blind fill left the box null, the engine writes it unchecked (0). Both print an empty box. The preparer's doubts that can change dollars are questions 10 to 12.
- PolicyEngine-US 2.154.4 (commit 8769cc75bc): it does not model section 179D. Its IRS variables and parameters have no energy efficient commercial building deduction, no rate per square foot and no basis reduction. Nothing to compare.
- IRS Direct File (issue #140): no checkout in this worktree. Not compared.

## Confidence

| Field group                             | Confidence                                                                                    |
| --------------------------------------- | --------------------------------------------------------------------------------------------- |
| Header (name, SSN, status boxes)        | stated rule                                                                                   |
| Part I columns (a) to (e), (g)          | stated rule (facts as stated)                                                                 |
| Column 1(f) worksheet                   | published example with numbers (instructions' amounts; CRS case)                              |
| Column 1(h)                             | stated rule                                                                                   |
| Columns 2(a), 2(b)                      | stated rule; own reading on cents and the floor at 0                                          |
| Columns 2(c) to 2(k), line 3            | stated rule                                                                                   |
| Parts III and IV                        | stated rule (facts as stated)                                                                 |
| Schedule C line 27a, Schedule E line 19 | stated rule (`line-27a::b01`, `line-19::b01`)                                                 |
| Basis reduction on Form 4562            | stated rule (`who-is-claiming-the-deduction::b02`, `irs-4562-inst-2025::sec::section-b::b09`) |
| EEBRP claim year                        | own reading (decision)                                                                        |
| California                              | unsupported                                                                                   |
