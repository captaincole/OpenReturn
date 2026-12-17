# Schedule A (Form 8911): open questions

Schedule A is the one source of each property's lines. Form 8911 reads the schedules (`refuelingSchedulesA`) for item A and lines 1 and 4. The instructions have no example with numbers; two IRS publications do (Publication 6027, a home charger; Publication 6029, 60 business ports). Both are unit tests in `tests/unit/federal/8911-schedule-a/lines.test.ts`.

No field is unsupported in general. These cases are gaps (`unsupported` with a reason): credit lines when `ownerName` or `ownerTin` is set on line 2b (IRC § 30C(e)(2) seller exception), and lines 11, 12, 14, and 16 when section 179 is claimed with 50% or less business use, conflicts with the linked Form 4562 asset's allowed election, or is cut by Form 4562 Part I limits. The two made-up taxpayers are `doesine` (a business part and a personal part, two copies) and `pevara` (two personal chargers, two copies).

## Confidence by field group

| Fields                       | Confidence                                                      |
| ---------------------------- | --------------------------------------------------------------- |
| Header (name, SSN)           | Stated rule                                                     |
| Line 1 (registration number) | Stated rule (specific-instructions-for-schedule-a::b01); item 6 |
| Lines 2a, 2b                 | Stated rule (the form face); item 7 for 2b                      |
| Lines 3a, 3b (location)      | Stated rule; own reading for the boxes (items 2, 5)             |
| Lines 4, 5 (dates)           | Stated rule (line-4::b01, line-5::b01)                          |
| Lines 6a, 6b (census tract)  | Stated rule (line-6::b01); item 1                               |
| Line 7 (permit)              | Stated rule (line-7::b01); item 4                               |
| Lines 8, 10, 12, 14, 16      | Published example with numbers (Pub. 6029); 6% a stated rule    |
| Line 9                       | Stated rule (line-9::b01); own reading for the places (item 3)  |
| Line 11                      | Stated rule (line-11::b01); items 8 and 11                      |
| Line 13                      | Stated rule (the form face); item 9                             |
| Lines 17–21                  | Published example with numbers (Pub. 6027)                      |

## Two texts conflict

None. No two official texts conflict on this form, so there is no `DECISION` comment and no row in `docs/rule-decisions.md`. Form 8911's own decision (line 8, row A1) is in Form 8911's QUESTIONS.md.

## Should we do this now

### 1. A property outside an eligible census tract

- Text: line 6a "No. Stop here. Refueling property must be placed in service in an eligible census tract to qualify for the credit" (irs-8911-scha-face-2025::sec::face-part-i::b01). The note: "Complete a separate Schedule A (Form 8911) for each qualified alternative fuel vehicle refueling property" (face-header::b01).
- Done: such a property is not qualified, so it files no Schedule A, and Form 8911 item A does not count it. The "No" box is never checked on a printed copy. No dollars.

### 2. Line 3: address or coordinates

- Text: "a Address (if applicable)", "b Coordinates" (face-part-i::b01); "Use the address or coordinates on line 3 ... to obtain the 11-digit census tract GEOID" (line-6::b01).
- Done: the form needs one of them. A property with neither an address nor both coordinates is listed in missingInputs. Each one that is stated prints. No dollars.

### 3. Line 9: how many decimal places

- Text: "Multiply that percentage by the number of months ... and divide the result by 12" (line-9::b01). The form does not say how many places to print.
- Done: two places, the half up (40% × 5 ÷ 12 = 16.67). Line 10 multiplies line 8 by the printed line 9, as the engine does for every line that is arithmetic on another line. Before this change, Form 8911 kept the whole fraction.
- Dollars: under $1 on a cost below $10,000; for example $6,000 × 16.67% = $1,000.20 against $1,000.00 with the fraction. No existing scenario changes.

### 4. Line 7 with no permit

- Text: "If there is no applicable certification and/or permit number, do not fill out this line" (line-7::b01).
- Done for the form: a fact with no permit number reads as "none applies", and the line is blank. Not now for Cade: the fact cannot tell "none" from "not asked", so Cade's skill should ask; that is a prompt change, not an engine rule. No dollars.

### 5. Line 3b boxes

- Text: "Enter a '+' (plus) or '-' (minus) sign in the first box"; the form has 2 degree boxes for latitude, 3 for longitude, and 6 after the point.
- Done: the sign is "+" unless the stated value starts with "-". The degrees fill from the right with leading zeros ("05"). The decimal digits fill from the left with trailing zeros; a seventh digit and after are cut. No dollars.

