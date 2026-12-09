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

## Seen by the fixes of 3 and 4 December (Forms 8889, 8960, 8949, 4562, 540NR, Schedules CA and E)

- Form 8853 Part VI has the employer-excess gap and asks no Medicare months (the Form 8889 copies of both are fixed).
- `sumOverCopies` for Form 8889 adds a waiting line 16 or 20 as 0.
- California does not tax HSA earnings in the year earned; the Schedule 1 line 8z earnings are not adjusted on Schedule CA.
- Schedule CA (540NR) reads no HSA amounts.
- Schedule SE taxes a trader's Schedule C (a trader in financial instruments owes no self-employment tax on trading gains).
- `8621/QUESTIONS.md` still says a QEF's distribution is not modeled for Form 8960.
- On the product path, Schedule 2 line 12 shows 0 after Form 8960 leaves the return.
- A statutory employee's Schedule C counts as a passive filing sign for Form 8960.
- California's Schedule D (540) `describeSale` ignores `noShareCount`.
- The 28% and section 1250 parts of a gift annuity's box 3 do not reach Schedule D lines 18 and 19.
- Form 1040 line 5b must take box 2a less box 3 for a code F Form 1099-R (a charitable gift annuity); until then Schedule D holds a named gap for that case.
- Form 8990's $31 million test counts only Schedule C receipts, not a rental business's rents; Form 8990 does not take a rental's income (Schedule E's interest lines are a named gap for a rental business with interest).
- Form 8829 has the same missing link as Schedule E: Schedule A's mortgage interest and taxes are not tied to a property.
- A Form 6252 installment gain on a rental does not reach Schedule E line 43.
- Schedule C standard-mileage vehicles are left out of Form 4562 Part V when the form files for another reason.
- Form 2106 does not see Form 4562's 40% election; its mid-quarter test ignores credit basis reductions.
- Form 4562 Part V still depreciates listed property that leaves in its first year; section 179 on a same-year exit is unchanged.
- Form 8911 line 11 is not checked against the asset's section 179 deduction.
- Form 540 line 13 reads a waiting Form 1040 line 11b as $0.
- Schedule CA (540NR) line 30 applies the spouse-itemizes rule, but Form 540NR never asks the spouse answer.
- FTB 5805 is figured for Form 540 only; Form 540NR line 123 stays a named gap.
- The prorated amount of ten California credits on Form 540NR, and Schedule S for a nonresident, are not written.
- `activitiesOnReturn.ts` gives back nothing for Form 8881 on Schedule C, and `8881/QUESTIONS.md` item 2 disagrees with the Schedule CA line 6 fix.
- FTB 3809's `TWO_NOL_FORMS` gap is no longer needed.
- Community property (Form 8958): Schedules B, C, D, E, SE, 1 and 2, Form 8959 and the earned income credit still use the filer's own documents in full.
- The earned income credit: `possible.ts` `agiFloor` leaves out a Form 4835 loss; FTB 3514 line 87 waits on a missing SSN with nothing checked to ask for it; Worksheet B Part 3 for a statutory employee is a named gap.
- A statutory employee's Form W-2 box 1 still counts as wages in three income bounds: `qbi/incomeBound.ts`, Form 172's `wagesRuleOutNol`, and California's Schedule CA (540NR) and FTB 3514.
- The section 962 election: the engine writes no statement for line 16; Form 2210 line 1 keeps the section 965 liability in; Form 1118 lines 8a and 10 and Form 8993 line 22 are stated, not joined to the computed amounts.

## Seen by the fixes of 4 December, second group (Forms 1116, 6251, 3800, 8582-CR, 172, 8621, 8615, 8938, 8815, 8606, 8082, 8379, FTB 3885A, Schedules RDP, CA (540NR) and D (540))

- A K-1 with Schedule K-3 attached can hold foreign income that the Form 1116 election does not see.
- A stated incentive stock option spread (no Form 3921) has no vesting rule; an earlier year's exercise that vests in 2025 has no input.
- Wages earned abroad without Form 2555, and foreign rent, have no fact that marks them foreign.
- Forms 8834 and 8911 keep their own copy of "Form 6251 line 8 is a gap"; Forms 3800 and 8911 list Form 5695 as not computed.
- Cade's clean vehicle and refueling property tools do not hold the passive-activity fields.
- California's FTB 3801-CR Part VI has no cap and no Form 4797 link; Form 8582-CR still makes Form 2555 a gap.
- The partner's Form 1098-E box 2 has no field on the registered domestic partner fact; a farm's section 179 is a gap on Schedule F, so Schedule RDP line 6 asks nothing.
- California's FTB 3805V filing test leaves out the Form 461 loss list and treats the whole capital loss carryover as nonbusiness.
- The net operating loss marriage question is not asked on a return with only a carryover.
- A pedigreed QEF's sale is ignored by Form 8621 (it must also be a sale fact); a QEF distribution's foreign tax has no field.
- Schedule CA: stale "no ingestion path" gap reasons in `nolDeduction.ts`, `foreignExclusion.ts`, `otherGains.ts` and `form8853.ts`; `TAKES_FORM_540_FORM` still lists FTB 3801 for line 5; the `CA_SECTION_179D_GAP` text is stale.
- FTB Publication 1032 also lowers the casualty 10% floor and the Form 540NR exemption credit phaseout by the military pay; neither is applied.
- California's FTB 3800 files only on the documents' interest, dividends and sales (the error that 8615-F1 fixed federally), and has no qualified disability trust rule.
- Schedule B line 7 still lists a possession resident's own accounts as foreign.
- Form 1040 puts a code P Form 1099-R on the 2025 lines 4a and 4b; it belongs on the 2024 return.
- Form 8863 does not add Puerto Rico income to its modified AGI.
- FTB 3885A line 3 depreciates an asset placed in service and gone in the same year.
- Schedule D (540) does not guard a Form 4684 amount; a real estate sale with codes E, H or L is a named gap there with stale text; the California basis of an opportunity fund interest without the step-up is not asked.
- Form 8911 reads K-1 box code AO by box number, so it takes the printed amount after a Form 8082 notice; a credit item with a treatment change, read before the limits, takes its printed amount.

## Seen by the fixes of 6 December (Forms 8866, 8888, 8880 — PRs #796, #797, #798)

