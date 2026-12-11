# Triage of seen-elsewhere.md, lines 13 to 198

Checked against the code of this worktree (head cd5ebf81f). "gapsOnRead" means the engine rule in `engine/src/gapsOnRead.ts` (commits 13996e3ac and a4fef101a): a line that reads a gap through the form accessor is blank behind that gap. It does not cover a line that only waits (blank because an answer is missing). Paths are under `engine/src/` unless they start with `cade/` or `docs/`.

| # | Section (short) | The report, shortened to one line | Verdict | Severity | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | first lanes | 5329 iraAbsorbedPriorExcess reads copy 0 (the spouse's when only the spouse files) | open gap | | Only a joint return can have a spouse-only Form 5329, and a joint return makes Schedule 1 line 20 a gap (`federal/schedule-1/iraDeduction.ts:54` JOINT_RETURN_GAP); `federal/5329/receivers.ts:1-9` |
| 2 | first lanes | 8889: spouse's missing answers let the other line 3 go on without the family rule | fixed | | `federal/8889/results.ts:99-101` waits while the other spouse's answers wait |
| 3 | first lanes | 8889: spouse's absorbed prior-year excess stays a gap | fixed | | 8889-F7 (`federal/8889/priorExcess.ts`) |
| 4 | first lanes | 8960: Form 4835 farm rentals not a signal nor in the bound | fixed | | 8960 fix record, note (a); `federal/8960/mustFile.ts:159` |
| 5 | first lanes | 8960: line 8l personal property rent not a signal | fixed | | note (a); `federal/8960/mustFile.ts:245` hasOtherRentIncome |
| 6 | first lanes | 8960: Form 1040 lines 1b to 1h not in the MAGI bound | open bug | medium | `federal/8960/mustFile.ts:129-194`: no Form 8919 wages, household wages, line 1h amounts |
| 7 | first lanes | 8960 proposal: filesOnlyWithAmountOn line 15 | fixed | | `federal/8960/bindings.ts:158` |
| 8 | first lanes | 8960 line 4b keeps recharacterized self-rental K-1 income | fixed | | 8960 fix record, note (c) |
| 9 | first lanes | 6251-F2: a line 7 gap from Form 2555 reads as a blank line 11 | duplicate | | 6251-F2, "already fixed" (gapsOnRead) |
| 10 | first lanes | CA Schedule P files only on stated triggers | duplicate | | schedule-p-F2, fixed (`state/ca/schedule-p/whoFilesByLines.ts`) |
| 11 | first lanes | Schedule 1 line 26 / 1040 line 10 read a line 15 gap as blank | fixed | | gapsOnRead |
| 12 | first lanes | 8959 line 8 leaves out the spouse's SE income | fixed | | `federal/8959/bindings.ts:74-77` (withLaterScheduleSECopies) |
| 13 | first lanes | Form 172, FTB 3461, FTB 3805V loss totals miss 4797/4684/4835 and carried rental losses | fixed | | `federal/172/nolSources.ts:8-14`, `state/ca/3461/mustFile.ts:8,95-128`, `state/ca/3805v/resolveInfo.ts:41` |
| 14 | first lanes | qbi/excessBusinessLoss.ts comment "lines 2, 5 and 8" | not a bug | | comment only (`federal/qbi/excessBusinessLoss.ts:46`) |
| 15 | first lanes | Schedule 1 line 4 unsupported with neither form | fixed | | now assumedNone, read as nothing (`federal/schedule-1/bindings.ts:60`) |
| 16 | first lanes | schedule-e/partII.ts keeps its own copy of the box 4c rule | not a bug | | housekeeping; both copies give the same result (`federal/schedule-e/partII.ts:137`, `federal/passThrough/items.ts:442`) |
| 17 | first lanes | docs/rule-decisions.md not regenerated | not a bug | | housekeeping |
| 18 | first lanes | "merged: #687, #688 ..." | not a bug | | status line |
| 19 | first lanes | "started: 540nr; 1116 with 4952" | not a bug | | status line |
| 20 | first lanes | schedule-e: a day both rented and personal needs a third count | fixed | | `personalUseOnRentalDays`, schedule-e QUESTIONS.md item 6 |
| 21 | first lanes | schedule-e: real estate professional's line 43 counts a home rental | fixed | | `federal/schedule-e/totals.ts` homeParticipation, QUESTIONS.md item 10 |
| 22 | first lanes | schedule-eic/possible.ts treats personal-use days as an unbounded loss | not a bug | | conservative screen, no amount (`federal/schedule-eic/possible.ts:231-246`) |
| 23 | first lanes | schedule-a PR #694 status | not a bug | | status line |
| 24 | first lanes | 8949 PR #695 status | not a bug | | status line |
| 25 | first lanes | "running ... waiting ..." | not a bug | | status line |
| 26 | first lanes | deductions item state_income_tax has no amount keys | open bug | medium | `deductions/catalog.ts:48-52`, `deductions/evaluate.ts:52-56` |
| 27 | first lanes | deductions comparison reads gift amounts before the limits | not a bug | | totals come from Schedule A line 17 (`deductions/evaluate.ts:202-207`); the item shows the amount paid |
| 28 | first lanes | sumCaSdi (Form 540) misses the plain "SDI" label | not a bug | | `w2CaSdiTotal` feeds no line (`state/ca/540/QUESTIONS.md` item 19) |
| 29 | first lanes | 1099-DIV/B/OID facts have no state withholding box | open bug | medium | 1099-DIV box 16 and 1099-INT box 17 are read now; the 1099-B fact (`facts/kinds/trade.ts`) has no state boxes |
| 30 | first lanes | W-2 box 14 labels of AK/NJ/PA/WA funds not counted | open bug | medium | `federal/schedule-a/stateIncomeTax.ts:113-121`; schedule-a QUESTIONS.md item 14 |
| 31 | first lanes | Cade's W-2 ingest tool does not capture box 19 | open bug | medium | `cade/src/mastra/tools/ingestW2.ts:40-42,134-136`; the fact has box19/box20 (`facts/kinds/wages.ts:57-58`) |
| 32 | first lanes | gift carryover to 2026 is not output | not a bug | | proposal; no 2025 line or amount |
| 33 | first lanes | 8960/mustFile.ts counts a missing basis as $0 | fixed | | missingBasisGain and basisDecides (`federal/8960/resolveInfo.ts:54-55`) |
| 34 | first lanes | 8615 saleGainFromDocuments leaves out a sale with no basis | not a bug | | transient: Form 8949 waits for that basis, then the sale counts (`federal/8615/resolveInfo.ts:88-93`) |
| 35 | first lanes | trade.ts dateAcquired comment lacks "INHERITED" | not a bug | | comment only (`facts/kinds/trade.ts:18`) |
| 36 | schedule-b | 1040-F26 (line 2a ignores box 13) | duplicate | | 1040-F26, fixed |
| 37 | schedule-b | 4952 line 4a leaves out box 10 and the ABP adjustment, reads a gap as nothing | fixed | | 4952-F1: line 4a reads Form 1040 line 2b (`federal/4952/incomeLines.ts:54-71`); gapsOnRead |
| 38 | schedule-b | Schedule CA column B subtracts box 3 gross, not less box 12 | open bug | medium | `state/ca/schedule-ca/partIStated.ts:118-135`, `statedAdjustments.ts:44-53`; federal takes box 12 off (`federal/schedule-b/bondPremium.ts:36,77`) |
| 39 | schedule-b | 540 2EZ line 10 counts box 1 only | not a bug | | the 2EZ text says box 1 (`ca-540-2ez-booklet-2025::sec::line-10-total-interest-income::b01`) |
| 40 | schedule-b | FTB 3526 counts box 1 only | open bug | medium | `state/ca/3526/income.ts:132-134`: no box 10 market discount, no ABP offset |
| 41 | schedule-b | 3800-CA counts box 1 only | not a bug | | a lower bound for who files; line 1 decides on the settled return (`state/ca/3800-ca/resolveInfo.ts:44-58`) |
| 42 | 3800 | 8801, 8911, 8912, 8834, 1116 add Schedule 2 line 1z / 1040 line 16 with no gap check | fixed | | gapsOnRead |
| 43 | 3800 | Schedule 2 lines 1z and 3 add a sub-line gap as blank | fixed | | gapsOnRead |
| 44 | 3800 | Form 8962 turns its own gaps into blanks | fixed | | gapsOnRead; 8962-F22 |
| 45 | 4562 | 15/20-year land improvements and farm buildings count as section 179 property | open bug | medium | `federal/4562/eligibility.ts:15,42`; 4562 QUESTIONS.md item 1 |
| 46 | 4562 | no purchase test (related seller, gift) for section 179 | open bug | medium | `federal/4562/eligibility.ts:78-88`; `usedAcquisition` exists but is not read |
| 47 | 4562 | Schedule C lessor not given 179(d)(5) | open bug | medium | `federal/4562/eligibility.ts:58-67` tests rentals only |
| 48 | 4562 | listed property at 50% or less with an election stays a gap | open gap | | `federal/4562/listed.ts:102-103` |
| 49 | 540nr | Form 540 lines 93, 95, 97, 100 read a line 78 gap as $0 | fixed | | gapsOnRead (`state/ca/540/refundOrAmountDue.ts:88-104` read through the accessor) |
| 50 | 540nr | 540NR lines 124/125 drop line 123's gap; 126/127 blank | duplicate | | 540nr-F18, "already fixed" (blank behind a gap is the design) |
| 51 | 540nr | FTB 3531 recapture alone makes lines 58 to 63 a gap | open gap | | `state/ca/540nr/credits.ts:33-60` |
| 52 | 540nr | schedule-p-540nr/partIII.ts has its own credit-form map | not a bug | | housekeeping |
| 53 | 540nr | FTB 3853 tested as a full-year resident | open gap | | a Form 540NR filer gets NOT_FORM_540 (`state/ca/3853/penalty.ts:44-46`) |
| 54 | 5805 | FTB 5805F reads blank 540 lines 48/61/62 as $0; short 2024 year; 2EZ decision | fixed | | 5805f-F3, 5805f-F5; `state/ca/5805f/bindings.ts:63-75`; a farmer cannot use 2EZ |
| 55 | 5805 | IRC 453A interest not on FTB 5805 line 1 | open bug | medium | `state/ca/5805/partII.ts:72-73`; Form 540 line 63 now has it (`state/ca/540/otherTaxes.ts:119`); 5805 QUESTIONS.md item 1 is stale |
| 56 | 5805 | a Schedule P gap shows as a wait; 540 line 61 reads it as blank | fixed | | `state/ca/540/otherTaxes.ts:36-41` (valueOrGap, schedule-p-F5); gapsOnRead |
| 57 | 1116 | foreign income on a USD 1099 with no foreign tax is never asked | open bug | medium | `federal/1116/sources.ts:123-136` |
| 58 | 1116 | a foreign account's statement in USD counts as a payee statement | open bug | medium | `incomeInDollars.ts:328-336` marks a foreign account only by its currency; `federal/1116/sources.ts:107-117` |
| 59 | 1116 | the foreign income statement must be stated in dollars | not a bug | | design limit: a stated amount, no number invented (`facts/kinds/foreignTax.ts:36-48`) |
| 60 | 1116 | a zero-tax row prints "Various" in column (l) | open bug | low | `federal/1116/partI.ts:188-195` |
| 61 | 1116 | Form 8829's business mortgage interest not in line 4b | open bug | medium | `federal/1116/returnAmounts.ts:254-263` |
| 62 | 1116 | a home sale or PTP units on 8949 count as investment property | fixed (home sale) / could not tell (PTP) | | home sale: `federal/4952/lines.ts:93-97`; PTP needs a reading of 163(d)(5) with 469(k) |
| 63 | spouse-se | K-1 box 14 has no route to Schedule SE | duplicate | | schedule-se-F3, fixed |
| 64 | spouse-se | Schedule 2 line 4 exemption boxes read only the taxpayer's answers | open bug | low | `federal/schedule-2/lineFour.ts:1-6` |
| 65 | spouse-se | Form 7206 with a spouse's business still a gap | fixed | | `federal/7206/plans.ts:64-79` |
| 66 | spouse-se | Form 8990 line 22 with a spouse's business still a gap | open gap | | `federal/8990/ati.ts:77-78` |
| 67 | spouse-se | QBI takes the church employee part of Schedule SE line 13 | open bug | medium | `federal/schedule-se/activityShares.ts:29-60` shares all of line 13 |
| 68 | 3805p | 5329: code 5 never selected | duplicate | | 5329-F5, fixed |
| 69 | 3805p | 5329: convertedToRoth not subtracted | duplicate | | 5329-F3, fixed |
| 70 | 3805p | 5329: corrective, box 10 and Roth recapture rows are gaps | open gap | | `federal/5329/partI.ts:45-49` |
| 71 | 3805p | 5329: exceptions on code J rows ignored | open gap | | a code J row past the contribution basis is a gap; exception 09 is handled (`federal/5329/partI.ts:129-170`) |
| 72 | several | the form accessor turns another form's gap into a blank | fixed | | gapsOnRead |
| 73 | 3526 | Schedule D (540) line 2 ignores K-1 gains | fixed | | `state/ca/schedule-d-ca/lines.ts:208-232` |
| 74 | 3526 | Schedule CA line 25 counts a gapped line 24 as 0 | fixed | | gapsOnRead |
| 75 | 3526 | deductions/evaluate.ts:89-90 comment stale | not a bug | | comment only |
| 76 | 5329 | Form 8689 line 32 reads unsupported 5329 lines as $0 | fixed | | `federal/5329/taxTotals.ts:130-138` (sumWhenAllKnown) |
| 77 | 5329 | FTB 3805P claimsException misses code 5, ignores pending | fixed | | rewritten as rows: 3805p-F2, 3805p-F6 |
| 78 | 5329 | Form 8880 does not read the 5329 answer's Roth contributions | open bug | medium | `federal/8880/people.ts:196-200` reads only the saver's-credit fact |
| 79 | 5695 | Schedule 3 line 5b reads a line 32 gap as blank | fixed | | gapsOnRead; `federal/8936/credit.ts:209` |
| 80 | 5695 | a rented-out part of the home does not trigger the personal-use question | open bug | medium | `federal/5695/resolveInfo.ts:51-56` asks only with a home office |
| 81 | 5695 | no field for the "More than one main home" note | open bug | low | `federal/5695/QUESTIONS.md:132` |
| 82 | 2210 | Form 2210-F non-filer exception (row A86) | duplicate | | 2210-f-F1, fixed |
| 83 | 2210 | line 28 church employee income worksheet not handled | open bug | medium | `federal/2210/scheduleAIInputs.ts:54-58` handles CRP only |
| 84 | 2210 | Form 1040 line 23 and Schedule 2 line 21 count gaps as $0 | fixed | | gapsOnRead |
| 85 | 2210 | a field result cannot tell a wait from a blank | not a bug | | design note |
| 86 | schedule-c | 4562 Part V does not list a standard-mileage vehicle | open bug | medium | `federal/4562/partV.ts:61-98` lists farm vehicles only; 4562 QUESTIONS.md line 25 |
| 87 | schedule-c | Form 8829 computes for an owner with both methods | could not tell | | `federal/8829/lines.ts:28-39` checks only other actual-method offices; the facts do not say whether two offices share one home |
| 88 | schedule-c | Schedule 2 line 4 has no "Exempt-Notary" box 3 | fixed | | decision schedule-2-1, code "EN" (`federal/schedule-2/lineFour.ts:26-60`) |
| 89 | schedule-c | evidence check not applied to vehicle depreciation on 4562 | open bug | medium | `federal/schedule-c/vehicles.ts:42-49` applies 274(d) to line 9 only; `federal/4562/listed.ts` depreciates regardless of line 24a |
| 90 | schedule-c | Form 8990 asks the 3-year average only above $31M this year | open bug | medium | `federal/8990/resolveInfo.ts:57-68` |
| 91 | schedule-c | Cade's line 27a description invites a stated amount | open gap | | a stated amount is a named gap (`federal/schedule-c/buildingDeduction.ts`); `cade/src/mastra/tools/recordBusiness.ts:49` |
| 92 | schedule-d | dividend fact has no box 2c | open bug | medium | `facts/kinds/dividends.ts:13-15` |
| 93 | schedule-d | Form 8949 does not file for an unnamed 1099-S | fixed | | the form waits for its sale (`federal/schedule-d/realEstateSales.ts:196-230`) |
| 94 | 2106 | Form 4562 Part I does not see 2106 vehicles | open gap | | `federal/2106/section179.ts:43` |
| 95 | 2106 | the mid-quarter test does not see 2106 vehicles | open gap | | `federal/2106/midQuarter.ts:23-24` |
| 96 | 2106 | the class election out does not see 2106 vehicles | duplicate | | 4562-F21, fixed |
| 97 | 2106 | F14 needs 4797 Part IV recapture routed to 2106 | duplicate | | 2106-F14, "gap reported" |
| 98 | 3461 | FTB 3805V and Form 172 read the older loss total | fixed | | as row 13 |
| 99 | 3461 | Schedule CA line 7a a gap with no Schedule D (540) | fixed | | assumedNone (`state/ca/schedule-ca/capitalGain.ts:36`) |
| 100 | 3461 | Schedule CA line 4 gaps with Form 4684 alone | open bug | medium | column A is assumedNone without Form 4797 (`state/ca/schedule-ca/otherGains.ts:62-66`), but federal Schedule 1 line 4 takes Form 4684 (`federal/schedule-1/bindings.ts:57-58`) |
| 101 | 3461 | 1116 line 12 a gap for 2555/4563/PR | open gap | | `federal/1116/resolveInfo.ts:63` |
| 102 | 3461 | countries matched by English name only | open bug | medium | `federal/1116/countries.ts:18-29` (very rare) |
| 103 | 3461 | 7203: Form 8949 basis not tied to line 15 | not a bug | | proposal: a cross-check; the basis is a stated answer |
| 104 | 3461 | one sale per year assumed (7203) | could not tell | | `federal/7203/bindings.ts:57-75` has one partialDisposal |
| 105 | 3461 | schedule-p 540NR copy keeps the old screen | duplicate | | copy of schedule-p-F2, fixed |
| 106 | 3461 | schedule-p 540NR line 29 sumOrBlank | duplicate | | copy of schedule-p-F5, fixed |
| 107 | 3461 | Section B1 passes the balance over a gapped line | duplicate | | copy of schedule-p-F6, fixed |
| 108 | 3461 | FTB 3870 election not taken out (Schedule P column (d)) | open bug | low | `state/ca/schedule-p/sectionB2.ts:215-222` (only program 4.0); carryover box, no 2025 dollars |
| 109 | 1040-retirement | 5329 and CA 3805P do not subtract an employer-plan rollover | open bug | high | `federal/5329/partI.ts:113-126` and `state/ca/3805p/earlyRows.ts:105-113` use box 2a; only `federal/1040/pensionRows.ts:95-101` reads `readPlanRollover` |
| 110 | 1040-retirement | line 9 does not wait while line 1h waits | fixed | | `federal/1040/income.ts:345-347,387` |
| 111 | 1040-retirement | repayments over $3,000 have no Schedule A line 16 / 1341 credit | open gap | | credit fixed (`facts/kinds/claimOfRight.ts`); Method 1 deduction is CLAIM_OF_RIGHT_DEDUCTION_GAP (schedule-3 QUESTIONS.md line 20) |
| 112 | 1040-retirement | line 6a can print negative | open bug | low | `federal/1040/income.ts:251-252` |
| 113 | 1040-dependents | deductions/evaluate.ts ignores dual status and the dependents' worksheet | open bug | medium | `deductions/evaluate.ts:257` uses `standardDeduction`, not `standardDeductionOnReturn` (`federal/1040/deductions.ts:149-161`) |
| 114 | 1040-dependents | QBI form choice ignores dual status and the dependents' worksheet | open bug | medium | dependents: capped (`federal/qbi/incomeBound.ts:43-47`); dual status: not (very rare) |
| 115 | 1040-dependents | Form 8615 ignores dual status and the dependents' worksheet | not a bug | | reads Form 1040 line 12e (`federal/8615/childReturn.ts:73`) |
| 116 | 1040-dependents | Schedule 1-A senior deduction ignores a death before 65 | fixed | | `federal/schedule-1-a/resolveInfo.ts:36-44` |
| 117 | 1040-dependents | CA 540 line 9 ignores a death before 65 | open bug | medium | `state/ca/540/exemptions.ts:114-126` |
| 118 | 1040-dependents | CA 540 line 6 reads only ca_return.claimable_as_dependent | open bug | medium | now two keys (`state/ca/540/answers.ts:122-126`); federal reads six (`federal/1040/answers.ts:163-176`) |
| 119 | 1040-dependents | "younger than you" not applied by HOH, 2441, 3514, 3532 | fixed (3514, 3532) / not a bug (HOH, 2441) | | `state/ca/3514/childRows.ts:30`, `state/ca/3532/qualifyingPerson.ts:311`; HOH is a filing-status decision; a 2441 child under 13 older than the filer cannot occur |
| 120 | ca-540 | 540NR line 73 lacks NQDC tax and 453A interest | fixed | | decision 540nr-2, `state/ca/540nr/otherTaxAnswers.ts` |
| 121 | ca-540 | Schedule CA line 30 lacks "spouse itemizes", reads federal status | fixed | | `state/ca/schedule-ca/standardDeduction.ts:55-80` |
| 122 | ca-540 | FTB 5805 line 1 should add 453A interest | open bug | medium | same as row 55 |
| 123 | ca-540 | FTB 5805 should count K-1 estimated payments | open bug | medium | `state/ca/5805/resolveInfo.ts:119-144` (5805F has it: 5805f-F2) |
| 124 | ca-540 | R&TC 17560(d) 453(l) interest missing | fixed | | `state/ca/540/otherTaxes.ts:119,161` |
| 125 | ca-540 | 540 2EZ residence check | fixed | | `state/ca/540-2ez/qualification.ts:56-60` |
| 126 | ca-540 | federal MFS blind-spouse rule missing | fixed | | `federal/1040/deductions.ts:83-97` |
| 127 | later | reclassified employee's business: D-1 recapture / credit add-back may double count on line 3 | could not tell | | `state/ca/schedule-ca/activities.ts:180-194,238-270` skips only the depreciation difference |
| 128 | later | FTB 3801 K1_WORKSHEET_GAP could read californiaScheduleEAdjustment | open gap | | proposal; the gap is named |
| 129 | later | Schedule D (540NR) line 2 still a gap | fixed | | `state/ca/schedule-d-540nr/bindings.ts:38-66` |
| 130 | later | Schedule CA line 1f column A stale gap text | not a bug | | stale text on an assumedNone line (`state/ca/schedule-ca/bindings.ts:333-340`) |
| 131 | later | 1099-DIV fact has no box 2c | open bug | medium | same as row 92 |
| 132 | later | Form 6251 line 2g does not net box 13 | open bug | medium | `federal/6251/resolveInfo.ts:136-147` |
| 133 | later | explicit must_file_8888 still files next to Form 8379 | not a bug | | by design an explicit decision wins (`federal/8888/resolveInfo.ts:44-46`); Cade must not record it |
| 134 | later | Form 540 line 13 reads a waiting 1040 line 11b as $0 | fixed | | `state/ca/540/taxableIncome.ts:48-52,94-105` |
| 135 | later | Schedule CA (540NR) line 30 both-spouses-itemize rule | fixed | | `state/ca/schedule-ca-540nr/resolveInfo.ts:169-180` |
| 136 | 4562-rest | Schedule C standard-mileage vehicles left out of Part V | open bug | medium | same as row 86 |
| 137 | 4562-rest | Schedule E vehicles left out of Part V | fixed | | `federal/4562/resolveInfo.ts:70-85` (rentals/vehicles.ts) |
| 138 | 4562-rest | Form 2106 does not see the 40% election | open bug | medium | `federal/2106/depreciation.ts:139-157` reads only the vehicle's own choice |
| 139 | 4562-rest | 2106 mid-quarter test ignores credit basis reductions | open bug | medium | `federal/2106/midQuarter.ts:53-66` (cost less 179 only) |
| 140 | 4562-rest | Part V depreciates listed property that leaves in year 1 | open bug | medium | `federal/4562/listed.ts:121-158` has no sameYearExit check (`assets.ts:257-262` has one) |
| 141 | 4562-rest | section 179 on same-year exits | could not tell | | `federal/4562/eligibility.ts:78-88`; no text found that bars it |
| 142 | 4562-rest | Form 8911 line 11 vs section 179 | fixed | | `federal/4562/refuelingSection179.ts` |

