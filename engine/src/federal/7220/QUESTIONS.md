# Form 7220: open questions

Each place where the form and its instructions do not settle a rule. Block ids are in `irs-7220-inst-2025::sec` unless named.

## Two texts conflict

- **7220-1.** Rows beyond a table: attached copies of the form, totals on the "attached Parts" line. `DECISION` in `copies.ts`.
- **7220-2.** Parts II and IV for the 30C, 45L, 179D and 48C incentives in a later year: not completed. `DECISION` in `plan.ts`.
- **7220-3.** A project labor agreement does not change the penalty columns. `DECISION` in `parts.ts`.
- **7220-4.** Line 5 follows from the line 4 date. `DECISION` in `plan.ts`.
- **7220-5.** The Form 4255 line of a penalty: the line that names the same form; none for Form 7205 and Form 8908. `DECISION` in `penalties.ts`.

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

## Links to join

### Form 3468 (joined)

- Before: a property that claimed the increased credit (line 8a, or line 8b with construction from January 29, 2023) was a gap on its total, "which the engine does not implement". The five-times rate itself was already figured.
- Now: the property's credit is figured when a Form 7220 fact names it (`creditFactKey`); without one the property waits and Form 3468 lists `pwa.facility.<the property's slug>` (`federal/3468/propertyResult.ts`, `copies.ts`). A gap or another missing answer of the property comes first. Form 4562 reads the same result for the basis reduction.
- Open: Form 3468 still asks for Form 7220 when line 7a (under 1 MW) is also Yes. Form 7220 says a taxpayer who satisfies "the BOC or the One Megawatt exception" is "not required to file Form 7220" (`beginning-of-construction-boc-and-one::b01`). Today such a property waits for a Form 7220; no scenario has one.
- Not checked: that the Form 7220 names Form 3468 on line 6.

### Form 4255 (joined)

- Before: the Form 4255 line fact stated `prevailingWagePenalty` and `apprenticeshipPenalty`.
- Now: line 18 of Part IV column (f) and of Part III column (i) of each Form 7220 go to the Form 4255 line of its line 6 form (`penalties.ts`, decision 7220-5), and replace the stated amounts; a stated amount that differs is a gap. A penalty on a line with no line fact waits for `credit_recapture.line.<line>`; a Form 7220 whose penalties wait makes a filed Form 4255 wait. The two texts name the same amount ("Enter penalty amounts ... from Form 7220, Part IV, column (f)", `irs-4255-inst-2025::sec::excessive-payments-eps-excessive-credit::b01`).
- The stated amounts stay for Form 7205 and Form 8908, and for a facility the return states no Form 7220 for.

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