- Merged: PR #796 (Form 8866: F1–F3 fixed; F1 & F2 necessary, F3 defensive hygiene), PR #797 (Form 8888: F2 fixed; necessary to preserve gaps, `missingInputs`, and explicit `must_file_8888`), PR #798 (Form 8880: F1–F5 fixed; F1–F4 dollar-affecting, F5 stale comments).
- Schedule 2 lines 18 and 21 only block on `householdEmploymentTaxesWait` and still commit partial totals when line 17h, line 17n, or Form 8611 is waiting alongside another Schedule 2 tax (seen by 8866-F1).
- Single-field street + apartment formatting and direct-deposit routing/account validation are duplicated across refund forms (`8866-F2`/`F3` mirrored `8697-F1`/`F13`); centralizing shared helpers would prevent repeat drift.
- Remaining cross-form `filesOnlyWithAmountOn` callers — California's FTB 3596 (on `form-3514.1.line.20_ca_eitc`) and Form 8911 (on `schedule-3.0.line.6j`) — risk silently dropping gaps, pending inputs, or explicit must-file decisions when `keepsFormOnReturn` returns false for non-ok foreign fields; audit for migration to `filesWhenItsLines` (seen by 8888-F2, same class as `1310-F1`).
- Shared `agiFloor` (`engine/src/federal/schedule-eic/possible.ts`) omits many computed Schedule 1 deductions/losses and treats any `personalUseDays > 0` rental as unbounded, affecting `schedule-eic`, `schedule-r`, `form-8863`, `ca/3506`, and `ca/3514` until `agiFloor` is tightened or those forms adopt `filesWhenItsLines` (seen by 8880-F2).
- Credit Limit Worksheets across downstream credits (including `engine/src/federal/8863/credit.ts`) silently sum waiting or unguarded upstream Schedule 3 credit lines as $0; a shared Schedule 3 credit-status helper returning `"amount" | "waits" | "gap" | "none"` would eliminate this bug class across credit forms (seen by 8880-F4).

## Seen by Checkpoint 1 fixes (6 December)