## Counts

142 reports. fixed 44, duplicate 13, open bug 42 (1 high, 36 medium, 5 low), open gap 13, not a bug 24, could not tell 4, and 2 split rows (row 62: fixed and could not tell; row 119: fixed and not a bug). Several open-bug rows repeat one bug: 55 = 122, 86 = 136, 92 = 131, so there are 39 distinct open bugs.

## Open bugs, most severe first

**Row 109 (high): an employer-plan rollover still gets the 10% early distribution tax.** Form 1040 line 5b takes off a 60-day rollover from an employer plan (`federal/1040/pensionRows.ts:95-101`, `retirement.plan_rollover.<payer>.<id>`). But Form 5329 line 1 (`federal/5329/partI.ts:113-126`) and FTB 3805P (`state/ca/3805p/earlyRows.ts:105-113`) take the row's box 2a, and they subtract only IRA rollovers. The Form 5329 text counts only the part included in income, and a rolled-over part is not subject (`irs-5329-inst-2025::sec::who-must-file::b03`). Example: a $50,000 code 1 distribution from a 401(k), all rolled over within 60 days: line 5b is $0, but Form 5329 line 1 is $50,000, so $5,000 of federal tax and $1,250 of California tax (2.5%) that is not owed. Smallest fix: subtract `readPlanRollover` from the row in both forms, as pensionRows.ts does.

