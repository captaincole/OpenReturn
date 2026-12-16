# Form 7220: open questions

Each place where the form and its instructions do not settle a rule. Block ids are in `irs-7220-inst-2025::sec` unless named.

## Two texts conflict

- **7220-1.** Rows beyond a table: attached copies of the form, totals on the "attached Parts" line. `DECISION` in `copies.ts`.
- **7220-2.** Parts II and IV for the 30C, 45L, 179D and 48C incentives in a later year: not completed; a stated penalty there is a gap. `DECISION` in `plan.ts`.
- **7220-3.** Under a project labor agreement both penalties are blank when no correction payment was late, and both are owed when one was: the instructions, stricter than Reg. 1.45-8(f)(2)(v) for the apprenticeship penalty, decide. `DECISION` in `parts.ts`.
- **7220-4.** Line 5 follows from the line 4 date. `DECISION` in `plan.ts`.
- **7220-5.** The Form 4255 line of a penalty: the line that names the same form, 1n for Form 8908 and 1o for Form 7205. `DECISION` in `penalties.ts`.
- **7220-6.** Line 7a removes the Form 7220 wait of a Form 3468 property only where the One Megawatt Exception can apply. `DECISION` in `3468/propertyResult.ts`.

## Should we do this now

### 1. Intentional disregard

- Source: "If the Secretary determines that any failure ... is due to intentional disregard", the correction is three times the sum and the penalty $10,000 a worker (`usc-26-2025::sec::s45::b-7-B-iii`); section 45(b)(8)(E)(ii) has the same for the apprenticeship penalty.
- Not now: the form prints $5,000 and $50, and the higher amounts follow an IRS determination. A taxpayer with such a determination is not a return the engine prepares.

### 2. Lines 1, 2b and 2c

- Line 1 prints only with an elective payment or transfer election. Lines 2b ("if applicable") and 2c print when stated. A blank one changes no dollars, so the facility does not wait for them.

### 3. Hours with a part of an hour

- Column (h) of Part III times $50 uses the hours as stated (12.5 hours: $625). The count and hour columns print a part of an hour with two places; the rest print as whole numbers.

### 4. Line 9 with Part V rows on a facility placed in service earlier

- Line 9 is skipped when line 5 is No, so Part V is not completed, whatever rows the fact holds. The good faith effort exception concerns the apprenticeship requirements, which apply during construction only (`apprenticeship-requirements::b01`).

### 5. Line 6 for a facility placed in service earlier

- Line 5 No skips line 6, but the fact still names the form (`claimedOn`), so Form 4255 knows the line of its penalties.

### 6. The labor hours percentage is not tested

- Part III column (h) is the taxpayer's answer on every row (0 when the requirements were met); a row without it waits. The engine does not figure the shortfall: it does not test the 10%, 12.5% or 15% labor hours rule of section 45(b)(8)(A), the ratio requirement or the participation requirement.

## Links to join

### Form 3468 (joined)

- Before: a property that claimed the increased credit (line 8a, or line 8b with construction from January 29, 2023) was a gap on its total, "which the engine does not implement". The five-times rate itself was already figured.
- Now: the property's credit is figured when a Form 7220 covers it: the fact names it (`creditFactKey`), or has the key the property waits for, `pwa.facility.<the property's slug>`, and names no other. Without one the property waits and Form 3468 lists that key (`federal/3468/propertyResult.ts`, `copies.ts`). A gap or another missing answer of the property comes first. Form 4562 reads the same result for the basis reduction.
- Line 8b with line 7a (under 1 MW) needs no Form 7220: "If you're claiming the increased credit or deduction amounts and satisfy the BOC or the One Megawatt exception, you're not required to file Form 7220" (`beginning-of-construction-boc-and-one::b01`). Not for solar illumination, microgrid controllers or clean hydrogen (decision 7220-6). The conflict about a microgrid controller's rate with line 7a alone is in `3468/QUESTIONS.md`, item 19.
- A Form 7220 that does not file (`decisions.scope.must_file_7220` false) covers no property: the increased credit is a gap. Form 4562 does not see the decision (it reads facts only), so its basis reduction still counts the credit; the Form 3468 gap stops the return either way.
- A covering Form 7220 whose line 6 is not the Form 3468 part of the property (Part III for 48C, Part V for 48E, Part VI for 48) is a gap on the property's total and on Form 4255: its penalties would go to another line.

### Form 4255 (joined)

- Before: the Form 4255 line fact stated `prevailingWagePenalty` and `apprenticeshipPenalty`.
- Now: line 18 of Part IV column (f) and of Part III column (i) of each Form 7220 the return files go to the Form 4255 line of its line 6 form (`penalties.ts`, decision 7220-5), and replace the stated amounts; a stated amount that differs is a gap. Every line 6 form has a line (Form 8908 line 1n, Form 7205 line 1o); a penalty that cannot be placed is a gap, never dropped. A penalty on a line with an earlier-year column and no line fact waits for `credit_recapture.line.<line>`; lines 1n and 1o need none. A Form 7220 whose penalties wait makes a filed Form 4255 wait. A Form 7220 that does not file (the decision `must_file_7220` false) sends nothing. The two texts name the same amount ("Enter penalty amounts ... from Form 7220, Part IV, column (f)", `irs-4255-inst-2025::sec::excessive-payments-eps-excessive-credit::b01`).
- The stated amounts stay for a facility the return states no Form 7220 for.

### The yearly Form 7220 after the year in service

- "You must file a separate Form 7220 to report ongoing compliance with the prevailing wage requirements for alterations or repairs on facilities placed in service in a prior year that you claimed the increased credit or deduction amounts" (`irs-7220-inst-2025::sec::purpose-of-form::b02`).
- The engine files a Form 7220 only for a facility fact the taxpayer states. Nothing asks for one each year for a facility of Form 8835, 7211, 7210, 7218, 8933 or 7213 that took the increased amount, or for a Form 3468 property in its 5-year alteration period. A join would make each such facility wait for its yearly Form 7220.

### The other forms that claim an increased amount

None of these reads Form 7220 yet. Each states its PWA answer as a boolean on its own fact, and none checks that a Form 7220 fact exists:

- Form 7205: `increasedAmountCriteriaMet` on each building of the energy efficient building fact (column (d)).
- Form 7210: `prevailingWageMet` and `apprenticeshipMet` on the clean hydrogen facility fact (line 5).
- Form 7211: `prevailingWageAndApprenticeship` on the clean electricity facility fact (line 7c).
- Form 7213: `prevailingWage` on the nuclear facility fact (line 11).
- Form 7218: `meetsWageAndApprenticeship` on the clean fuel facility fact (line 7).
- Form 8835: `meetsPrevailingWageAndApprenticeship` on the renewable electricity facility fact (line 8c).
- Form 8908: `prevailingWage` on the energy efficient home fact (multifamily homes only).
- Schedule A (Form 8911): `meetsPwaRequirements` on the refueling property fact (line 13).
- Form 8933: `prevailingWageAndApprenticeship` on the carbon oxide facility fact (line 33).

A join for each would do what Form 3468 does: the increased amount waits for a Form 7220 fact that names the credit fact (`creditFactKey`).
