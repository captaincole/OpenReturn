# Schedule A (Form 8911): open questions

Schedule A is the one source of each property's lines. Form 8911 reads the schedules (`refuelingSchedulesA`) for item A and lines 1 and 4. The instructions have no example with numbers; two IRS publications do (Publication 6027, a home charger; Publication 6029, 60 business ports). Both are unit tests in `tests/unit/federal/8911-schedule-a/lines.test.ts`.

No field is unsupported. No two official texts conflict, so there is no `DECISION` comment.

## Confidence by field group

| Fields | Confidence |
| --- | --- |
| Header (name, SSN) | Stated rule |
| Line 1 (registration number) | Stated rule (specific-instructions-for-schedule-a::b01); item 6 |
| Lines 2a, 2b | Stated rule (the form face); item 7 for 2b |
| Lines 3a, 3b (location) | Stated rule; own reading for the boxes (items 2, 5) |
| Lines 4, 5 (dates) | Stated rule (line-4::b01, line-5::b01) |
| Lines 6a, 6b (census tract) | Stated rule (line-6::b01); item 1 |
| Line 7 (permit) | Stated rule (line-7::b01); item 4 |
| Lines 8, 10, 12, 14, 16 | Published example with numbers (Pub. 6029); 6% a stated rule |
| Line 9 | Stated rule (line-9::b01); own reading for the places (item 3) |
| Line 11 | Stated rule (line-11::b01); items 8 and 11 |
| Line 13 | Stated rule (the form face); item 9 |
| Lines 17–21 | Published example with numbers (Pub. 6027) |

## Doubts

### 1. A property outside an eligible census tract

- Text: line 6a "No. Stop here. Refueling property must be placed in service in an eligible census tract to qualify for the credit" (irs-8911-scha-face-2025::sec::face-part-i::b01). The note: "Complete a separate Schedule A (Form 8911) for each qualified alternative fuel vehicle refueling property" (face-header::b01).
- Default: such a property is not qualified, so it files no Schedule A, and Form 8911 item A does not count it. The "No" box is never checked on a printed copy.
- Dollars: no.

### 2. Line 3: address or coordinates

- Text: "a Address (if applicable)", "b Coordinates" (face-part-i::b01); "Use the address or coordinates on line 3 ... to obtain the 11-digit census tract GEOID" (line-6::b01).
- Default: the form needs one of them. A property with neither an address nor both coordinates is listed in missingInputs. Each one that is stated prints.
- Dollars: no.

### 3. Line 9: how many decimal places

- Text: "Multiply that percentage by the number of months ... and divide the result by 12" (line-9::b01). The form does not say how many places to print.
- Default: two places, the half up (40% × 5 ÷ 12 = 16.67). Line 10 multiplies line 8 by the printed line 9, as the engine does for every line that is arithmetic on another line. Before this change, Form 8911 kept the whole fraction.
- Dollars: under $1 on a cost below $10,000; for example $6,000 × 16.67% = $1,000.20 against $1,000.00 with the fraction. No existing scenario changes.

### 4. Line 7 with no permit

- Text: "If there is no applicable certification and/or permit number, do not fill out this line" (line-7::b01).
- Default: a fact with no permit number reads as "none applies", and the line is blank. Cade should ask for it, because the fact cannot tell "none" from "not asked".
- Dollars: no.

### 5. Line 3b boxes

- Text: "Enter a '+' (plus) or '-' (minus) sign in the first box"; the form has 2 degree boxes for latitude, 3 for longitude, and 6 after the point.
- Default: the sign is "+" unless the stated value starts with "-". The degrees fill from the right with leading zeros ("05"). The decimal digits fill from the left with trailing zeros; a seventh digit and after are cut.
- Dollars: no.

### 6. Line 1 and the elections

- Text: line 1 is for "an elective payment election or transfer election" (face-part-i::b01; specific-instructions-for-schedule-a::b01).
- Default: the fact states the number when there is an election, and the line is blank otherwise. The engine does not model the elections on Form 3800.
- Dollars: not on this form.

### 7. Line 2b on a joint return

- Text: "If different than filer, enter: (i) Owner's name (ii) Owner's TIN".
- Default: on a joint return both spouses are the filer, so a spouse's property leaves 2b blank. The fact states a different owner only for a third party.
- Dollars: no.

### 8. Line 11 and Form 4562