**Row 26 (medium): the deductions comparison never asks state estimated payments or a prior-year balance paid.** The catalog item `state_income_tax` has no amount keys (`deductions/catalog.ts:48-52`), so the item is never open. Schedule A asks `state_local_tax.estimated_payments` and `prior_year_balance_paid` only of an itemizer (`federal/schedule-a/stateIncomeTax.ts:139-158`), and a missing one counts as 0. A taxpayer near the line can get `itemize_vs_standard = standard` while state estimated payments would make itemizing larger. Smallest fix: give the item those two keys as amount keys and a life question.

**Row 38 (medium): California column B subtracts Treasury interest gross while column A holds it net.** With the bond premium election, federal Schedule B takes 1099-INT box 12 off (`federal/schedule-b/bondPremium.ts:36,77`). But Schedule CA line 2 column B subtracts all of box 3 (`state/ca/schedule-ca/partIStated.ts:118-135`), and QUESTIONS.md item 2 still says the federal side does not take box 12 off. Example: box 3 $10,000, box 12 $1,000, election yes: column A holds $9,000 of Treasury interest and column B takes $10,000 off, so California income is $1,000 too low (about $93 at 9.3%). Smallest fix: column B takes box 3 less box 12 when the election is yes.

**Row 86 / 136 (medium): a Schedule C vehicle on the standard mileage rate is printed nowhere when Form 4562 files.** Schedule C leaves Part IV blank when Form 4562 files, and Part V lists only farm vehicles from other forms (`federal/4562/partV.ts:61-98`; 4562 QUESTIONS.md line 25). The face text says such a vehicle completes "only 24a, 24b, columns (a) through (c) of Section A, all of Section B". The deduction amount is right, but the return misses the vehicle questions it must answer. Smallest fix: add the business's standard-mileage vehicles as `otherFormRow` rows.

