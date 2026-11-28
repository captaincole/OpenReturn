# Form 8933 — open questions

The instructions print no example with numbers. The only published example is Regulations section 1.45Q-5(g)(6) (recapture), a unit test of Schedule D. Two decisions are in `docs/rule-decisions.md`: A148 (2023 equipment takes $17 and $12) and A149 (Schedule D line 9E).

## Doubts

1. **Line 7 is line 24.** Line 7: "Total metric tons of carbon oxide captured during the tax year" (`irs-8933-face-2025::sec::face-part-i::b01`). Line 24: "What was the total amount of carbon oxide captured during the tax year (in metric tons)?" (`face-part-i::b05`). The same words, so one stated number prints on both. No dollars.
2. **Line 6 is the capture equipment's date.** The rates follow "your carbon capture facility and equipment were placed in service" (`irs-8933-inst-2025::sec::line-28b::b01`). The fact holds one date. Equipment added to a facility from before February 9, 2018, without the 80/20 rule, splits the tons between old and new rates (`how-to-figure-the-credit::b05`, b06). The engine has no line for that split: line 6 before February 9, 2018 is a gap (rates.ts). Changes dollars only in that case.
3. **Line 33 also covers the construction date.** The face asks only "Does the facility meet the prevailing wage and apprenticeship (PWA) requirement?" (`face-part-i::b07`). The instructions give the five-times amount for construction before January 29, 2023 too, and ask a statement for it "If you answered 'Yes' on Part I, line 33" (`increased-credit-amount-for-facilities::b02`). The engine answers Yes for either, and No for a facility placed in service before 2023 ("placed in service after 2022", `how-to-figure-the-credit::b05`). Changes dollars (× 5).
4. **The section 45Q(b)(3) election after 2022.** Line 28a applies the $28.43 and $14.21 rates with no date limit (`line-28a::b01`). Schedule E line 16 offers the election only with box 15a, 15b or 15c, equipment from 2018 through 2022 (`irs-8933-sche-face-2025::sec::face-part-i::b04`). Each form follows its own text, so a Schedule E for post-2022 equipment with the election prints the $17 to $36 rates. Changes dollars on Schedule E in that rare case.
5. **DAC after July 4, 2025.** The form gives "$36 on Part III, line 1g; and $26 on Part III, line 2g or 3i" for a DAC facility after 2022, with no July 4 split (`face-part-i::b06`). The engine follows it. See the law finding below.
6. **Part II boxes.** The engine checks them from the facts: box 1 with a utilization path (an approved LCA comes first, `operator-s-continued-certification::b06`); box 2 on every facility copy; box 3 when the taxpayer stores, injects or utilizes any tons itself, or line 26 is Yes; box 4 with a Schedule E the taxpayer made; boxes 6 to 8 with the elections. The claimant copy checks boxes 3 and 5, and box 1 with a Schedule F. No dollars.
7. **The claimant copy.** Line 7 and its recapture go on a copy of their own, with no Part I ("If you're claiming the credit for a facility or equipment in Part III, you must complete Part I", `part-i::b01`). The instructions do not say whether line 7 may share a facility's copy. No dollars: Form 3800 line 1x takes both.
8. **Rounding.** Lines 1h, 2h, 3j and 7a to 7c column (iv) round to whole dollars. Line 3h keeps the tons to three places; line 5a prints the fraction to four places, and line 5b multiplies by it. At most $1 a line.
9. **Line 3g outside 0 to 1.** "The DF is limited to the range between zero (0.00) and one (1.00) rounded to the nearest one hundredth" (`line-3g::b01`): the engine limits it. No dollars for a factor in range.
10. **Schedule E and the five-times amount.** Line 1e takes the elected tons off before line 1i multiplies by 5, while Schedule E line 6 gives the claimant tons times the base rate (`irs-8933-sche-face-2025::sec::face-part-ii::b02`). The engine follows both forms as printed. Changes dollars when the facility meets line 33.
11. **Not modeled, no rule needed for an individual:** the prohibited foreign entity rules (`what-s-new::b01`), the 75,000,000-ton certification (`application-of-section-45q-for-certain::b01`), line 9 for partnerships and S corporations (`line-9::b01`).

## Law finding (for `docs/law-findings.md`)

The library's section 45Q(b)(1)(A) is the text after Public Law 119-21: "for any taxable year beginning in a calendar year after 2024 and before 2027, $17" (`usc-26-2025::sec::s45q::b-1-A`), and (b)(1)(B) substitutes "$36" for "$17" for a DAC facility (`::b-1-B`). The instructions keep $12 for injection and utilization by equipment placed in service before July 5, 2025, and $26 for DAC (`irs-8933-inst-2025::sec::how-to-figure-the-credit::b04`). The effective dates are in the statutory notes, which the library does not hold. The engine follows the instructions.

## Proposals for a discussion

- **Form 4255 line 2a column (h) from line 10.** Line 10 goes "in Form 4255, Part I, line 2a, column (h)" (`line-10::b01`). Today Form 4255 takes it from its own stated fact (`otherRecapture.increaseInTax`), and Form 8933 lists that fact as missing while line 10 has an amount. Reading line 10 into Form 4255 would change Form 4255's structure, so it waits.
- **Schedule A from the operator's table.** Schedule A lines 11 to 14 "should agree with" the operator's Schedule B line 10 or Schedule C line 20. When the taxpayer also files that schedule, the engine could fill them from it. Today they are stated.

## Blind fill doubts (2026-11-28)

A blind preparer filled 14 cases from the blank form and the instructions. Every line matched the engine. Its doubts 1, 2 and 7 are doubts 3 and 10 above; its doubts 3 to 5 are decision A149 and Schedule D items 1 and 7. One doubt that changes dollars is new:

12. **Qualified tons are the lesser of two measurements.** "The amount of qualified carbon oxide is presumed to be the lesser of the amount measured at capture and the amount verified at disposal or injection unless it can be established to the satisfaction of the IRS that the greater amount is the correct amount" (`irs-8933-inst-2025::sec::specific-instructions::b01`). The face adds line 1b and line 1c into line 1d, and the instructions for lines 1 and 2 (`line-1-3::b01`, `line-2-2::b01`) give no limit. The engine follows the face: lines 1d, 2d and 3d are b + c, and line 1a, 2a or 3a only prints. Utilization has its own cap, "can't exceed the amount of qualified carbon oxide measured at the source of capture" (`specific-instructions::b02`), also not applied. Changes dollars only when the stated stored, injected or utilized tons are more than the measured tons.

## Second opinions

- **PolicyEngine-US 2.154.3** (commit fa8c98f4, 2026-11-28): no model of section 45Q or Form 8933. A search of its IRS variables and parameters for "45q", "carbon oxide", "sequestration" and "8933" finds nothing (one hit is the Medicare budget sequestration). Its `general_business_credit` is a bare input with no formula, so it cannot check the Form 3800 path either. Nothing to compare.
- **IRS Direct File**: not reachable from this worktree, and its scope has no business credits. Nothing to compare.

## Confidence

| Field group | Confidence |
| --- | --- |
| Part I Sections 1 to 4 | stated rule (each line prints its stated answer) |
| Part I line 33 | own reading (doubt 3) |
| Part II | own reading (doubt 6) |
| Part III lines 1 to 3, rates | stated rule; rates printed in the instructions; 2023 by decision A148 |
| Lines 4 to 6 (bonds) | stated rule; before 2023 unsupported (section 142 coordination) |
| Lines 7a to 7f | stated rule |
| Line 8 | stated rule (K-1 code AW) |
| Lines 9 and 10 | stated rule; line 10 from Schedule D, with the regulation's example |
