# Form 8933 — open questions

The instructions print no example with numbers. The only published example is Regulations section 1.45Q-5(g)(6) (recapture), a unit test of Schedule D.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in `docs/rule-decisions.md`.

1. **A162: 2023 equipment takes $17 and $12.** The line 28c instructions say "after 2023"; the form and the general instructions say "after 2022". `rates.ts`.
2. **A163: Schedule D line 9E is line 5 less line 9D(c).** The face's order gives zero or less every time. `recapture.ts`.
3. **A164: the section 45Q(b)(3) election after 2022.** Line 28a applies the $28.43 and $14.21 rates with no date limit (`irs-8933-inst-2025::sec::line-28a::b01`). Schedule E line 16 offers the election only with box 15a, 15b or 15c, equipment from 2018 through 2022 (`irs-8933-sche-face-2025::sec::face-part-i::b04`). Each form follows its own text. `election.ts`.
4. **A165: Schedule E line 6 has no five-times amount.** Line 1e takes the elected tons off before line 1i multiplies by 5, while Schedule E line 6 gives the claimant tons times the base rate (`irs-8933-sche-face-2025::sec::face-part-ii::b02`). The engine follows the schedule's arithmetic. `election.ts`.

### Where the statute disagrees (for `docs/law-findings.md`)

- **DAC and the July 4, 2025 split.** The library's section 45Q(b)(1)(A) is the text after Public Law 119-21: "for any taxable year beginning in a calendar year after 2024 and before 2027, $17" (`usc-26-2025::sec::s45q::b-1-A`), and (b)(1)(B) substitutes "$36" for "$17" for a DAC facility (`::b-1-B`). The instructions keep $12 for injection and utilization by equipment placed in service before July 5, 2025, and $26 for DAC (`irs-8933-inst-2025::sec::how-to-figure-the-credit::b04`; the form, `irs-8933-face-2025::sec::face-part-i::b06`, gives DAC "$36 ... and $26" with no July 4 split). The effective dates are in the statutory notes, which the library does not hold. The engine follows the instructions.
- **A164.** Section 45Q(b)(3) lets the taxpayer elect the old rates for equipment "originally placed in service at a qualified facility on or after the date of the enactment of the Bipartisan Budget Act of 2018", with no end date (`usc-26-2025::sec::s45q::b-3`). Schedule E line 16 stops at 2022 (`irs-8933-sche-face-2025::sec::face-part-i::b04`).
- **A165.** Section 45Q(f)(3)(B)(i): with the election, "the credit under this section ... shall be allowable to the person that disposes of the qualified carbon oxide" (`usc-26-2025::sec::s45q::f-3-B`). Schedule E line 6 gives the claimant only the base rate (`irs-8933-sche-face-2025::sec::face-part-ii::b02`).

## Should we do this now