- Text: "Enter any section 179 expense deduction you took for the property from Part I of Form 4562" (line-11::b01).
- Default: the property fact states it. The engine does not check it against Form 4562, because no depreciation fact names the charger (Form 8911 QUESTIONS.md item 5).
- Dollars: yes, when the two differ.

### 9. Line 13 and Form 7220

- Text: "You must file Form 7220 ... to establish compliance with the prevailing wage requirements" (line-13::b01).
- Default: the fact states the line 13 answer; construction before January 29, 2023 answers "Yes" with no answer needed (the form face). Form 7220 is not checked (Form 8911 QUESTIONS.md item 10).
- Dollars: 30% in place of 6% on a business part.

### 10. Line 4 for a personal charger

- Text: line 4 "Date construction began" is printed for every property; the instructions use it only for line 13.
- Default: every Schedule A asks for it, also with no business part, and a property with no date is listed in missingInputs.
- Dollars: no.

### 11. Line 11 with no deduction

- Default: line 11 prints 0 when line 10 is above 0 and no deduction is stated, so line 12 follows from printed lines. It is blank when line 10 is 0 ("skip lines 11 through 16").
- Dollars: no.

### 12. The order of the copies

- Default: the copies follow the order the facts were recorded. The form sets no order.
- Dollars: no.

### 13. The dates of the credit

- Text: "You can't claim the credit for alternative fuel vehicle refueling property placed in service after June 30, 2026" (what-s-new::b01); "You placed the refueling property in service during your tax year" (qualified-alternative-fuel-vehicle::b01).
- Default: a 2025 return files a Schedule A only for property placed in service in 2025. The June 30, 2026 end matters on a 2026 return.
- Dollars: no on a 2025 return.

### 14. Line 9 for a change from personal use to mixed use

- Text: "If during the tax year you convert refueling property used solely for personal purposes to business/investment use (or vice versa), figure the percentage of business/investment use only for the number of months you use the property in your business ... Multiply that percentage by the number of months ... and divide the result by 12" (line-9::b01). The text names a change to business use, not to mixed use.
- Default: the same formula for a change to mixed use. Personal for six months, then 30% business: 30% × 6 ÷ 12 = 15%. The blind fill made the same choice.
- Dollars: yes. On a $6,000 charger, line 10 is $900 (not $1,800 with 30%), line 14 is $54 and line 19 is $1,530.

### 15. Line 10 at exactly 50 cents

- Text: the general rule rounds 50 cents up to the next dollar; the instructions give no rule for line 10.
- Default: line 10 rounds on its own, and lines 12, 14 and 18 read the rounded line 10. $4,001 × 50% = $2,000.50 gives line 10 $2,001 and line 18 $2,000. The blind fill agrees.
- Dollars: $1 on line 18 against an unrounded line 10 (line 18 $2,001).

### 16. Line 11 with business use of 50% or less

- Text: "Enter any section 179 expense deduction you took for the property from Part I of Form 4562" (line-11::b01). Section 179 property generally needs business use above 50% (a Form 4562 rule, not on this form).
- Default: line 11 takes the stated deduction, also at 25% business use. Schedule A does not test whether the deduction was allowed (item 8).
- Dollars: yes. At 25% use on an $8,000 charger with $500 stated, line 14 is $90 in place of $120.

## Second opinions

- Blind fill (2026-11-28): 14 cases filled by hand from the blank form and the instructions. Every line matched the engine, with no difference of blank against 0. Its doubts are items 3, 11, 14, 15 and 16 above.
- PolicyEngine-US 2.154.3 (commit fa8c98f4): it does not model the section 30C credit or Form 8911. No variable or parameter under `gov/irs` names refueling, charging, alternative fuel or 30C, and `parameters/gov/irs/credits/non_refundable.yaml` has no entry for it. Nothing to compare.
- IRS Direct File: no Form 8911 rules (Form 8911 QUESTIONS.md, "Second opinions"). Nothing to compare.

## Proposals for a discussion

The two proposals of Form 8911 still stand and belong to Schedule A's property (Form 8911 QUESTIONS.md, "Proposals for a discussion"):

- **Basis reduction.** "You must reduce the basis of the property by the sum of the amounts entered on lines 16 and 21" (basis-reduction::b01). A depreciation fact for the charger could take its basis from its Schedule A. Today no depreciation reads the credit; the doesine scenario leaves the chargers' depreciation out of Schedule C for this reason.
- **Recapture.** A new fact kind and a Schedule 2 line 1y rule, for property that no longer qualifies.
