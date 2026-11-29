# Form 8997 — open questions

The 2025 form and its instructions are one document, `irs-8997-form-2025`. Block ids below are in it unless another document is named.

## Two texts conflict

Each is decided, with a `DECISION` comment in `lines.ts` and a row in `docs/rule-decisions.md`.

- **Part III line 2 and the basis adjustment rows (8997-1).** The instructions put the 5-year or 7-year basis increase in column (e) or (f), and line 2 totals those columns (`part-iii::b02`, `face-part-iii::b01`); the column heading says "gain now included in taxable income". Decided: line 2 adds the rows; the Form 8949 code Y amount leaves them out.
- **An interest received in a noninclusion transfer (code F), in Part II (8997-2).** Part II's own rule names the case (`part-ii::b01`); the part's purpose names gains the taxpayer deferred. Decided: a Part II row with the gain the interest carries, and no code Z amount. The blind fill left Part II blank ($6,000 in its case 9); the tax does not change.
- **A gain of 2024 invested in 2025 (8997-3).** The face puts it in Part I, "Deferrals Prior to Beginning of Tax Year" (`face-part-i::b01`); the Part I instructions name investments "held at the beginning of the current tax year" (`part-i::b01`). Decided: Part I, from the fact's `gainYear`. The deferral and its code Z row belong to the 2024 return.

## Should we do this now

- **Form 8949 does not print the code Z, Y and O rows.** Done in part: Schedule D lines 3 and 10, column (g), take the code Y inclusions less the code Z deferrals from the same facts as Parts II and III, so column (h), lines 7, 15 and 16 and Form 1040 line 7a are right. Form 8949's column (g) total names the rows it does not print. Not done now: the rows themselves (see the proposal below).
- **A code Y row in box F, the sale in box D.** The instructions put the inclusion on the row of the sale of the fund interest, in box C, I, F or L (`irs-8949-inst-2025::sec::how-to-report-gain-previously-deferred-in-a::b01`). When a Form 1099-B reports the sale, the engine prints it as a trade in its own box, and the inclusion goes on Schedule D line 10. Not now: line 15 is the same either way; it needs the Form 8949 rows.
- **A section 1231 gain (code B).** Done: a code B deferral or inclusion makes Form 4797's summary a gap (line 7 and on) and Schedule D line 11 a gap, because it is a Form 4797 line 2 row that the engine does not print (`irs-4797-inst-2025::sec::deferral-of-gain-invested-in-a-qualified::b02`, `b03`). Its code O and Z or Y rows on Form 8949 cancel, so line 10 leaves it out. A code B inclusion with no other Form 4797 sale does not make Form 4797 file; Schedule D line 11 still names the gap.
- **A deferral or inclusion with no trade.** Done: a Form 8997 fact with a code Z or Y amount makes Form 8949 and Schedule D file (`reportableSalesFallbacks`), so a distribution that includes deferred gain reaches Form 1040 line 7a.
- **The year-end deferred gain after an event is stated.** Part IV asks for the gain held at the end of the year (`part-iv::b01`) and gives no arithmetic; after a partial sale the remaining gain is not the start less the included gain (26 U.S.C. 1400Z-2(b)(2)(A)). Not now: the row waits for `qof_investment.<slug>.deferred_gain_at_year_end`; no tax line reads Part IV.
- **Part III column (d) on an inclusion row.** The instructions say to "complete column (d)" (`part-iii::b01`) and name only codes F, G and H for Part III. Done: the investment's own origin code (A to F), blank when it has none. No dollars.
- **One row for a 7-year basis increase, or two.** "enter 'Adjustment to basis 5-year,' or enter 'Adjustment to basis 7-year'" (`part-iii::b02`). Done: one row per event, with the code of the period stated. No dollars.
- **The treaty questions.** A Form 1040 filer "is not a foreign eligible taxpayer" (`part-ii::b03`). Done: No checked, the waiver question blank. No dollars.
- **"Formerly" in Part IV.** Done: column (c) prints "Formerly <EIN>; <description>" (`part-iv::b01`). The instructions do not say how long "Formerly" stays. No dollars.
- **Schedule D's question with no Form 8997 fact.** Done: an explicit decision that Form 8997 does not file answers No; with no fact and no decision the line stays unsupported, as before (`irs-1040sd-inst-2025::sec::disposal-of-qof::b01`).
- **The program's dates.** Deferred gain is included at a sale or on December 31, 2026, whichever is earlier (`irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b02`); no election for a sale after December 31, 2026 (26 U.S.C. 1400Z-2(a)(2)(B)). Done: a `gainYear` of 2025 or earlier, and an investment in the gain's year or the next. The engine does not check the 180 days to the day. No dollars on a 2025 return.
- **More than five rows.** Line 1 of each part is the total of the continuation sheet (`part-iv::b02`). Done: rows after the fifth add on line 1 and line 2. Not now: the continuation sheet itself is not printed.
- **Rounding of the totals.** No rounding rule in either set of instructions. Done: the Form 1040 rule, cents kept while adding and the total rounded. $1 at most per column.
- **Code Y for a distribution and for a fund that stops being a QOF.** The Form 8949 instructions name an investment "sold or exchanged" (`irs-8949-inst-2025::sec::how-to-report-gain-previously-deferred-in-a::b01`); Part III line 2 says "See instructions for reporting on Form 8949" (`face-part-iii::b01`). Done: every Part III event with an included gain gives the code Y amount. The blind fill did the same.