- Merged: PR #799 (Form 8862: F1–F4 fixed; all 4 necessary, F3 highest practical impact), PR #800 (Form 8886: F5 & F6 fixed, F3 `needs a person`; F5 necessary for Reg. § 1.6011-4(d) penalties, F6 minor hygiene).
- Eagerly reading a secondary/fallback line on the form accessor before short-circuiting on a primary sufficient line can unintentionally taint an otherwise settled result via `gapsOnRead` (seen by 8862-F4).
- `filesOnlyWithAmountOn` companion forms must explicitly recognize upstream stop-lines (like Form 8863 line 4 = 0 or Form 2555 barring Schedule 8812 Part II-A) as `false` rather than `undefined` so they cleanly detach instead of staying stuck blocked (seen by 8862-F3/F4).
- Engine lacks a non-blocking filing-obligation notice / separate-mailing-copy primitive alongside attached Form 1040 schedules (initial-year Form 8886 OTSA duplicate copy, `8886-F3`) and a shared attached-statement layer for overflow lists like "See Additional List" (`8886-F6`).
- Merged: PR #801 (Form 8962: F2, F3, F4, F5, F13, F34 fixed; F1 & F6 `gap reported`; F22 `already fixed`). `8962-F2` was egregious: any Marketplace filer owed a net PTC without another Schedule 3 trigger silently lost their entire credit on Form 1040 lines 32–37.
- Broader waiting-line pattern (seen by `8962-F2`, `F3`, `F34`): `gapsOnRead` now stops silent `$0` drops for `unsupported` gaps, but **waiting** (`blocked`/unanswered) cross-form lines still silently drop to `$0` anywhere a downstream total calls `sum(...)` over a potentially unanswered upstream schedule unless an explicit waiting guard is wired in.
- Merged: PR #802 (Form 8859: F1 fixed; narrow but real gap leak on explicit `must_file_8859`), PR #803 (Form 8919: F1 fixed; up to $10,918 OASDI overstatement on RRTA W-2 box 14), PR #804 (Form 8883: F1 fixed; prevents silently omitting a required § 338 information return & links Form 5471 `periodEnding`).
- Stale pre-`gapsOnRead` `<credit>Gap(...) === undefined &&` short-circuits in downstream wait guards (e.g., `waitsFor6g` in `engine/src/federal/schedule-8812/bindings.ts:176-181`) combined with form helpers checking `missingInput === undefined` ahead of `isUnsupported(limit)` (e.g., Form 8396 `line9Of` in `engine/src/federal/8396/bindings.ts:56-63`) can leak an unguarded `$0` (seen by `8859-F1`).
- Remaining OASDI wage-base consumers (`engine/src/federal/schedule-se/resolveInfo.ts:200-203` still summing only boxes 3 and 7; `engine/src/federal/schedule-3/excessSocialSecurity.ts:57` duplicating `isRailroadW2`) should share the single RRTA helper in `8959/railroad.ts` (seen by `8919-F1`).
- Audit other forms for (1) decision-only `resolveMustFile` fallbacks (`value: false`) that silently ignore recorded domain facts instead of triggering with `triggeredByFactKeys`, and (2) stale calendar-year / unlinked assumptions in forms written before their companion parent form existed (seen by `8883-F1`).
- Merged: PR #805 (Form 8867, Hydrogen High: F1–F4, F10 fixed; F1 & F2 affected common MAGI phase-out / under-24 $0-tax returns, F3/F10 narrower; extracted shared `eicClaim`/`ctcClaim`/`aotcClaim` from `8862/claims.ts` into `8867/claims.ts` to eliminate cross-form drift and `gapsOnRead` eager-read masking on Part I / line 7a).
- Merged: PR #806 (Schedule F: F1, F2, F9, F11, F12, F14, F20 fixed; F13 `gap reported`; F1/F2/F9/F11/F13/F20 high-impact dollar/silent-drop bugs, F12 medium guard, F14 stale doc cleanup).
- Broader business/schedule pattern (seen by Schedule F PR #806 across Schedules C, E, F, and Form 4835): information-return boxes (`1099-G`/`1099-MISC`) must reconcile into `mustFile`/`missingInputs` at the resolver layer, and return-wide statutory limits or cross-form gaps (§ 163(j) Form 8990, § 175 conservation cap, accrual Form 4136 credit inclusion, Form 6198 Part I netting) must attach in the `*OnReturn` facts pipeline so both schedule totals and every downstream consumer (Schedule 1, Schedule SE, Form 461, QBI) stay consistent.
- Merged: PR #807 (Schedule R: F1–F6 fixed; F1 & F4 egregious — silently suppressed up to $750 credit for low-income/disabled filers; F3 & F6 necessary correctness guards; F2 & F5 narrower edge cases).
- Recurring cross-form patterns reinforced by Schedule R (`F1`, `F2`, `F3`, `F6`): (1) migrate remaining `agiFloor`-gated forms to `filesWhenItsLines`, (2) audit age-65 checks reading `bornBeforeJan2_1961` directly instead of `reached65ByDeath`, (3) audit credit/deduction forms omitting nonresident/dual-status alien checks, and (4) centralize Schedule 3 Credit Limit Worksheet `creditsGap`/`creditsWait` guards across nonrefundable credits.
- Merged: PR #808 (Schedule J, Hydrogen High: F8 `gap reported`; prevents silent $450+ base-year tax miscomputation when `share.netCapitalGain > 0` and Form 4952 line 4g `investmentIncomeElection > 0`).
- Cross-form worksheet shortcut pattern (seen by `schedule-j-F8`): wherever a QDCG shortcut substitutes for the Schedule D Tax Worksheet or pools qualified dividends with net capital gain before subtracting an election/adjustment, every trigger of the full Schedule D Tax Worksheet (not only 28% or unrecaptured § 1250 gain) must be guarded when those inputs are accepted.
- On Form 8379 line 13a, Form W-2 box 1 wages that go on Schedule 1 (inmate pay, a nonqualified pension) have no owner.

## Seen by Checkpoint 2 fixes

- [8995-a-schedule-a #810] `qbiIncomeMayExceedThreshold` (`engine/src/federal/qbi/incomeBound.ts`) — which still gates Form 8995 vs. Form 8995-A (`qbi/whichForm.ts`), Form 8995-A W-2/UBIA missing-input prompts (`8995-a/resolveInfo.ts`), and SSTB qualified PTP income checks (`qbi/reitPtpIncome.ts`) — omits `householdEmployeeWages` (`1040` line 1b) and `medicaidWaiverPayments` (`1040` line 1d) from `magiUpperBound` (`8960/mustFile.ts`) and subtracts `certainStandardDeduction` without checking `dualStatusAlien` (`1040` line 12c).
- [8915-f #814] Downstream forms that call pure pre-resolver helper functions to avoid import cycles (the pattern that caused Form 8606 and CA FTB 3805P to ignore `form8915FGap` in F4) can silently read unguarded or double-counted amounts whenever return-level gap checks live only inside the source form's `resolve*Info` module instead of a shared gap-returning helper.
- [family-8858 #816] Several other international forms still call the 3-decimal calendar-year-only `yearlyAverageRate()` for IRC §§ 986(a)/989(b) average exchange rates instead of a shared H.10 business-day simple average under 26 CFR § 1.989(b)-1 (`engine/src/federal/5471-schedule-e/rates.ts`, `engine/src/federal/5471-schedule-i-1/conversion.ts`, `engine/src/federal/5471-schedule-m/averageRate.ts`, `engine/src/federal/8865/translate.ts`, and `engine/src/federal/1118/deemedPaid.ts`).
- [8853 #812] When tightening zero-dollar early-return guards (like 8853-F7) on multi-fact sections, ensure that explicitly stated `0` suppresses filing/requirements while `undefined` still reports the missing key whenever companion section facts (such as coverage periods) are already present.
- [batch-01 #817] Multiple other California credit forms still enforce stale Schedule P (540) line-8 caps in Section A2 (`3831`, `3554`, `3814`, `3821`, `3820`, `3808`, `3547`, `3540`) and line-18 caps in Section B2 (`3805z`, `3809`, `3531`, `3592`, `3835`, `3503`, `3540`) even though Schedule P now fills lines 6–9 and 16–19, and several forms (such as `3840`) likely share 3872-F2's hardcoded blank header fields for `RETURN_HEADER_KEYS` (`additional_information`, `private_mailbox`, and `foreign` address).
- [batch-02 #818] Form 3800 Part IV `carryoverGap()` in `engine/src/federal/3800/sources.ts` enforces only the general 20-year carryforward floor (`originYear < 2005`) and per-line carryback limits, and does not check line-specific origin-year windows on other Part IV rows (such as pre-2007/pre-2008 lines `2b`, `2j`, `2l`, `2m`, post-2007 line `4d`, or 2010-only ESBC line `4y`).
- [batch-03 #819] - Missing Form 7220 (Prevailing Wage and Apprenticeship Verification and Corrections) affects ~12 clean-energy credit forms (`3468`, `7205`, `7210`, `7211`, `7213`, `7218`, `8835`, `8908`, `8911`, `8933`) that currently apply the 5x PWA multiplier without generating or guarding mandatory Form 7220 under 26 CFR § 1.45-12(a).
- [batch-04 #821] Other business credit forms in `BUSINESS_CREDIT_REDUCTIONS` (such as Forms 5884, 8844, 8846, 8881, 8882, 8896, and 8941) rely on `lessOne` flooring Schedule C expense lines at $0 rather than checking remaining post-prior-credit expenses or cross-credit expense overlap on the same `(businessKey, line)` like Forms 8820, 8826, and 6765 now do.

## Seen by Checkpoint 3 fixes

- [batch-05 #822] Forms that apply annual dollar thresholds to a tax year (like Form 8873's $5M foreign economic process test) rarely check `DATE_OF_DEATH_KEYS` for IRC § 443(a)(2) decedent short tax years, and forms sharing an eligibility predicate across multiple forms (like Form 5713 Schedule A reading Form 8873 facts) can silently drift unless routed through a single shared helper in `engine/src/facts/kinds/`.
- [batch-06 #823] Thirty-eight other California forms under engine/src/state/ca/ (including 3461, 3503, 3506, 3507, 3521, 3523, 3531, 3540, 3541, 3547, 3548, 3554, 3568, 3592, 3800-ca, 3801, 3801-cr, 3805e, 3805v, 3805z, 3807, 3808, 3809, 3814, 3820, 3821, 3831, 3835, 3853, 3870, 3913, 4197, 5805f, 5870a, schedule-d-1, schedule-d-540nr, schedule-g-1, schedule-r-ca, and schedule-s) still call namesOnReturn(info) instead of namesOnCaliforniaReturn(info) for their header name, and engine/src/federal/8858/DECISIONS.md has a Prettier-padded "| # |" header that currently breaks npm run decisions.
- [schedule-eic #824] `engine/src/state/ca/3532/qualifyingPerson.ts` and `engine/src/federal/8814/parent.ts` check the closed `QUALIFYING_CHILD_RELATIONSHIPS.has(...)` set directly instead of `isQualifyingChildRelationship(...)`, so they still reject valid IRC § 152(c)(2) relationship variants like `"eligible foster child"`, `"step-son"`, `"halfbrother"`, and `"great-great-grandchild"`.
- [3504 #826] FTB 3506 (`engine/src/state/ca/3506/resolveInfo.ts:47-64`, `bindings.ts:124-126`): Line 1f (`0.line.1f_address_where_care_provided_provider1/2`, labeled "Post Office Box not acceptable") falls back to `identity.address.*` (the mailing address) for a household employee without checking `decisions.scope.mailing_same_as_principal_residence` / `identity.principal_residence` or rejecting P.O. boxes.
- [3531 #828] In FTB 3592 (`engine/src/state/ca/3592/resolveInfo.ts:71`) and FTB 3503 (`engine/src/state/ca/3503/resolveInfo.ts:121`), `collegeAccessCreditFactKeys` and `naturalHeritageCreditFactKeys` read `num(...) ?? 0 > 0` on scalar carryover facts, so a non-numeric or invalid recorded carryover fact silently evaluates as 0 and drops the form instead of triggering `missingInputs` (the scalar parallel to `3531-F2`).

## Seen by Checkpoint 4 fixes

- [3523 #829] Other California forms that bind header names with `namesOnReturn(info)` instead of `namesOnCaliforniaReturn(info)` while keeping header fields active under `withRdpPartnerGaps` (noted in the audit as parallel to FTB 3803, 3804-CR, and 3503), and other California credit forms governed by R&TC section 17039(e)(3)'s single-credit / equal-division rule for married filing separately returns without an MFS guard.
- [3592 #830] Earlier Section B2 credit forms in the chain—specifically FTB 3531 (`engine/src/state/ca/3531/creditUsed.ts:48`), FTB 3805Z (`engine/src/state/ca/3805z/creditUsed.ts:35`), FTB 3809 (`engine/src/state/ca/3809/creditUsed.ts:48`), FTB 3835 (`engine/src/state/ca/3835/creditUsed.ts:45`), and FTB 3503 (`engine/src/state/ca/3503/creditUsed.ts:57`)—still cap `SECTION_B2_LAST_LINE` / `LAST_SECTION_B2_LINE` at 18, and numerous California forms (including `3503`, `3531`, `3548`, and `3835`) still bind header names with `namesOnReturn(info)` instead of `namesOnCaliforniaReturn(info)`.
- [3568 #831] Over 35 other California form bindings under `engine/src/state/ca/*/bindings.ts` (including 3503, 3506, 3507, 3521, 3523, 3531, 3540, 3541, 3547, 3548, 3554, 3592, 3800-ca, 3801, 3801-cr, 3805e, 3805v, 3805z, 3807, 3808, 3809, 3814, 3820, 3821, 3831, 3835, 3853, 3870, 3913, 4197, 5805f, 5870a, 3461, schedule-d-1, schedule-d-540nr, schedule-g-1, schedule-r-ca, and schedule-s) still call `namesOnReturn(info)` (federal filing status) instead of `namesOnCaliforniaReturn(info)` for header taxpayer names.
- [8995-a-schedule-b-group #832] Schedule A (Form 8995-A) (`engine/src/federal/8995-a-schedule-a/lines.ts:105`) slices `partIBusinesses` to 3 columns without a `FOUR_OR_MORE_GAP` guard, so a 4th+ Part I business that is an in-range SSTB makes `scheduleAColumnOf` return `undefined` and silently blanks downstream Form 8995-A reads instead of reporting an unsupported gap.
- [3870 #834] Over 30 other California forms under `engine/src/state/ca/` (including `3507/bindings.ts`, `3503/bindings.ts`, `3531/bindings.ts`, `3540/bindings.ts`, `3541/bindings.ts`, `3547/bindings.ts`, `3548/bindings.ts`, `3592/bindings.ts`, `3814/bindings.ts`, `3800-ca/bindings.ts`, `3805v/bindings.ts`, `3853/bindings.ts`, and `schedule-s/bindings.ts`) still bind their header name with federal `namesOnReturn(info)` instead of `namesOnCaliforniaReturn(info)`.
- [3821 #835] Sibling California Schedule P Section A2 credit forms (`3548`, `3820`, `3808`, `3814`, `3831`, `3540`) and `3507` still retain one or more of the same three stale patterns—calling federal `namesOnReturn` instead of `namesOnCaliforniaReturn` (`3507/bindings.ts`), stopping at Schedule P Section A2 line 8 instead of line 9 (`3814`, `3820`, `3808`, `3540`), and short-circuiting on Form 540 line 35 > $5,000,000 instead of checking whether `schedule-p/businessCreditLimit.ts` actually disallowed the credit (`3548`, `3820`, `3814`, `3831`).
- [3913 #836] `withRdpPartnerGaps` in `engine/src/state/ca/schedule-rdp/rdpFiling.ts` exempts every key with `"header"` in its first two segments as an identity field, which also leaves non-identity substantive fields under `0.header.*` unguarded on RDP filings in other California forms such as `form-3514` (`0.header.separated_spouse_eitc`) and `form-3541` (`0.header.refundable_program_4_0_election` and the program checkboxes).
- [6765 #838] In engine/src/state/ca/3885a/amortization.ts, `isResearchCost` checks exact equality against `["174", "174A"]` after normalizing `codeSection`, so subsection-suffixed entries like `"174A(c)"` or `"174(b)"` (which normalize to `"174AC"` / `"174B"`) are missed by FTB 3885A's California research amortization check.
- [5884 #839] Forms 8844, 8932, and 8994 detect wage-shortfall gaps in their form resolvers (`8844/resolveInfo.ts`, `8932/resolveInfo.ts`, `8994/resolveInfo.ts`), yet their fact-layer reduction helpers (`empowermentZoneFigures`, `differentialWageCreditByActivity`, `paidLeaveFigures`) still reduce Schedule C line 26 / Schedule F line 22 while gapped (and Forms 8932/8994 emit a Form 3800 `DECISION_CONFLICT_GAP` when `must_file_* = false` without placing a corresponding declined-form hold on Schedule C/F).
- [family-5471-core #840] Form 1116's `otherForeignIncome.ts` calls `form5471Section951aInclusion({ form5471 })` without forwarding `filingStatus`, SSNs, or `form5471BoycottSubpartFGap` (so Item H spouse-shareholder and Form 5713 Schedule C CFC boycott subpart F guards do not reach Form 1116), and Form 5471 Schedule M still uses the 3-decimal calendar-year-only IRS average rate instead of the H.10 business-day average.

## Seen by Checkpoint 5 fixes

- [7211 #841] `trustsWithCredit()` in `engine/src/federal/8586/passThroughCredits.ts:61`, `engine/src/federal/8835/passThroughCredits.ts:62`, and `engine/src/federal/7207/passThroughCredit.ts:46` uses the same `(item.amount ?? 0) !== 0` filter as 7211-F1, silently dropping statement-only (`amount: undefined`) Form 1041 Schedule K-1 credit items instead of returning `TRUST_GAP`.
- [8833 #843] Form 1116 line h (`0.header.h_resident_of_country`) in `engine/src/federal/1116/resolveInfo.ts:174-177` similarly checks only `identity.address.state` and does not read `RETURN_HEADER_KEYS.foreignAddress` (`identity.address.foreign`), falling back to `unsupported(NO_RESIDENCE)` when a taxpayer resides abroad.
- [7204 #844] Schedule C (Form 1116) Part V (`engine/src/federal/1116-schedule-c/plan.ts:234-248`) reads `value.referenceId` from the same `ContestedForeignTaxValue` without checking ASCII alphanumeric format, length, or uniqueness across Part V rows, and `statedSources` in Form 1116 (`engine/src/federal/1116/sources.ts:184-200`) includes stated foreign taxes without checking whether non-contested cash-basis `datePaid` values fall in 2025.
- [8846 #846] `BUSINESS_CREDIT_REDUCTIONS` in `engine/src/facts/kinds/activitiesOnReturn.ts` configures California conformity per credit via `californiaAddsBack` booleans, where other federal business credits (such as Form 8881, Form 8882, Form 8896, and Form 8900) remain set to `false` and should each be checked against Cal. R&TC §§ 17201 and 17024.5(b)(9).
- [8882 #848] Several other business credits in `BUSINESS_CREDIT_REDUCTIONS` — including Forms 8896 (`federal/8896/figures.ts`), 8900 (`federal/8900/figures.ts`), 8908 (`federal/8908/figures.ts`), and 8941 (`federal/8941/figures.ts`) — as well as `creditBasisScope` (`federal/4562/creditBasis.ts`) still check their deduction or asset-cost limits against unreduced `statedBusinessesOnReturn` rather than `placedOn` (and lack cross-credit overlap guards on shared lines/assets), so earlier credit reductions on the same line or asset are not reflected in their placement checks.
- [3596 #849] Federal Form 8867 (`engine/src/federal/8867/resolveInfo.ts` and `bindings.ts`) mirrors 3596-F2 and part of 3596-F3—its `STATED_KEYS` ignores `return_preparer.paid_preparer` (omitting Form 8867 on paid-prepared returns that record only the signing preparer) and its `filesOnlyWithAmountOn` overrides an explicit `decisions.scope.must_file_8867 = true` when no benefit box ends up checked.
- [family-8933 #850] Across multi-schedule credit/certification form families, check for raw string equality on TIN/EIN matching (without stripping hyphens), unguarded `split("-")` date formatters that yield `"undefined/undefined/"` on empty strings, and schedule-level certification/attestation checkboxes that print on the schedule without gating the parent form's credit or recapture lines.
- [5870a #851] California resolvers gated on `must_file_ca_540` (like `resolve5870AInfo`) can silently drop Schedule CA (540NR) adjustments when `540nr/californiaForms.ts` relies solely on `mustFile` and `schedule-ca-540nr` bindings wrap `assumedNone` catch-alls; sharing eligibility/de minimis helpers directly with the federal counterpart (Form 4970) avoids divergence where California conforms to the IRC.
- [3835 #852] Any credit form with both an unsupported multi-instance/separate-form guard and an early `available <= 0` short-circuit or credit-only trigger check (especially alongside recapture lines) should verify that separate-form unsupported flags fire before `<= 0` returns and propagate on recapture lines.
- [8611 #853] Forms 8697 (`engine/src/federal/8697/plan.ts:182`) and 8866 (`engine/src/federal/8866/plan.ts:122`) pass `value.filedAndPaidOn` straight into `interestEndDate` (`engine/src/federal/8697/interest.ts:25-29`) without checking `utcDate(value.filedAndPaidOn)` first, so a malformed `filedAndPaidOn` string silently falls back to the April 15 due date and overstates look-back interest instead of surfacing a gap or validation error.

## Seen by Checkpoint 6 fixes

- [family-8865 #856] Informational/international schedules that compute taxable recognized gain or trigger companion schedules (such as Schedules H and O, and Category 1 Form 8865 Schedule K capital gains) can silently omit income from Form 1040 or fail to trigger companion forms when they read only their own fact category instead of cross-checking linked sale facts and upstream schedule flags, and any multi-owner foreign-reporting form resolver should uniformly apply filing-status spouse filtering (`owner !== "spouse"` on non-joint returns) as Form 8938 and Form 8833 already do.
- [8896 #858] `engine/src/federal/8826/coordination.ts` (`otherCreditExpensesByLine`, line 181) and `engine/src/federal/8882/coordination.ts` (`otherCreditExpensesByLine`, line 201) still call `lowSulfurDieselFigures(facts, joint)` without `placedOn`, so if an earlier credit exhausts the deduction line and causes Form 8896 to gap under 8896-F2, Forms 8826 and 8882 can still count Form 8896's unplaced `line6` reduction in `otherCreditExpensesByLine`.
- [family-5471-rest #847] Computing multi-day H.10 average rates (`averageRate`) inside per-field form bindings rather than once per copy in `resolveInfo`/`copies` causes severe quadratic slowdowns on grid-heavy schedules; `5471-schedule-e`, `5471-schedule-h`, `5471-schedule-i-1`, and `8858` already precompute per copy, so any future schedule adopting H.10 averages should follow that same per-copy precomputation pattern.

## Seen by Checkpoint 7 fixes

- [8932 #860] Other IRC § 280C(a) employment-credit forms (Forms 5884, 8844, and 8994) share the same cross-credit wage-reduction interaction against Schedule C line 26 / Schedule F line 22 where checking only a single form's credit against pre-credit stated wages can allow combined § 280C(a) reductions to clamp silently at $0 in `activitiesOnReturn.ts` / `schedule-f/expenses.ts`.
- [3503 #861] Other California Schedule P (540) Section B2 credit modules — `engine/src/state/ca/3531/creditUsed.ts` (`SECTION_B2_LAST_LINE = 18`), `engine/src/state/ca/3809/creditUsed.ts` (`SECTION_B2_LAST_LINE = 18`), `engine/src/state/ca/3835/creditUsed.ts` (`SECTION_B2_LAST_LINE = 18`), and `engine/src/state/ca/3801-cr/creditUsed.ts` (`SECTION_B2_LINES = [16, 17, 18]`) — still stop at line 18 even though `engine/src/state/ca/schedule-p/sectionB2.ts` already supports lines 16–19.
- [8908 #859] Form 7220 (PWA verification) is unimplemented across ~12 prevailing-wage credit forms (parallel to 3468-F1, 7211-F9, 7213-F2, and 7218-F1), and other business credit forms that reduce depreciable asset basis in activitiesOnReturn.ts should likewise verify remaining business-use basis after prior credit reductions rather than gross asset cost.
- [family-1118 #862] Schedule C (Form 5713) international boycott reductions should be checked for similar missing cross-form guards on other foreign tax credit or deferral forms (e.g., Form 1116 or IC-DISC / Subpart F schedules) beyond Form 1118 and CFC Subpart F, and other forms that match prior tax years by 4-digit calendar year should be audited for fiscal-year and short-tax-year collisions like 1118-schedule-l-F4/F5.
- [3547 #864] Sibling California credit deduction-reduction helpers in `engine/src/state/ca/3814/deductionReduction.ts:60`, `engine/src/state/ca/3831/deductionReduction.ts:42`, and `engine/src/state/ca/3820/deductionReduction.ts:58` still unconditionally return their pass-through K-1 credit on Schedule CA line 5 column C without checking whether `caK1ScheduleEAdjustment` (California Schedule K-1 column (c)) is already stated, creating the same Schedule CA line 5 double-counting bug fixed in 3547-F3.
- [3541 #865] Other California credit forms using `withRdpPartnerGaps` (which exempts all `0.header.*` fields) or calling `namesOnReturn` instead of `namesOnCaliforniaReturn` may leave header checkboxes unguarded on RDP filings or drop the second RDP partner's name, and non-Schedule-P business credit paths across California credit forms should be checked for the aggregate $5,000,000 business credit limit.
- [3800-ca #868] Federal Form 8615 (`engine/src/federal/8615/childReturn.ts:83-87`) similarly omits modeled Form 1065 Schedule K-1 box 4a `guaranteed_payment_services` from `earnedIncome` on line 1 (mirroring 3800-ca-F4).
- [3554 #867] `engine/src/state/ca/3547/creditUsed.ts`, `3808/creditUsed.ts`, `3814/creditUsed.ts`, `3820/creditUsed.ts`, and `3831/creditUsed.ts` still hardcode `LAST_SECTION_A2_LINE = 8` even though `schedule-p/sectionA2.ts` already fills lines 6–9 (same stale line-8 cap as 3554-F1 and 3548-F2).

## Seen by Checkpoint 8 fixes (so far)

- [family-5713 #871] Form 5713 Schedule B (`engine/src/federal/5713-schedule-b/lines.ts:84-95`, `unsettledOperations`) requires every `report.operations` entry to appear in `international_boycott.attributed_amounts` without excluding `outsideBoycottingCountry === true` operations, mirroring `5713-schedule-a-F4` under the same IRC § 999(b)(1) geographic scope rule.
- [3805z #869] Merging PR #865 (3541) with 3805z confirmed a recurring cross-form pattern where California business credit forms that guard only own-credit > $5,000,000 (like 3541/creditUsed.ts on line 110) behave differently from forms that guard Form 540 line 35 > $5,000,000 (3805z, 3807, 3809) when combined on a high-tax return without Schedule P or with FTB 3870.
- [3814 #872] Remaining Schedule P (540) Section A2 credit forms (e.g., 3540/scheduleLine.ts and other Section A2 credits not yet updated alongside 3547, 3548, 3554, 3814, and 3821) still cap LAST_SECTION_A2_LINE at 8 even though schedule-p/sectionA2.ts fills lines 6 to 9.
- [5074 #874] In `engine/src/federal/schedule-1/answers.ts` and `engine/src/federal/schedule-1/answerBindings.ts`, `iraAnswers` only reads `retirement.traditional_ira.taxpayer`, so on a joint return where only the spouse made traditional IRA contributions (`retirement.traditional_ira.spouse`), `schedule-1.1.line.20` itself stays blank rather than returning `unsupported(JOINT_RETURN_GAP)`.
- [7207 #875] Facility location matching in `engine/src/federal/8835/copies.ts` (`differs()`) short-circuits on raw unnormalized `address !== address` without checking `coordinates` (exact same bug as 7207-F2), while `engine/src/federal/7210/facility.ts`, `engine/src/federal/7211/copies.ts`, and `engine/src/federal/electricityFacilities.ts` compare addresses using only `.trim().toLowerCase()` without punctuation or street-abbreviation normalization (and `7211/copies.ts` and `electricityFacilities.ts` compare coordinates without 6-decimal rounding).
- [family-1116-sched #866] Widening an info field from `number | undefined` to `number | Unsupported | undefined` (like `category.carryover`) requires auditing downstream cross-form guards (such as Schedule A's `boycottForeignTaxDeductionGap`) so `Unsupported` is treated as undetermined rather than `0` or causing TS2365, and tests that synthesize Form 5713 `international_boycott.report` fixtures must set `ownsIcDiscStock: false` and `controlsCorporation: false` to avoid tripping Form 1040 line 3b's IC-DISC boycott guard.


## Seen by Phase 2 fixes

- [8689 #876] Form 2210 (`engine/src/federal/2210/returnAmounts.ts:139,162`) still reads `NOT_DISTRIBUTION_TAX_FIELDS` (copy-0-only Form 5329 Parts III–IX fields) to subtract non-distribution taxes from Schedule 2 line 8 on Form 2210 line 2, sharing the same joint-return second-spouse omission fixed in 8689-F2.
- [3808 #870] `LAST_SECTION_A2_LINE = 8` is still present in `engine/src/state/ca/3554/creditUsed.ts`, `engine/src/state/ca/3814/creditUsed.ts`, `engine/src/state/ca/3820/creditUsed.ts`, and `engine/src/state/ca/3831/creditUsed.ts`, and `engine/src/state/ca/3807/resolveInfo.ts` similarly ignores `row.percentage` on `TRADE_LINES` rows (`rowOf` / `needsSectionA`).
- [8994 #877] - In [engine/src/federal/8826/coordination.ts](file:///Users/andrewcole/attain-finance/project-merrilin/.claude/worktrees/law-fix-8883/engine/src/federal/8826/coordination.ts#L90-L93), `otherCreditExpensesByLine` adds Form 5884 wages directly from `readWorkOpportunityEmployees(facts).employees` without guarding on `workOpportunityGap(facts, joint) === undefined` (unlike [engine/src/federal/8882/coordination.ts](file:///Users/andrewcole/attain-finance/project-merrilin/.claude/worktrees/law-fix-8883/engine/src/federal/8882/coordination.ts#L112-L117)).
- [schedule-g-1 #881] Federal Form 4972 (`engine/src/federal/4972/copies.ts`) rejects only IRA/Roth codes (`J`, `Q`, `T`) and corrective codes (`8`, `P`, `E`) on Form 1099-R box 7, allowing other disqualifying nonqualified/rollover/loan/ESOP/IRA codes (`5`, `6`, `9`, `C`, `D`, `F`, `G`, `H`, `K`, `L`, `N`, `R`, `S`, `U`, `W`, `Y`) through into Form 4972.
- [family-8911 #883] Form 7220 (Prevailing Wage and Apprenticeship requirements) is not yet modeled across the ~12 PWA-eligible credit forms (8911-schedule-a-F2 alongside 7211-F9, 7213-F2, and 7218-F1), and other child schedules whose parent form uses `filesOnlyWithAmountOn` can reuse the new `FormSpec.filesOnlyWith` mechanism to prevent orphaned schedules.
- [3540 #884] - In engine/src/state/ca/540/otherTaxes.ts, line63OtherTaxesCreditRecapture still passes FTB 3554 line 27, FTB 3835 line 7, and FTB 3531 line 10b directly into sumOrBlank without checking recaptureUnknown, historicRehabRecaptureWaits(info), or competesRecaptureWaits(info) (which line64TotalTax checks at lines 150-155), causing the same partial-sum lock bug on Form 540 line 63 when one of those recapture forms waits alongside another populated line 63 tax.
- [965-a #885] Multi-year deferral/installment resolvers across the engine should consistently check `DATE_OF_DEATH_KEYS` via `readDateOfDeath` (including guarding single-spouse 2025 deaths on MFJ returns when liability/item ownership is unstated and ignoring 2026 deaths) so deceased taxpayers do not silently continue multi-year spreads past death.
- [3807 #888] Sibling California zone forms FTB 3805Z (`engine/src/state/ca/3805z/figures.ts`) and FTB 3809 (`engine/src/state/ca/3809/figures.ts`) similarly lack pre-2008 15-year NOL carryover expiration guards, same-year NOL exclusivity guards under R&TC § 17276.7(d), and multiple-business separate-form guards.
- [2555 #889] In `engine/src/federal/5329/taxTotals.ts`, `rothMagiOf` still reads `form-8815.0.line.14_excludable_bond_interest` and `form-8839.1.line.30_total_excluded_benefits` through `ADD_BACK_FIELDS.map((id) => sum(form[id]))`, which coerces a waiting Form 8815 or Form 8839 line (`undefined`) to `$0` instead of holding Form 5329 Part IV and Schedule 2 line 8 until those forms settle.
- [3809 #890] FTB 3805Z (`engine/src/state/ca/3805z/figures.ts:111-122`) still accepts positive pre-2008 15-year EZ NOL carryovers without an expiration guard, and neither FTB 3805Z (`3805z/figures.ts:111-122`) nor FTB 3807 (`3807/figures.ts:127-150`) guards Worksheet II line 1 when the return reports Schedule A / Schedule CA Part II casualty losses, disaster losses, or itemized business deductions.
- [3831 #891] FTB 3820 (`engine/src/state/ca/3820/deductionReduction.ts:58` and `creditUsed.ts:59-61`) still has the same two bugs fixed in 3831-F1 and 3831-F2 (unconditionally adding K-1 pass-through credit line 7 to Schedule CA line 5 column C and blocking passive K-1 code 246 credits with a spurious FTB 3801-CR gap), and FTB 3541 (`engine/src/state/ca/3541/types.ts:29-39`) puts substantive credit-program/election checkboxes under `0.header.*` that bypass `withRdpPartnerGaps` via `isIdentityField` just like 3831-F7.
- [3521 #892] `engine/src/state/ca/schedule-s/returnAmounts.ts:48-76,129-151` (`californiaTaxLiability` for Schedule S line 2) reads `"form-540.line.46_renters_credit"` directly without checking `rentersCreditWaitsOnReturn(read, info)` (locking Schedule S line 2 with $0 renter's credit while an incomplete renter's credit record is waiting, the exact same bug as 3521-F6) and also omits Section B1 `householdCreditsOnReturn` from `otherCredits`.
- [3820 #893] - In engine/src/state/ca/schedule-ca/answerLines.ts and engine/src/state/ca/3547/deductionReduction.ts, FTB 3547 still carries the same pass-through Schedule CA line 5 deduction-reduction double-count and FTB 3801 guard pattern removed from FTB 3820 (and earlier FTB 3814); additionally, other modeled California business credits (FTB 3554, 3831, 3523, 3507, 3548) do not reciprocally check same-expenditure overlap against FTB 3820 or one another.
- [3853 #886] Downstream California forms that still gate on historical Schedule CA gaps or bypass Schedule CA lines (similar to 3853-F4) should be checked whenever Schedule CA Part I/II lines gain full support, and forms using `dependent.placedWithYou` or `date_of_death` facts (similar to 3853-F6) should verify they read those existing identity/dependent fields rather than only `dob`.
- [4197 #894] `engine/src/federal/schedule-se/person.ts` (lines 110 and 131) calls `farmsOnReturn` and `businessesOnReturn` directly without `withDeclinedWorkOpportunityBusinesses` / `withDeclinedWorkOpportunityFarms` (`federal/5884/declined.ts`), so a return with `decisions.scope.must_file_5884 = false` and Form 5884 employee facts can compute Schedule SE self-employment income from reduced wages without seeing `wageCreditGap`.
- [5805f #895] FTB 5805 (engine/src/state/ca/5805/outcome.ts and resolveInfo.ts) exhibits the same cross-form gaps as 5805f-F1, F2, F4, F5, and F6: Part II omits Form 540 line 63 IRC § 453A interest, payments() omits ca_payments.k1_estimated_tax (Form 540 line 72), outcome.ts does not guard Schedule X amended returns, resolveInfo.ts does not ask prior_year.ca_no_liability_full_year when prior_year.ca_no_twelve_month_return is true, and resolveInfo.ts silently drops a blank-explanation ca_estimated_tax_penalty.waiver (while still triggering mustFileFallbacks on it) rather than waiting on it in missingInputs/outcome.ts.
- [schedule-r-ca #896] Side-channel `FilingInfo` reconciliations (like `scheduleRCaColumnE` before this fix) bypass `form[...]` and `gapsOnRead.ts`, so any downstream line that reads a precomputed resolver field without also propagating gap/incomplete states or reading the upstream form field can silently accept a stated `$0` when the upstream form has an unsupported gap.
- [3532 #897] Taxpayer dependent-of-another status is split across separate fact keys (`ca_return.claimable_as_dependent`, `eic.claimable_as_dependent`, `child_unearned_income.claimable_as_dependent`, etc.), so CA forms that read only `CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer` (e.g., `schedule-p/statedInputs.ts`, `540-2ez/resolveInfo.ts`, and `3532/qualifyingPerson.ts`) can miss a `true` answer recorded under another key unlike `540/answers.ts` and `1040/answers.ts`.
- [family-8936 #887] Form 8863 (`engine/src/federal/8863/credit.ts` `worksheetOf`) omits `dependentCareCreditGap` and upstream Schedule 3 wait checks, and Form 5695 (`engine/src/federal/5695/limits.ts` `partILimitOf` and `engine/src/federal/5695/sectionBTotals.ts` `line31`) omits upstream Schedule 3 wait checks, allowing waiting credits (such as Form 2441 or Form 8863) to be silently summed as `$0` in their credit limit worksheets.
- [3805v #898] `californiaBusinessLosses` in `engine/src/state/ca/3461/mustFile.ts` omits negative California K-1 Schedule E adjustments (`californiaScheduleEAdjustment` subtractions on Schedule CA line 5 column B) when bounding California business losses for FTB 3461's must-file threshold.
- [540-2ez #899] Form 540 shares three of the same California bugs fixed here: `state/ca/540/contributions.ts` omits Code 400 age-65+/senior-credit eligibility and the $153/$306 cap (like 540-2ez-F33), `state/ca/540/lines.ts:139` awards full HOH renter's credit when `homeownersExemption === "spouse"` without checking `separateResidencesAllYear` (like 540-2ez-F31), and `state/ca/540/exemptions.ts:114-126` ignores `datesOfDeath`/`reached65ByDeath` on line 9 senior exemptions (like 540-2ez-F8).
- [8835 #900] Form 8586 (`engine/src/federal/8586/passThroughCredits.ts:61`) still filters Form 1041 K-1 box 13 code C items with `(item.amount ?? 0) !== 0` (silently dropping statement-only trust credits, identical to 8835-F13/7207-F15/7211-F1), and Form 7211 (`engine/src/federal/7211/copies.ts:85-103`) still compares Form 3468 locations with un-normalized addresses, un-rounded coordinates, and no unknown-location guard (parallel to 8835-F3/7207-F2).
- [3506 #901] Schedule K-1 (Form 1065) box 13 code O (`other_deduction` / `dependent_care`) still has no route in `engine/src/federal/passThrough/routing.ts`, so Schedule E line 41 remains unsupported and deductible partnership dependent care benefits from Form 2441 line 24 are not yet carried to Schedule E line 28 column (i); separately, other California AGI-threshold forms (e.g., Form 540 renter's credit and FTB 3514) should be checked for FTB 3504 exempt military pay AGI refiguring under FTB Pub. 1001.
- [8941 #902] Single-instance, single-activity business credit facts in other general business credit forms (e.g., `8826`, `8882`) share the same architectural risk as 8941-F1/F2 whenever a sole proprietor runs multiple aggregated Schedule C/F activities or MFJ spouses qualify for separate employer-group filings.
- [8912 #903] Sibling tax-limit credit worksheets in `engine/src/federal/8911/credit.ts` (`netRegularTaxOf`), `engine/src/federal/8834/credit.ts` (`netRegularTaxOf`), and `engine/src/federal/8859/creditLimit.ts` (`taxLiabilityLimitOf`) still lack `creditsWait` checks across their prior-credit Schedule 3 source forms (and Form 8859 also lacks an `info.foreignTax?.taxesWaiting` check), so waiting upstream credit forms can be read as $0 while their answers are incomplete.
- [3468 #904] Other forms that grant the 5x prevailing-wage/apprenticeship multiplier or link depreciable property to Form 4562 (and any clean-energy credit interacting with Form 8933 or Form 7220) should be checked for missing Form 7220 guards, post-section-179 basis checks, and same-facility double-claim guards.
