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


## Seen by Checkpoint 4 fixes

- [3523 #829] Other California forms that bind header names with `namesOnReturn(info)` instead of `namesOnCaliforniaReturn(info)` while keeping header fields active under `withRdpPartnerGaps` (noted in the audit as parallel to FTB 3803, 3804-CR, and 3503), and other California credit forms governed by R&TC section 17039(e)(3)'s single-credit / equal-division rule for married filing separately returns without an MFS guard.
- [3523 #829] Other California forms that bind header names with `namesOnReturn(info)` instead of `namesOnCaliforniaReturn(info)` while keeping header fields active under `withRdpPartnerGaps` (noted in the audit as parallel to FTB 3803, 3804-CR, and 3503), and other California credit forms governed by R&TC section 17039(e)(3)'s single-credit / equal-division rule for married filing separately returns without an MFS guard.
- [3592 #830] Earlier Section B2 credit forms in the chain—specifically FTB 3531 (`engine/src/state/ca/3531/creditUsed.ts:48`), FTB 3805Z (`engine/src/state/ca/3805z/creditUsed.ts:35`), FTB 3809 (`engine/src/state/ca/3809/creditUsed.ts:48`), FTB 3835 (`engine/src/state/ca/3835/creditUsed.ts:45`), and FTB 3503 (`engine/src/state/ca/3503/creditUsed.ts:57`)—still cap `SECTION_B2_LAST_LINE` / `LAST_SECTION_B2_LINE` at 18, and numerous California forms (including `3503`, `3531`, `3548`, and `3835`) still bind header names with `namesOnReturn(info)` instead of `namesOnCaliforniaReturn(info)`.
- [3568 #831] Over 35 other California form bindings under `engine/src/state/ca/*/bindings.ts` (including 3503, 3506, 3507, 3521, 3523, 3531, 3540, 3541, 3547, 3548, 3554, 3592, 3800-ca, 3801, 3801-cr, 3805e, 3805v, 3805z, 3807, 3808, 3809, 3814, 3820, 3821, 3831, 3835, 3853, 3870, 3913, 4197, 5805f, 5870a, 3461, schedule-d-1, schedule-d-540nr, schedule-g-1, schedule-r-ca, and schedule-s) still call `namesOnReturn(info)` (federal filing status) instead of `namesOnCaliforniaReturn(info)` for header taxpayer names.
- [8995-a-schedule-b-group #832] Schedule A (Form 8995-A) (`engine/src/federal/8995-a-schedule-a/lines.ts:105`) slices `partIBusinesses` to 3 columns without a `FOUR_OR_MORE_GAP` guard, so a 4th+ Part I business that is an in-range SSTB makes `scheduleAColumnOf` return `undefined` and silently blanks downstream Form 8995-A reads instead of reporting an unsupported gap.
- [3870 #834] Over 30 other California forms under `engine/src/state/ca/` (including `3507/bindings.ts`, `3503/bindings.ts`, `3531/bindings.ts`, `3540/bindings.ts`, `3541/bindings.ts`, `3547/bindings.ts`, `3548/bindings.ts`, `3592/bindings.ts`, `3814/bindings.ts`, `3800-ca/bindings.ts`, `3805v/bindings.ts`, `3853/bindings.ts`, and `schedule-s/bindings.ts`) still bind their header name with federal `namesOnReturn(info)` instead of `namesOnCaliforniaReturn(info)`.
- [3821 #835] Sibling California Schedule P Section A2 credit forms (`3548`, `3820`, `3808`, `3814`, `3831`, `3540`) and `3507` still retain one or more of the same three stale patterns—calling federal `namesOnReturn` instead of `namesOnCaliforniaReturn` (`3507/bindings.ts`), stopping at Schedule P Section A2 line 8 instead of line 9 (`3814`, `3820`, `3808`, `3540`), and short-circuiting on Form 540 line 35 > $5,000,000 instead of checking whether `schedule-p/businessCreditLimit.ts` actually disallowed the credit (`3548`, `3820`, `3814`, `3831`).
- [3913 #836] - `withRdpPartnerGaps` in `engine/src/state/ca/schedule-rdp/rdpFiling.ts` exempts every key with `"header"` in its first two segments as an identity field, which also leaves non-identity substantive fields under `0.header.*` unguarded on RDP filings in other California forms such as `form-3514` (`0.header.separated_spouse_eitc`) and `form-3541` (`0.header.refundable_program_4_0_election` and the program checkboxes).
- [6765 #838] In engine/src/state/ca/3885a/amortization.ts, `isResearchCost` checks exact equality against `["174", "174A"]` after normalizing `codeSection`, so subsection-suffixed entries like `"174A(c)"` or `"174(b)"` (which normalize to `"174AC"` / `"174B"`) are missed by FTB 3885A's California research amortization check.
- [5884 #839] Forms 8844, 8932, and 8994 detect wage-shortfall gaps in their form resolvers (`8844/resolveInfo.ts`, `8932/resolveInfo.ts`, `8994/resolveInfo.ts`), yet their fact-layer reduction helpers (`empowermentZoneFigures`, `differentialWageCreditByActivity`, `paidLeaveFigures`) still reduce Schedule C line 26 / Schedule F line 22 while gapped (and Forms 8932/8994 emit a Form 3800 `DECISION_CONFLICT_GAP` when `must_file_* = false` without placing a corresponding declined-form hold on Schedule C/F).
- [family-5471-core #840] Form 1116's `otherForeignIncome.ts` calls `form5471Section951aInclusion({ form5471 })` without forwarding `filingStatus`, SSNs, or `form5471BoycottSubpartFGap` (so Item H spouse-shareholder and Form 5713 Schedule C CFC boycott subpart F guards do not reach Form 1116), and Form 5471 Schedule M still uses the 3-decimal calendar-year-only IRS average rate instead of the H.10 business-day average.