## Pattern change

- **Form 8949 rows that no trade gives.** Before: Form 8949 prints one row per 1099-B trade, and Schedule D column (g) of lines 3 and 10 takes the QOF amounts straight from Form 8997. After: Form 8949's copy plan takes extra rows (codes Z, Y and O) from Form 8997's `form8949` and `section1231` amounts, its box totals carry column (g), and Schedule D reads column (g) from Form 8949 like the other columns.
- **Form 4797 line 2 rows from Form 8997.** Before: a section 1231 deferral or inclusion makes Form 4797 line 7 and on a gap. After: Form 4797 line 2 prints a "QOF investment to Form 8949" row and a "QOF inclusion from section 1231 gains" row from Form 8997's `section1231` amounts, and line 7 computes.

## Statute against the instructions

- Part III line 2 adds the basis adjustment rows (`face-part-iii::b01`, `part-iii::b02`). 26 U.S.C. 1400Z-2(b)(2)(A) and (B)(iii)-(iv) (`usc-26-2025::sec::s1400z-2::b-2-A`, `b-2-B`): the gain included is the deferred gain less the basis, so a basis increase is not included gain. See row 8997-1 of `docs/rule-decisions.md`.

## Second opinions

- **Blind fill (14 cases, 2026-11-28).** One dollar difference: case 9, Part II line 2 column (f), an interest received in a noninclusion transfer (8997-2). The engine keeps its reading. The other 43 differences are a blank against 0 on the Form 8949 code Z and Y totals, where the blind fill wrote 0 for no rows.
- **PolicyEngine-US 2.154.4 (commit 8769cc7).** It does not model qualified opportunity funds: no variable or parameter in `variables/gov/irs` or `parameters/gov/irs` names a QOF, an opportunity zone deferral or section 1400Z-2. Nothing to compare.
- **IRS Direct File.** The repository names no checkout of its tax logic. Not compared.

## Proposals for a discussion

- **Form 8949 column (g) and rows that no trade gives**, and **Form 4797 line 2 rows**: see "Pattern change". Each changes the structure of another form, so each needs its own pull request.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header: name, TIN | stated rule (`specific-instructions::b01`) |
| Parts I, II, IV rows: columns (a) to (f) | stated rule (`part-i::b01`, `part-ii::b01`, `part-iv::b01`) |
| Part I or Part II by the gain's year | decision (8997-3) |
| Part II: a section 1231 deferral, code B, column (f) | published example with numbers ($75,000, Form 4797 instructions) |
| Part III rows: events | stated rule (`part-iii::b01`); the $75,000 inclusion example |
| Part III basis adjustment rows (G, H) | stated rule; line 2 is a decision (8997-1) |
| Part IV after an event | own reading: a stated amount |
| Lines 1 and 2 of each part | stated rule (`part-iv::b02`) |
| Treaty questions | stated rule (`part-ii::b03`) |
| Part III box | stated rule (`part-iii::b02`) |
| Schedule D QOF question | stated rule (`irs-1040sd-inst-2025::sec::disposal-of-qof::b01`) |
| Schedule D lines 3 and 10, column (g) | stated rule (`irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b02`; `how-to-report-gain-previously-deferred-in-a::b01`) |
| Form 8949 code Z, Y and O rows | unsupported: Form 8949's column (g) total names them |
| Form 4797 line 2 QOF rows (code B) | unsupported: Form 4797 summary and Schedule D line 11 name them |
