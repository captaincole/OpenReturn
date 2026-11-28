# Form 8997 — open questions

The 2025 form and its instructions are one document, `irs-8997-form-2025`. Block ids below are in it unless another document is named.

## Doubts

- **Form 8949 does not take the deferral or the inclusion yet.** The instructions put each deferral on its own Form 8949 row with code Z and a negative amount in column (g), and each inclusion on a row with code Y (`irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b01`, `b02`; `how-to-report-gain-previously-deferred-in-a::b01`). The engine's Form 8949 has no column (g) and prints rows only from 1099-B trades. Default: Form 8997 holds both amounts (`form8949` in `lines.ts`), and Schedule D line 3 (short-term) or line 10 (long-term), column (h), is unsupported with the amounts in its reason. Schedule D lines 7, 15 and 16 still add the other lines, so they leave out the deferral and the inclusion. Changes dollars: yes, the capital gain, by the deferral less the inclusion.
- **A section 1231 gain (code B) also needs Form 4797.** The deferral goes on Form 4797 line 2 and on Form 8949 with code O and code Z (`irs-4797-inst-2025::sec::deferral-of-gain-invested-in-a-qualified::b02`; `irs-8949-inst-2025::sec::how-to-report-eligible-gains-from-section-1231::b01`). Default: the Schedule D gap names it; Form 4797 does not change. Changes dollars: yes, as above.
- **The year-end deferred gain after an event is stated.** Part IV asks for the gain held at the end of the year (`part-iv::b01`) and gives no arithmetic. After a partial sale the remaining gain is not the start less the included gain: the included gain is limited by fair market value and lowered by a basis increase (26 U.S.C. 1400Z-2(b)(2)(A)). Default: with no event the row carries the start amount; after an event the row waits for `qof_investment.<slug>.deferred_gain_at_year_end`. Changes dollars: no (the form reports; no tax line reads Part IV).
- **Part III column (d) on an inclusion row.** The instructions say to "complete column (d)" (`part-iii::b01`) and name only codes F, G and H for Part III. Default: the investment's own origin code (A to F), blank when it has none. Changes dollars: no.
- **One row for a 7-year basis increase, or two.** The instructions say "enter 'Adjustment to basis 5-year,' or enter 'Adjustment to basis 7-year'" (`part-iii::b02`). Default: one row per event, with the stated amount and the code of the period stated. A 7-year row holds the whole increase the taxpayer states. Changes dollars: no (line 2 total is the same either way).
- **The treaty questions.** "A citizen or resident alien of the United States who is required to file Form 1040 or 1040-SR is not a foreign eligible taxpayer" (`part-ii::b03`). The engine prepares Form 1040 only. Default: No is checked whenever the form files, and the waiver question stays blank, as "No. Skip the next question" says (`face-part-ii::b02`). Changes dollars: no.
- **"Formerly" in Part IV.** "Enter in column (c) the word 'Formerly' and the earlier QOF's EIN" (`part-iv::b01`). Default: column (c) prints "Formerly <EIN>; <description>", and Parts I to III print the current fund's EIN. The instructions do not say how long "Formerly" stays. Changes dollars: no.
- **Schedule D's question with no Form 8997 fact.** "If you disposed of any investment in a QOF during the tax year, check the box" (`irs-1040sd-inst-2025::sec::disposal-of-qof::b01`). Default: an explicit decision that Form 8997 does not file answers No; with no fact and no decision the line stays unsupported, as before. Changes dollars: no.
- **The program's dates.** Deferred gain is included at a sale or on December 31, 2026, whichever is earlier (`irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b02`). The 2025 form still has Part II, so a 2025 investment defers gain. The engine checks no 180-day window and no other date of the program. Changes dollars: no.
- **More than five rows.** Line 1 of each part is the total of the continuation sheet (`part-iv::b02`). Default: rows after the fifth are added on line 1 and line 2; the engine does not print the continuation sheet itself. Changes dollars: no.
- **An interest received in a noninclusion transfer (code F), in Part II or not.** Part II's rule names the case: "If you acquired the QOF investment during the tax year in a transaction that was ... not an inclusion event ... Enter in column (d) special gain code 'F.'" (`part-ii::b01`). The same block opens "Complete Part II to report your capital gains for the current tax year that were deferred by investing in a QOF". The blind fill left Part II blank for such an interest and put the amount in Part IV only. Default: a Part II row with the gain the interest carries, and no Form 8949 code Z amount (A167 in `docs/rule-decisions.md`). Changes dollars: Part II line 2 only ($6,000 in the blind case), not the tax.
- **Rounding of the totals.** The Form 8997 and Form 8949 instructions give no rounding rule. Default: the Form 1040 rule, cents kept while adding and the total rounded ($1,234.40 + $2,000.30 = $3,235, not $3,234 from rounded rows). The blind fill did the same. Changes dollars: $1 at most per column.
- **Code Y for a distribution and for a fund that stops being a QOF.** The Form 8949 instructions name a gain "previously deferred" that is included because the investment was "sold or exchanged" (`irs-8949-inst-2025::sec::how-to-report-gain-previously-deferred-in-a::b01`); Part III line 2 says "See instructions for reporting on Form 8949" (`face-part-iii::b01`). Default: every Part III event with an included gain gives the code Y amount, the distribution and the loss of QOF status among them. The blind fill did the same. Changes dollars: yes, the capital gain, through the Schedule D gap.