**Row 6 (medium): Form 8960's MAGI bound leaves out Form 1040 lines 1b and 1d to 1h.** `magiUpperBound` (`federal/8960/mustFile.ts:129-194`) adds W-2 box 1 and line 1c tips, but not Form 8919 wages (line 1g), household wages (1b) or line 1h amounts. Example: single, W-2 $185,000, Form 8919 wages $12,000, qualified dividends $8,000: true MAGI $205,000, but the bound is $193,000, so Form 8960 does not file and $190 of NIIT is missed. Smallest fix: add the 8919 wages and the other line 1 parts the resolvers already know.

**Row 31 (medium): Cade's W-2 tool cannot record box 19 (local income tax).** The engine reads box 19 for Schedule A line 5a (`federal/schedule-a/stateIncomeTax.ts:69-75`), but `cade/src/mastra/tools/ingestW2.ts:40-42,134-136` records only boxes 15 to 17. A New York City or Ohio worker who itemizes loses the local tax. It is rare for a California-only filer. Smallest fix: add box 19 and box 20 to the tool schema (a person reviews model-facing text).

**Row 30 (medium): W-2 box 14 contributions to the Alaska, New Jersey (UI/WF/SWF), Pennsylvania and Washington funds are not deducted.** `STATE_FUND_LABELS` (`federal/schedule-a/stateIncomeTax.ts:113-121`) lists only SDI, NJ SDI/FLI, NY SDI/PFL and RI TDI. The instructions name the other funds too (schedule-a QUESTIONS.md item 14). An itemizer with such a fund gets a smaller line 5a and no question. Smallest fix: ask a stated amount when a box 14 label is not recognized, or add the common labels.