### 6. Line 1 and the elections

- Text: line 1 is for "an elective payment election or transfer election" (face-part-i::b01; specific-instructions-for-schedule-a::b01).
- Done: the fact states the number when there is an election, and line 1 prints it (blank otherwise). Because Form 3800 does not model section 6418 transfers or elective payments from Form 8911, `refuelingLine` (`3800/currentCredits.ts`) emits a named `gap(...)` source on Form 3800 Part III line 1s whenever a claiming Schedule A sets `registrationNumber` with a business credit.

### 7. Line 2b on a joint return

- Text: "If different than filer, enter: (i) Owner's name (ii) Owner's TIN".
- Done: on a joint return both spouses are the filer, so a spouse's property leaves 2b blank. The fact states a different owner only for a third party (an IRC § 30C(e)(2) seller claim). Line 2b still prints `ownerName` and `ownerTin`, while the credit lines on Schedule A, Form 8911, and Form 3800 line 1s emit a named `unsupported(...)` gap because the engine does not model the seller's COGS reduction or written purchaser disclosure.

### 8. Line 11 and Form 4562

- Text: "Enter any section 179 expense deduction you took for the property from Part I of Form 4562" (line-11::b01).
- Done: when `depreciationAsset` links the property to a 2025 Form 4562 asset, line 11 derives from and cross-checks against the asset's allowed Form 4562 Part I section 179 election (`4562/refuelingSection179.ts`, `8911-schedule-a/schedules.ts`, `4562/creditBasis.ts`), emitting a gap on mismatch or when Form 4562 Part I limits reduce the allowable deduction.

### 9. Line 13 and Form 7220

- Text: "You must file Form 7220 ... to establish compliance with the prevailing wage requirements" (line-13::b01).
- Done: the fact states the line 13 answer; construction before January 29, 2023 answers "Yes" with no answer needed (the form face). Dollars: 30% in place of 6% on a business part.
- Joined with Form 7220 (`form7220.ts`): line 13 "Yes" on a business part with construction from January 29, 2023 needs a Form 7220 fact that covers the property (`creditFactKey`, or the key `pwa.facility.<the property's slug>`). Without one, lines 14 and 16 and Form 8911 lines 1 and 4 wait, and both forms list that key. A Form 7220 declined by `decisions.scope.must_file_7220`, or one that checks another form on line 6, makes lines 14 and 16 and Form 8911 line 1 a gap; Part III stays.
- No Form 7220 for construction before January 29, 2023 ("you're not required to file Form 7220", irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01), or for the personal use part: section 30C(g)(1)(A) multiplies only the credit for depreciable property (usc-26-2025::sec::s30c::g-1). Section 30C has no One Megawatt exception.
- Own reading, no dollars: with no construction date, the copy waits on the property fact (line 4), and the Form 7220 is asked once the date is known; the date can make it unneeded.
- No yearly Form 7220: section 30C(g)(2) covers the construction of the property, and the credit is claimed only in the year placed in service.
- Done: while Schedule A waits for its Form 7220, Form 4562's basis reduction waits too (`4562/creditBasis.ts` `refuelingCredit` calls `withForm7220Check`).
- Open: Form 4562 reads the facts only, so a declined Form 7220 (`decisions.scope.must_file_7220`) or one that checks another form on line 6 (a gap on Schedule A) still lowers the asset's basis by the 30% credit. The gap stops the return, so it is not ready to file.

### 10. Line 4 for a personal charger

- Text: line 4 "Date construction began" is printed for every property; the instructions use it only for line 13.
- Done: every Schedule A asks for it, also with no business part, and a property with no date is listed in missingInputs. No dollars.

### 11. Line 11 with no deduction

- Done: line 11 prints 0 when line 10 is above 0 and no deduction is stated, so line 12 follows from printed lines. It is blank when line 10 is 0 ("skip lines 11 through 16"). No dollars.

### 12. The order of the copies

- Done: the copies follow the order the facts were recorded. The form sets no order. No dollars.

### 13. The dates of the credit

- Text: "You can't claim the credit for alternative fuel vehicle refueling property placed in service after June 30, 2026" (what-s-new::b01); "You placed the refueling property in service during your tax year" (qualified-alternative-fuel-vehicle::b01).
- Done: a 2025 return files a Schedule A only for property placed in service in 2025. The June 30, 2026 end matters on a 2026 return. No dollars on a 2025 return.

### 14. Line 9 for a change from personal use to mixed use

