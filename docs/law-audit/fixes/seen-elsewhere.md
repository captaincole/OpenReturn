# Errors seen in other forms while a finding was fixed

Each fix worked on a short list of findings. When its author saw an error outside that list, in another form or another line, the fix did not touch it and reported it. This file keeps those reports, by the fix that made them, so they are not lost.

Read this before you trust a line here:

- These are reports, not findings. Nobody checked them against the official texts the way the audit checks a finding.
- Some are fixed by now: a later fix often took the form that an earlier fix named. Check the code before you act on a line.
- A line that matches an audit finding names it (for example `schedule-se-F3`).

The lead of the fix work keeps this file by hand. Add to it when a fix reports a new one; strike a line when it is fixed or refuted, with the pull request.

## From the first lanes (Forms 8889, 8960, 6251, Schedule 2, the K-1 loss layers)

- 5329: iraAbsorbedPriorExcess reads copy 0, the spouse's form when only the spouse files one.
- 8889: a spouse whose own answers are missing lets the other spouse's line 3 go on without the shared family-coverage rule.
- 8889: spouse's 2025 room absorbing a prior-year excess stays a gap (line 13 adds the absorbed amount only on the taxpayer's form).
- 8960: Form 4835 farm rentals are neither a filing signal nor in the bound; line 8l personal property rent is in the bound but not a signal; Form 1040 lines 1b to 1h not checked.
- 8960 proposal: filesOnlyWithAmountOn line 15 (drops $0 forms; ~35 scenarios; overlaps 8960-F11).
- 8960 line 4b does not take out recharacterized self-rental income from a K-1 (after #692).
- 6251-F2: a line 7 gap from Form 2555 reads as a blank line 11.
- CA Schedule P files only on stated triggers; adopt the new spec field.
- Schedule 1 line 26 / Form 1040 line 10 read a gap on line 15 as blank (also Form 4563's gap).
- 8959 line 8 leaves out the spouse's self-employment income with no gap.
- Form 172 NOL check, FTB 3461, FTB 3805V: shared loss total leaves out Forms 4797, 4684, 4835 losses and carried rental losses.
- qbi/excessBusinessLoss.ts comments say "lines 2, 5 and 8" (stale).
- Schedule 1 line 4 returns unsupported ("No Form 4797 or Form 4684 scenario yet") on returns with neither form.
- schedule-e/partII.ts keeps its own copy of the box 4c rule.
- docs/rule-decisions.md not regenerated (run npm run decisions in the reports PR).
- merged: #687, #688. schedule-e: PR #693 (F5, F6, F7, F4 fixed; decisions schedule-e-2, -3; Cade fields on recordRental and ingest1099Forms need the owner's read).
- started: 540nr; 1116 with 4952.
- seen by schedule-e: a day both rented and personal needs a third day count; a real estate professional's line 43 counts a home rental; schedule-eic/possible.ts treats personal-use days as an unbounded loss (conservative).
- schedule-a: PR #694 (F1, F2, F3, F7 fixed; karldin Schedule A / Schedule CA changed; Form 1040/540 unchanged; three new questions' text needs the owner's read).
- 8949: PR #695 (F2..F6 fixed, F1 already fixed). Edits filingInfoResolvers.ts, which #691 edits too: expect a merge of main.
- running: 4562, 6251 rework, 540nr, 1116 + 4952. waiting: 3800, schedule-b, spouse SE + 8995.
- seen by schedule-a: deductions catalog item state_income_tax has no amount keys (needs a Cade life question); the deductions comparison reads gift amounts before the limits; sumCaSdi (Form 540) misses the plain "SDI" label; 1099-DIV/B/OID facts have no state withholding box; box 14 labels of AK/NJ/PA/WA funds not counted; W-2 ingest tool does not capture box 19; the gift carryover to 2026 is not output.
- seen by 8949: 8960/mustFile.ts counts a missing basis as $0 in its filing test; 8615 saleGainFromDocuments leaves out a sale with no basis; trade.ts dateAcquired comment lacks "INHERITED".

## Seen by the fix of schedule-b

- 1040-F26 (line 2a ignores box 13).
- Form 4952 line 4a leaves out box 10 and the ABP adjustment and reads a line 3 gap as nothing excluded.
- Schedule CA column B subtracts box 3 gross (should be less box 12 with the election).
- 540 2EZ line 10, FTB 3526, 3800-CA count box 1 only.

## Seen by the fix of 3800

- Form 8801 line 22, Form 8911 line 5, readers of line 16 in 8912, 8834, 1116 add Schedule 2 line 1z / 1040 line 16 without a gap check (3800/regularTax.ts exports helpers).
- Schedule 2 lines 1z and 3 add a sub-line gap as blank.
- Form 8962 turns its own gaps into blanks between lines.

## Seen by the fix of 4562

- 15/20-year land improvements and farm buildings count as section 179 property.
- No purchase test (related seller, gift).
- Schedule C lessor not given 179(d)(5).
- Listed property <=50% election stays a gap.

## Seen by the fix of 540nr

- Form 540 lines 93, 95, 97, 100 read a line 78 gap as $0 (same as F5 on the resident return).
- 540NR lines 124/125 drop line 123's FTB 5805 gap (F18), lines 126/127 blank not gap.
- FTB 3531 recapture alone makes lines 58-63 a gap.
- Schedule-p-540nr/partIII.ts has its own credit-form map.
- FTB 3853 tested as a full-year resident.

## Seen by the fix of 5805

- FTB 5805F reads blank Form 540 lines 48/61/62 as $0, does not ask 2024 withholding on a short 2024 return, files on a 2EZ decision.
- IRC 453A interest not on line 1 (no facts).
- A Schedule P gap shows as a wait, Form 540 line 61 reads the gap as blank.

## Seen by the fix of 1116

- Foreign income in USD with no foreign tax never asked (off line 1a).
- A foreign account's statement in USD still counts as a payee statement.
- Foreign income statement must be stated in dollars.
- Zero-tax row prints "Various" in column (l).
- Form 8829's business share of home mortgage interest not in the line 4b check.
- A home sale or PTP units on Form 8949 counted as investment property (trade fact cannot mark them).

## Seen by the fix of spouse-se

- K-1 box 14 has no route to Schedule SE (schedule-se-F3).
- Schedule 2 line 4 exemption boxes read only the taxpayer's answers.
- Form 7206 and 8990 line 22 with a spouse's business still gaps.
- QBI line 13 includes the church employee part.

## Seen by the fix of 3805p (federal 5329, some in the running 5329 lane)

- Code 5 never selected (F5), convertedToRoth not subtracted (F3), corrective / box 10 / Roth recapture rows are gaps, exceptions on code J rows ignored.

## Seen by the fix of several fixes

- The form accessor turns another form's gap into a blank, so a reader cannot tell a gap from "nothing applies". Root of many "gap read as $0/blank" findings (schedule-b-F1, 3800-F14, 540nr-F5, 2210-F1, 3805p-F9, Schedule 1 line 26, Form 540 lines 93-100). Candidate for one engine change: an accessor that keeps the gap (propose after the slot guard).

## Seen by the fix of 3526

- Schedule D (540) line 2 ignores K-1 gains.
- Schedule CA line 25 counts a gapped line 24 as 0.
- Deductions/evaluate.ts:89-90 comment stale.

## Seen by the fix of 5329

- Form 8689 line 32 reads unsupported 5329 tax lines as $0.
- FTB 3805P claimsException does not see code 5 and ignores person.pending / missingKeys.
- Form 8880 does not read the 5329 answer's Roth contributions.

## Seen by the fix of 5695

- Schedule 3 line 5b reads a line 32 gap as blank.
- A rented-out part of the home does not trigger the personal-use question.
- No field for the "More than one main home" note by line 30.

## Seen by the fix of 2210

- Form 2210-F has the same non-filer exception problem (row A86).
- Line 28 church employee income worksheet not handled.
- Form 1040 line 23 and Schedule 2 line 21 may count upstream gaps as $0.
- A field result cannot tell a wait from a blank.

## Seen by the fix of schedule-c

- 4562 Part V does not list a standard-mileage vehicle.
- Form 8829 computes for an owner with both methods.
- Schedule 2 line 4 has no "Exempt-Notary" box 3.
- Evidence check not applied to vehicle depreciation on 4562.
- Form 8990 asks the 3-year average only above $31M this year.
- Cade's line 27a description invites a stated amount.

## Seen by the fix of schedule-d

- Dividend fact has no box 2c.
- Form 8949 does not file for an unnamed 1099-S.

## Seen by the fix of 2106

- Form 4562 does not see Form 2106 vehicles in Part I, the mid-quarter test or the class election out.
- F14 needs Form 4797 Part IV recapture routed to Form 2106.

## Seen by the fix of 3461

- FTB 3805V and Form 172 read the older loss total.
- Schedule CA line 7a stays a gap when must_file_schedule_d_ca is false.
- Schedule CA line 4 gaps with Form 4684 alone. schedule-3: 1116 line 12 gap for 2555/4563/PR.
- Countries matched by English name only. 7203: Form 8949 basis not tied to line 15 (partnerships too).
- One sale per year assumed. schedule-p: 540NR copy keeps the old screen (same as F2), line 29 sumOrBlank, Section B1 passes balance over a gapped line, FTB 3870 election not taken out.

## Seen by the fix of 1040-retirement

- 5329 and CA 3805P do not subtract an employer-plan rollover.
- Line 9 does not wait while line 1h waits.
- Repayments over $3,000 have no Schedule A line 16 / section 1341 credit.
- Line 6a can print negative.

## Seen by the fix of 1040-dependents

- Deductions/evaluate.ts, QBI form choice, Form 8615 ignore dual-status and the dependents' worksheet.
- Schedule 1-A senior deduction and CA 540 line 9 ignore a death before 65.
- CA 540 line 6 reads only ca_return.claimable_as_dependent.
- "younger than you"/qualifying-relative tests not applied by head of household, Form 2441, FTB 3514, FTB 3532.

## Seen by the fix of ca-540

- 540NR line 73 lacks NQDC tax and 453A interest and its resolver does not ask the new answers.
- Schedule CA line 30 lacks "spouse itemizes" and reads the federal status.
- FTB 5805 line 1 should add 453A interest and count K-1 estimated payments.
- R&TC 17560(d) 453(l) interest missing.
- 540 2EZ residence check.
- Federal MFS blind-spouse rule missing.

## Seen by the fix of a later fix

- Reclassified employee's business Schedule D-1 recapture / credit add-back may double count on line 3.
- FTB 3801 K1_WORKSHEET_GAP could read californiaScheduleEAdjustment.
- Schedule D (540NR) line 2 still a gap.

## Seen by the fix of a later fix

- Schedule CA line 1f column A stale gap text.
- 1099-DIV fact has no box 2c.
- Form 6251 line 2g does not net box 13.
- Explicit must_file_8888 still files next to Form 8379.

## Seen by the fix of a later fix

- Form 540 line 13 reads a waiting 1040 line 11b as $0.
- Schedule CA (540NR) line 30 both-spouses-itemize rule.

## Seen by the fix of 4562-rest

- Schedule C standard-mileage and Schedule E vehicles left out of Part V.
- Form 2106 does not see the 40% election.
- 2106 mid-quarter ignores credit basis reductions.
- Part V depreciates listed property leaving in year 1.
- Section 179 on same-year exits.
- Form 8911 line 11 vs section 179.