**Row 55 / 122 and row 123 (medium): FTB 5805 line 1 leaves out 453A interest, and line 8 leaves out K-1 estimated payments.** The text: "Form 540, add line 48, line 61, line 62, and any Internal Revenue Code (IRC) Section 453A interest from line 63" (`ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b01`). `state/ca/5805/partII.ts:72-73` adds no 453A interest, although Form 540 line 63 now figures it (`state/ca/540/otherTaxes.ts:119`). The payments (`state/ca/5805/resolveInfo.ts:119-144`) skip `ca_payments.k1_estimated_tax`, which FTB 5805F already counts (5805f-F2), so a trust beneficiary's penalty is too high. Smallest fix: copy the two 5805F fixes.

**Row 45 (medium): land improvements and farm buildings take section 179.** `classStatus` (`federal/4562/eligibility.ts:42`) treats every class of 20 years or less as personal property. Pub. 946: "Land and land improvements do not qualify as section 179 property. Land improvements include swimming pools, paved parking areas, wharves, docks, bridges, and fences" (`irs-pub-946-2025::sec::land-and-improvements::b01`). A $50,000 election on a parking lot is deducted in full instead of being depreciated over 15 years. Smallest fix: an asset answer that marks a land improvement or building, read in `classStatus`.

**Row 46 (medium): section 179 has no purchase test.** Section 179(d)(2) excludes property from a related person, by gift or inheritance, or with a carryover basis. The asset fact already has `usedAcquisition: "not_qualifying"` (`facts/kinds/depreciation.ts:83-93`), which the special allowance reads (4562-F14), but `section179Status` does not. Smallest fix: return "not_eligible" for that value.

