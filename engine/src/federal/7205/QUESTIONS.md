# Form 7205: open questions

Form 7205 (Rev. December 2023) with the December 2025 instructions (`irs-7205-inst-2025`), tax year 2025. Each item says what the engine does and whether it changes dollars.

## Two texts conflict

1. **EEBRP is claimed in the year of its final certification.** The form's purpose names property "placed in service during the tax year" (`general-instructions::b01`); the certification must be dated "more than 1 year after the date the retrofit property is placed in service" (`general-information::b02`). The engine follows the second text (`figures.ts`, `DECISION (2026-11-28, by the author)`; `docs/rule-decisions.md` A185).
2. **Column 2(g) for EEBRP (statute and instructions, for `docs/law-findings.md`).** The form: "Cost of EEP placed in service during the tax year" (`irs-7205-face-2025::sec::face-part-ii::b01`). The statute: "the aggregate adjusted basis (determined after taking into account all adjustments with respect to such taxable year other than the reduction under subsection (e)) of energy efficient building retrofit property" (`usc-26-2025::sec::s179d::f-1`). The instructions decide: the engine uses the stated column 2(g) amount.
3. **Rounding the percentage (statute and instructions, for `docs/law-findings.md`).** The worksheet rounds to two decimals (`part-iv-designer-allocation::b01`). The statute: "$0.02 for each percentage point by which the total annual energy and power costs ... are certified to be reduced by a percentage greater than 25 percent" (`usc-26-2025::sec::s179d::b-2`), which can be read as whole points only. The instructions decide: the engine follows the worksheet.

## Should we do this now

Each doubt below has no conflicting text. The engine already does what it says (done), unless it says why not.

1. **Column 2(a) keeps cents.** Done. The worksheet: "Divide line 1 by line 2. Enter this amount on Form 7205, line 2, column (a)" (`part-ii-computation-of-energy::b01`). No rounding rule. The engine rounds to cents, like the other per-square-foot columns. Changes dollars: yes, a little. $10,000 over 30,000 sq ft is $0.33, and column 2(f) on 30,000 sq ft moves by up to $150.
2. **Column 2(b) is never below 0.** Done. The form says "Subtract column 2(a) from the maximum amount allowed". Prior deductions above the maximum would print a negative amount. The engine prints 0: "Once the limit is reached, no further section 179D deductions may be taken" (`part-i-building-and-eep-information::b04`). Changes dollars: no; column 2(h) is 0 either way.
3. **Worksheet line 2a rounds half up.** Done. "rounded to two decimal places (for example, 26.22% enter as '0.26')" (`part-iv-designer-allocation::b01`). The engine rounds 26.50% to 0.27. Changes dollars: yes, 2 cents (12 cents with the increased amount) per square foot at an exact half.
4. **Column 1(c) prints with no percent sign.** Done. The widget holds five characters, so "41.37" fits and "41.37%" does not. Changes dollars: no.
5. **Column 1(c) for EEBRP is a percentage.** Done. Column 1(c) asks for "the appropriate percentage", and for EEBRP the "Energy use intensity (EUI) reduction ... expressed as energy per square foot per year" (`part-i-building-and-eep-information::b01`); the worksheet takes "the percentage from Part I, line 1(c)". The fact holds the percentage reduction of energy use intensity. Changes dollars: no.
6. **Column 2(g) is a stated amount.** Done. The taxpayer states the cost of the EEP (an allocated share for a partial owner, `part-ii-computation-of-energy::b03`). Changes dollars: no.
7. **The termination date does not apply in 2025.** Done. "terminated ... for property the construction of which begins after June 30, 2026" (`what-s-new::b01`). Property placed in service in 2025 began construction before that date, so no fact asks it. Changes dollars: no.
8. **Schedule E line 19 lists the deduction by name.** Done. With other stated line 19 expenses, the description joins both ("Repairs reserve; Energy efficient commercial buildings deduction (Form 7205)"). A stated amount with no description leaves the description blank, as before. Changes dollars: no.
9. **The increased amount box is one stated answer.** Done. Column 1(d) is met by installation begun before January 29, 2023, or by the wage and apprenticeship rules (`part-i-building-and-eep-information::b02`). The statement and the records stay with the taxpayer. Changes dollars: no.
10. **The 25% test comes before the rounding.** Done. Worksheet line 2a: "If the percentage is less than 25%, STOP ... If the percentage is 25% or greater, enter the percentage as a decimal, rounded to two decimal places" (`part-iv-designer-allocation::b01`). The engine tests the stated percentage, so 24.80% claims nothing; rounding first would give 0.25 and $0.58 a square foot. The blind fill read it the same way. Changes dollars: yes, at a percentage from 24.50% to 24.99%.
11. **Column 1(h) uses the whole building; column 2(h) takes the share.** Done. Column 1(h) multiplies column 1(f) by column 1(g) (`irs-7205-face-2025::sec::face-part-i::b01`), and column 2(h) allocates the deduction among owners (`part-ii-computation-of-energy::b03`). The engine applies the share once, at 2(h). The blind fill did the same. Changes dollars: yes, if the share were applied twice.
12. **The prior-years window is in the stated amount.** Done. Column 2(a) counts deductions "claimed for the building in the prior 3 (or 4, if applicable) tax years", by the taxpayer and others, previous owners included; "Use a 4-tax-year period if the deduction is allowable to the designer" (`part-ii-computation-of-energy::b01`). The fact holds the dollars the taxpayer states for that window; the engine does not pick the years. For a 2025 return, a 2023 deduction counts (2022 to 2024). Changes dollars: yes, when the stated amount is wrong.
13. **More than four buildings file more forms.** Done. "complete and attach as many Forms 7205 as needed to list the properties. However, complete Part II, line 3 ... on only one Form 7205" (`specific-instructions::b01`, `line-3::b01`). Each copy prints four rows; the first copy's line 3 holds the total of all rows, and the other copies leave it blank. Changes dollars: no.
14. **The decision false with building facts is a gap.** Done. The taxpayer "must file Form 7205 to claim the deduction" (`who-must-file::b01`), so `decisions.scope.must_file_7205` = false claims none. The activities place the deduction from the facts alone, so with the decision false the lines of each activity a building fact names are unsupported (`declined.ts`): Schedule C lines 13, 27a and 28 to 31, Schedule E lines 18 to 21, and Form 4562 line 22. Forms 8826, 8908 and 8941 treat the same conflict the same way. Schedule SE, Form 8995 and the other readers of the business facts still see the deduction, but Form 1040 waits on the blocked lines, so the return does not complete. Changes dollars: no; it stops a return that would take the deduction without the form.
15. **California's add-back.** Not now. California does not allow section 179D ("Section 179D ... shall not apply", `ca-rtc-2025::sec::s17257.2::text`), and no FTB instruction in the corpus names the Schedule CA line. Schedule CA (540) line 3, and line 5 when FTB 3801 does not file, stay a gap; see the proposal below. A rental on FTB 3801 adds the deduction back in its worksheet's column (e), and Schedule CA line 5 takes that amount (3801-F6, 2026-12-11).
16. **Column 1(d) needs Form 7220 unless the installation began before January 29, 2023.** Done (`form7220.ts`). "If you're claiming the increased credit or deduction amounts and satisfy the BOC or the One Megawatt exception, you're not required to file Form 7220" (`irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01`); column 1(d) is met by an installation begun before that day (`part-i-building-and-eep-information::b02`). Section 179D has no One Megawatt exception. The building fact has a new optional field, `installationBegan`. With no date, a property placed in service before January 29, 2023 began before it too and needs no Form 7220; a row placed in service from that day waits on its own building fact for the date, and then waits for its Form 7220 (`pwa.facility.<slug>`) only when the installation began on or after January 29, 2023. Changes dollars: no; it decides only whether the row waits.
17. **A row that waits for its Form 7220 places nothing.** Done. The row is left out of the form, as a malformed fact is, line 3 waits, and the form lists the fact it waits for; its Schedule C or Schedule E takes no deduction from it until the Form 7220 is stated. A row whose Form 7220 does not file (`decisions.scope.must_file_7220` = false) or checks another form on line 6 is a gap on column 2(k), line 3 and its activity's lines. No yearly Form 7220: the deduction is claimed once, and section 179D has no rule for alteration or repair (DECISION 7220-2). Changes dollars: no.