## Statute against the instructions

- Part III line 2 adds the basis adjustment rows (`face-part-iii::b01`, `part-iii::b02`). 26 U.S.C. 1400Z-2(b)(2)(A) and (B)(iii)-(iv) (`usc-26-2025::sec::s1400z-2::b-2-A`, `b-2-B`): the gain included is the deferred gain less the basis, so a basis increase is not included gain. See row A166 of `docs/rule-decisions.md`.

## Second opinions

- **Blind fill (14 cases, 2026-11-28).** One dollar difference: case 9, Part II line 2 column (f), an interest received in a noninclusion transfer (doubt above, A167). The engine keeps its reading. The other 43 differences are a blank against 0 on the Form 8949 code Z and Y totals, where the blind fill wrote 0 for no rows.
- **PolicyEngine-US 2.154.4 (commit 8769cc7).** It does not model qualified opportunity funds: no variable or parameter in `variables/gov/irs` or `parameters/gov/irs` names a QOF, an opportunity zone deferral or section 1400Z-2. Nothing to compare.
- **IRS Direct File.** The repository names no checkout of its tax logic. Not compared.

## Proposals for a discussion

- **Form 8949 column (g) and rows that no trade gives.** Before: Form 8949 prints one row per 1099-B trade, and column (g) is unsupported. After: Form 8949's copy plan takes extra rows (code Z, Y and O) from Form 8997's `form8949` amounts, the box totals carry column (g), and Schedule D lines 1b to 10 add column (g). This changes the structure of Form 8949 and Schedule D, so it needs its own pull request.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header: name, TIN | stated rule (`specific-instructions::b01`) |
| Parts I, II, IV rows: columns (a) to (f) | stated rule (`part-i::b01`, `part-ii::b01`, `part-iv::b01`) |
| Part II: a section 1231 deferral, code B, column (f) | published example with numbers ($75,000, Form 4797 instructions) |
| Part III rows: events | stated rule (`part-iii::b01`); the $75,000 inclusion example |
| Part III basis adjustment rows (G, H) | stated rule; line 2 is a decision (A166) |
| Part IV after an event | own reading: a stated amount |
| Lines 1 and 2 of each part | stated rule (`part-iv::b02`) |
| Treaty questions | stated rule (`part-ii::b03`) |
| Part III box | stated rule (`part-iii::b02`) |
| Schedule D QOF question | stated rule (`irs-1040sd-inst-2025::sec::disposal-of-qof::b01`) |
| Form 8949 code Z and Y rows | unsupported: Schedule D lines 3 and 10 name the gap |