**Row 47 (medium): a Schedule C lessor gets section 179 without the 179(d)(5) test.** `activityStatus` (`federal/4562/eligibility.ts:58-67`) tests only rentals. A noncorporate lessor of equipment on Schedule C deducts the election in full. Smallest fix: apply the same two answers when a Schedule C business leases its section 179 property to others.

**Row 140 (medium): Part V depreciates listed property placed in service and gone in the same year.** `firstYearRow` (`federal/4562/listed.ts:121-158`) has no `sameYearExit` check, while the Part III path gives 0 (`assets.ts:257-262`, citing `cfr-26-2025::sec::s1.168(d)-1::b-3-ii`: "No depreciation deduction is allowed for property placed in service and disposed of during the same taxable year"). The special allowance is already 0 there, but the MACRS first-year amount is not. Example: a $40,000 heavy truck bought in March and sold in November gets about $8,000 of depreciation. Smallest fix: return 0 depreciation for such a row.

**Row 89 (medium): Form 4562 depreciates a vehicle with no evidence.** Schedule C line 9 drops a vehicle whose line 47a is "No" under section 274(d) (`federal/schedule-c/vehicles.ts:42-49`). Form 4562 Part V depreciates listed property whatever line 24a says. Smallest fix: when `listedPropertyEvidence` is false, Part V column (h) is 0 or a named gap.