- Text: "If during the tax year you convert refueling property used solely for personal purposes to business/investment use (or vice versa), figure the percentage of business/investment use only for the number of months you use the property in your business ... Multiply that percentage by the number of months ... and divide the result by 12" (line-9::b01). The text names a change to business use, not to mixed use.
- Done: the same formula for a change to mixed use. Personal for six months, then 30% business: 30% × 6 ÷ 12 = 15%. The blind fill made the same choice.
- Dollars: yes. On a $6,000 charger, line 10 is $900 (not $1,800 with 30%), line 14 is $54 and line 19 is $1,530.

### 15. Line 10 at exactly 50 cents

- Text: the general rule rounds 50 cents up to the next dollar; the instructions give no rule for line 10.
- Done: line 10 rounds on its own, and lines 12, 14 and 18 read the rounded line 10. $4,001 × 50% = $2,000.50 gives line 10 $2,001 and line 18 $2,000. The blind fill agrees.
- Dollars: $1 on line 18 against an unrounded line 10 (line 18 $2,001).

### 16. Line 11 with business use of 50% or less

- Text: "Enter any section 179 expense deduction you took for the property from Part I of Form 4562" (line-11::b01). Section 179 property requires predominant (>50%) business use (IRC § 179(d)(1); cfr-26-2025::sec::s1.179-1::d-1).
- Done: `scheduleALines` stays pure arithmetic, while `properties.ts` / `4562/refuelingSection179.ts` guards `section179Deduction > 0` with `line9 <= 50%` as `unsupported` on Schedule A lines 11, 12, 14, and 16, Form 8911 Part I, and Form 3800 line 1s.

### 17. Schedule A leaves when Form 8911 leaves

- Text: Form 8911 lines 7 and 9: "If zero or less, enter -0- and stop here; do not file this form unless you are claiming a credit on line 3" (irs-8911-face-2025::sec::face-part-ii::b01). Schedule A line 21: "Include this credit amount on line 4 in Part II of Form 8911" (face-part-iii::b01).
- Done: Schedule A declares `filesOnlyWith: "form-8911"` (`bindings.ts`), handled in `engine.ts` (`takeOffFormsWithNoAmount`), so Schedule A leaves the return and clears its `missingInputs` whenever Form 8911 leaves with no credit while staying whenever Form 8911 stays (including while waiting on line 13 or 17).

### 18. Rows past the form's limit

- Done: each property is its own copy (the copies entry in `federal/index.ts`), so the engine prints any number of them. One copy holds one property; the form has no rows that repeat.

## Pattern change

### Proposals for a discussion

The two proposals of Form 8911 still stand and belong to Schedule A's property (Form 8911 QUESTIONS.md, "Proposals for a discussion"):

- **Basis reduction.** Done (law audit 4562-F29, 2026-12-03; updated for 8911-F3): the property fact names its Form 4562 asset (`depreciationAsset`: the business or rental fact and the asset's description, or "none"), and Form 4562 lowers that asset's basis by line 16, the credit of the business part (`federal/4562/creditBasis.ts`; section 30C(e)(1)). `electOut: true` opts out per property under IRC § 30C(e)(4), and declining Form 8911 or Schedule A by decision while a claiming property reduces a Form 4562 asset's basis sets `creditBasis.gap` (`8911/declined.ts`). A property that names no asset while the return has a 2025 asset makes Form 4562 ask for the property fact. Line 21 lowers the basis of the personal part, which no form depreciates.
- **Recapture.** Done: Form 4255 line 2b (`facts/kinds/creditRecapture.ts`, `4255/schedule2.ts`) models stated Form 8911 recapture onto Schedule 2 line 1y as `"ARPCR"`.
- **A form that files only with another form.** Done: `FormSpec.filesOnlyWith` (`defineForm.ts`, `engine.ts`) lets Schedule A declare `filesOnlyWith: "form-8911"`, so it leaves the return whenever Form 8911 leaves with no credit and stays whenever Form 8911 stays (including while a line waits).

## Second opinions

- Blind fill (2026-11-28): 14 cases filled by hand from the blank form and the instructions. Every line matched the engine, with no difference of blank against 0. Its doubts are items 3, 11, 14, 15 and 16 above.
- PolicyEngine-US 2.154.3 (commit fa8c98f4): it does not model the section 30C credit or Form 8911. No variable or parameter under `gov/irs` names refueling, charging, alternative fuel or 30C, and `parameters/gov/irs/credits/non_refundable.yaml` has no entry for it. Nothing to compare.
- IRS Direct File: no Form 8911 rules (Form 8911 QUESTIONS.md, "Second opinions"). Nothing to compare.