## Pattern change

None. Every rule above uses the existing facts, the existing gap marker on an activity (`section179dGap`) and the existing copies mechanism.

## Gaps (unsupported, with a reason)

- Both statuses on one return: header boxes and line 3; the activities' lines.
- EECBP placed in service outside 2025; EEBRP whose certification is not in 2025 and more than one year after it was placed in service: column 2(k) and line 3.
- A row whose business or rental is not on the return: line 3.
- An owner's EECBP row with no named 2025 asset, an asset cost below the deduction, or a business that also states line 27a: Schedule C lines 13, 27a, 28 to 31 or Schedule E lines 18 to 21, and Form 4562 line 22.
- The decision `decisions.scope.must_file_7205` = false with a building fact the return claims: the same activity lines (item 14 above).
- A row that claims the increased amount whose Form 7220 does not file, or checks another form on line 6: column 2(k), line 3 and the same activity lines (item 17 above).
- California: Schedule CA (540) line 3 when the deduction is on a business, and line 5 when it is on a rental and FTB 3801 does not file.

## Proposals for a discussion

- **California add-back.** California does not allow section 179D. A full rule needs two pieces: Schedule CA line 3 or 5 column C adds the federal deduction back, and FTB 3885A depreciates the asset on its basis before the reduction (the asset's `californiaBasis`). No FTB instruction in the corpus names the line, so the engine keeps it a gap until a person picks the line.
- **The facts layer reads no must-file decision.** `facts/kinds/activitiesOnReturn.ts` lowers expenses and asset costs for Forms 7205, 8826, 8908 and 8941 from the facts alone, so a must-file decision of false can only be a gap on the lines that read them. Passing the decisions to `businessesOnReturn` and `rentalsOnReturn` (41 callers) would let a decision of false simply drop the deduction, on every form at once.

## Second opinions

- Blind fill (2026-11-28, 15 cases, `.scratch/blind`): every dollar and per-foot amount matches the engine. The only differences are 12 blank-against-0 values: column 2(e) when column 2(c) is checked. The instructions say "skip column 2(e) and column 2(f)" (`part-ii-computation-of-energy::b02`); the blind fill left the box null, the engine writes it unchecked (0). Both print an empty box. The preparer's doubts that can change dollars are items 10 to 12 above.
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
| Copies past four rows                   | stated rule (`specific-instructions::b01`, `line-3::b01`)                                     |
| California                              | unsupported                                                                                   |