**Row 113 (medium): the itemize comparison uses the chart standard deduction.** `deductions/evaluate.ts:257` calls `standardDeduction`, not `standardDeductionOnReturn` (`federal/1040/deductions.ts:149-161`), so a dual-status alien (0) and a dependent (the worksheet amount) are compared with the full chart amount. Example: a dependent with $5,000 itemized and a $1,800 worksheet standard deduction is told "standard", and the return then takes $1,800. Smallest fix: compare with `standardDeductionOnReturn`. Row 114 (QBI form choice, dual status only) is the same mistake in `federal/qbi/incomeBound.ts:31-48`.

**Rows 117 and 118 (medium): California exemption credits.** Line 9 counts a spouse born before January 2, 1961 who died in 2025 before turning 65 (`state/ca/540/exemptions.ts:114-126`); the text gives the credit only to a person "65 years of age or older by December 31, 2025" (`ca-540-inst-2025::sec::line-9-senior-exemptions::b01`). Line 6 reads two "can be claimed" answers (`state/ca/540/answers.ts:122-126`), while federal line 12a reads six (`federal/1040/answers.ts:163-176`). A filer whose answer is stated through the EIC or student loan key gets a $153 exemption credit and the full standard deduction in California. Smallest fix: reuse the federal death rule and the federal `claimable()` in the California answers.

**Row 92 / 131 (medium): the 1099-DIV fact has no box 2c (section 1202 gain).** `facts/kinds/dividends.ts:13-15` holds boxes 2a, 2b and 2d only. A fund's section 1202 gain then gets no exclusion and no 28% rate gain line. Rare. Smallest fix: add box2c, then route it to Schedule D as the instructions say.

**Row 132 (medium): Form 6251 line 2g uses box 9 gross.** The text: interest from specified private activity bonds "reduced (but not below zero) by any deduction that would have been allowable if the interest were includible" (`irs-6251-inst-2025::sec::line-2g-interest-from-private-activity-bonds::b01`). `federal/6251/resolveInfo.ts:136-147` adds box 9 with no premium offset. Box 13 is not split between private activity bonds and other bonds, so the fix needs an answer, or a rule for the case where box 9 equals box 8.