1. **Line 7 is line 24.** Done. Both ask the metric tons captured in the year (`irs-8933-face-2025::sec::face-part-i::b01`, `b05`), so one stated number prints on both.
2. **Equipment from before February 9, 2018.** Not now: the 2025 credit for it needs a split of the tons between old and new rates (`how-to-figure-the-credit::b05`, `b06`) that the form has no line for, so line 6 before that date is a named gap (`rates.ts`).
3. **Line 33 also covers the construction date.** Done. The five-times amount applies with construction before January 29, 2023, or with the wage requirements met, and the statement for "Yes" on line 33 asks the construction date for the first case (`increased-credit-amount-for-facilities::b02`). The engine answers Yes for either and No for a facility placed in service before 2023.
4. **The capture minimums.** Done. A facility that captures fewer than 1,000 tons (DAC), 18,750 (electricity generating) or 12,500 (other) is not a qualified facility (`how-to-figure-the-credit::b13`): its credit lines are gaps, unless line 15 (aggregation) is Yes or line 25a gives the annualized first-year amount. The 75% capture design capacity test of an electricity generating facility (`how-to-figure-the-credit::b13`; section 45Q(d)(2)(B)(ii)) is a stated answer of the facility fact (`meets75PercentCaptureDesignCapacity`), because no line of the form asks it: without it the facility's credit lines and a Schedule E it made wait, and the facility fact is listed again; false makes the credit lines a gap like a failed minimum (the instructions print no lines for a facility that does not qualify, though the statute allows it no credit). Not checked, and not now: older minimums for construction before the 2022 law change (the instructions print one set, and the effective dates are in the statutory notes the library does not hold).
5. **Qualified tons are the lesser of two measurements.** Not now: "presumed to be the lesser ... unless it can be established to the satisfaction of the IRS that the greater amount is the correct amount" (`specific-instructions::b01`) is a presumption the filer can rebut, so a cap or a gap would block a claim the IRS may accept. The engine follows the face: lines 1d, 2d and 3d are b + c.
6. **Part II boxes.** Done. Box 1 with a utilization path; box 2 on every facility copy; box 3 when the taxpayer stores, injects or utilizes any tons itself, or line 26 is Yes; box 4 with a Schedule E the taxpayer made; boxes 6 to 8 with the elections. The claimant copy checks boxes 3 and 5, and box 1 with a Schedule F.
7. **The claimant copy.** Done. Line 7 and its recapture go on a copy with no Part I ("If you're claiming the credit for a facility or equipment in Part III, you must complete Part I", `part-i::b01`). Form 3800 line 1x takes both copies.
8. **Rounding.** Done. Lines 1h, 2h, 3j and 7a to 7c column (iv) round to whole dollars; line 3h keeps three places; line 5a prints four places, and line 5b multiplies by it.
9. **Line 3g outside 0 to 1.** Done. "The DF is limited to the range between zero (0.00) and one (1.00)" (`line-3g::b01`).
10. **A DAC facility answers line 9.** Done. Line 9 is No and line 10 is Yes, then the form skips to line 16.
11. **Form 4255 line 2a carries line 10.** Done. Line 10 goes "in Form 4255, Part I, line 2a, column (h)" (`line-10::b01`), and Form 4255 takes it from its own stated line 2a fact. Form 8933 lists that fact as missing until its column (h) (the increase in tax plus the carryover reduction) is line 10's amount.
12. **A stated line 1x credit from a pass-through entity.** Done. It goes straight to Form 3800 line 1x (`general-instructions::b02`); a stated line 1x credit with no entity and no purchase is a gap, because Form 8933 figures the taxpayer's own credit.
13. **Schedule A lines 11 to 14 from the operator's table.** Not now: they "should agree with" the operator's Schedule B line 10 or Schedule C line 20, which is usually another person's schedule; the taxpayer states them.
14. **Not modeled, no rule needed for an individual.** Not now: the prohibited foreign entity rules (`what-s-new::b01`), the 75,000,000-ton certification (`application-of-section-45q-for-certain::b01`) and line 9 for partnerships and S corporations (`line-9::b01`) apply to entities.

## Pattern change

- **Form 4255 line 2a from line 10.** Before: Form 4255 takes the recapture of every other form from its own stated line fact (`otherRecapture`), and Form 8933 waits until that fact carries line 10. After: Form 4255 would read Form 8933 line 10 into line 2a column (h) itself, as it reads its own Part III, so the answer would hold only the earlier years' columns (a) to (f).

## Second opinions

- **PolicyEngine-US 2.154.3** (commit fa8c98f4, 2026-11-28): no model of section 45Q or Form 8933. A search of its IRS variables and parameters for "45q", "carbon oxide", "sequestration" and "8933" finds nothing. Its `general_business_credit` is a bare input with no formula.
- **IRS Direct File**: not reachable from this worktree, and its scope has no business credits.
- **Blind fill (2026-11-28)**: a blind preparer filled 14 cases from the blank form and the instructions. Every line matched the engine. Its doubts are A165, Should-we items 3 and 5, A163 and Schedule D items.

## Confidence

| Field group | Confidence |
| --- | --- |
| Part I Sections 1 to 4 | stated rule (each line prints its stated answer) |
| Part I line 33 | stated rule (Should-we item 3) |
| Part II | own reading (Should-we item 6) |
| Part III lines 1 to 3, rates | stated rule; rates printed in the instructions; 2023 by decision A162 |
| Lines 4 to 6 (bonds) | stated rule; before 2023 unsupported (section 142 coordination) |
| Lines 7a to 7f | stated rule |
| Line 8 | stated rule (K-1 code AW) |
| Lines 9 and 10 | stated rule; line 10 from Schedule D, with the regulation's example |