**Row 78 (medium): Form 8880 misses Roth contributions stated only in the Form 5329 answer.** 5329 reads the saver's-credit Roth amount (5329-F16), but `federal/8880/people.ts:196-200` does not read the 5329 answer's `rothIraContributions`. A low-income saver whose Roth contribution sits only there gets no credit. Smallest fix: fall back to that answer, as 5329 does the other way.

**Row 80 (medium): a rented-out part of the main home never asks the nonbusiness share.** `homeHasBusinessUse` (`federal/5695/resolveInfo.ts:51-56`) looks only for a home office. The text: "If less than 80% of the use of an item is for nonbusiness purposes, only that portion of the costs that is allocable to the nonbusiness use can be used" (`irs-5695-inst-2025::sec::who-can-take-the-credits::b02`). A homeowner who rents out 30% of the home gets the full credit. Smallest fix: also ask when a rental fact is the main home (personal-use days, mainHomeDays).

**Row 67 (medium): QBI takes the church employee part of the SE tax deduction.** `activityShares` (`federal/schedule-se/activityShares.ts:29-60`) spreads all of Schedule SE line 13 over the businesses, but the part from line 5b church employee income is not from a trade or business (`cfr-26-2025::sec::s1.199a-3::b-1-vi`). Example: $20,000 of church employee income lowers one business's QBI by about $1,413 and the deduction by about $283. Smallest fix: take line 13 times the business share of line 4c (not line 5b) before sharing it out.

**Row 83 (medium): Form 2210 Schedule AI line 28 ignores church employee income.** The text says to "use a separate Schedule SE as a worksheet" when the W-2 shows church employee income (`irs-2210-inst-2025::sec::line-28::b01`); `federal/2210/scheduleAIInputs.ts:54-58` handles only CRP payments. Smallest fix: a named gap when the return has church employee income and the annualized method.

**Row 100 (medium, a wrong box): Schedule CA line 4 column A is blank with Form 4684 alone.** Federal Schedule 1 line 4 takes Form 4684's amount with no Form 4797 (`federal/schedule-1/bindings.ts:57-58`). Schedule CA column A is assumedNone unless Form 4797 files (`state/ca/schedule-ca/otherGains.ts:62-66`), so the column A row and its total do not match the federal return. Smallest fix: read Schedule 1 line 4 there too.

**Rows 57, 58, 61 (medium, Form 1116).** Foreign income on a USD 1099 with no foreign tax counts only with a stated statement, and nothing asks for one (`federal/1116/sources.ts:123-136`), so line 1a can be too low. A foreign account reported in U.S. dollars has no currency, so it is treated as a payee statement and can take the election (`incomeInDollars.ts:328-336`). Line 4b leaves out Form 8829's business share of mortgage interest (`federal/1116/returnAmounts.ts:254-263`). Each is rare, and each changes the credit.

**Row 29 (medium): the 1099-B fact has no state withholding boxes.** The DIV and INT boxes are fixed. State tax withheld on a 1099-B is lost from Form 540 line 71 and Schedule A line 5a. Rare.

**Row 40 (medium): FTB 3526 line 4a counts 1099-INT box 1 only.** It leaves out box 10 market discount and takes no ABP offset (`state/ca/3526/income.ts:132-134`), while Form 4952 now reads Form 1040 line 2b. Smallest fix: the same interest total as Schedule B, less box 3.

**Row 90 (medium): Form 8990 trusts this year's receipts for the gross receipts test.** The test is the 3 prior years' average (`federal/8990/lines.ts:17-20`), but the average is asked only when 2025 receipts are over $31 million (`federal/8990/resolveInfo.ts:57-68`). A shrinking business is wrongly treated as small. Very rare for an individual.

**Rows 138 and 139 (medium): Form 2106 vehicles.** The 40% election is for the tax year (`usc-26-2025::sec::s168::k-10-A`), but `federal/2106/depreciation.ts:139-157` reads only the vehicle's own choice. The mid-quarter test uses cost less section 179 (`federal/2106/midQuarter.ts:53-66`), with no credit basis reductions. Both are rare (2106 is for reservists, performing artists and fee-basis officials).

**Row 102 (medium, very rare): section 901(j) countries are matched by English name only.** "IR" or "SY" printed as a code does not match (`federal/1116/countries.ts:18-29`), so a tax that does not qualify could be credited.

**Low (no dollars):** row 60 (a zero-tax row prints "Various", `federal/1116/partI.ts:188-195`), row 64 (Schedule 2 line 4 boxes read only the taxpayer's answers), row 81 (no "More than one main home" note), row 108 (Schedule P column (d) does not take out an FTB 3870 election, a carryover box), row 112 (Form 1040 line 6a can print a negative SSA-1099 total; Pub. 17 says none of the benefits is taxable then).
