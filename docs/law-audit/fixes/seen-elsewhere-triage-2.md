# Triage of seen-elsewhere.md lines 199 to 300

Checked against `main` at cd5ebf81f. Paths are relative to the worktree root. "Sec" names the seen.md heading: Dec3 (line 199), Dec4b (line 230), Dec6 (line 252), CP1 (line 261), CP2 (line 282), CP3 (line 293).

| # | Section (short) | The report, shortened to one line | Verdict | Severity | Evidence (file:line, finding id, or commit) |
|---|---|---|---|---|---|
| 1 | Dec3 | Form 5329 Part VI (Archer MSA) still has the employer-excess gap | fixed | | 8853-F5; `engine/src/federal/5329/healthAccounts.ts:100-101` reads `form8853EmployerLimit` |
| 2 | Dec3 | Form 8853 asks no Medicare months | not a bug | | Design: the coverage answer counts only eligible months, Medicare months excluded (`engine/src/facts/kinds/archerMsa.ts:16`; 8853/QUESTIONS.md item 2) |
| 3 | Dec3 | `sumOverCopies` adds a waiting Form 8889 line 16 or 20 as 0 | open gap | low | Line 16 never waits (it is all of 14c while line 15 is asked, `8889/partTwo.ts:20-41`). Line 20 adds a waiting line 18 as 0 (`8889/results.ts:263`), but the date of birth it waits on is a missing input (`8889/missing.ts:36-42`) |
| 4 | Dec3 | California taxes HSA earnings yearly; engine adds none; 8z earnings not adjusted | open bug | high | `schedule-ca/partIStated.ts:170-174`: lines 2b/3b col C are stated answers only; nothing asks when Form 8889 files. Pub 1001 `ftb-pub-1001-2025::sec::health-savings-account-hsa::b01` |
| 5 | Dec3 | Schedule CA (540NR) reads no HSA amounts | duplicate | | `docs/law-audit/fixes/schedule-ca-540nr.md:31` row "HSA amounts": refuted; column E part fixed in schedule-ca-540nr-F1 |
| 6 | Dec3 | Schedule SE taxes a trader's Schedule C | open bug | medium | `schedule-se/person.ts:57-75` leaves off only notary and statutory businesses; a `tradesFinancialInstruments` business with a profit goes on line 2. Pub 550 `irs-pub-550-2025::sec::special-rules-for-traders-in::b05` |
| 7 | Dec3 | 8621/QUESTIONS.md says a QEF distribution is not modeled for Form 8960 | fixed | | `8621/QUESTIONS.md:89` now names `niit_qef_earlier_inclusion_distributions`; commit 3f402a4c5 |
| 8 | Dec3 | Schedule 2 line 12 shows 0 after Form 8960 leaves the return | open bug | low | Ran careane (8960 does not file): Schedule 2 line 12 = 0, ok. A cached ok result is not re-run after `takeOffFormsWithNoAmount` (`engine/src/engine.ts:170-190, 306-334`) |
| 9 | Dec3 | A statutory employee's Schedule C counts as a passive sign for Form 8960 | not a bug | | The sign fires only while Schedule C line G is unanswered, and Schedule C asks it (`schedule-c/resolveInfo.ts:106`); 8960 then files only with line 15 > 0 (`8960/bindings.ts:158`) |
| 10 | Dec3 | Schedule D (540) `describeSale` ignores `noShareCount` | fixed | | `state/ca/schedule-d-ca/mustFile.ts:37-41` |
| 11 | Dec3 | Gift annuity box 3: 28% and section 1250 parts miss Schedule D lines 18/19 | open gap | | Lines 7, 15, 16 are a named gap with any code F box 3 (`schedule-d/saleDocuments.ts:115-124`) |
| 12 | Dec3 | Form 1040 line 5b must take box 2a less box 3 for code F | open gap | | Same named gap (`schedule-d/giftAnnuitySales.ts:60-61`) |
| 13 | Dec3 | Form 8990 $31M test counts only Schedule C receipts | open bug | medium | `8990/figures.ts:191-197` and `8990/reduction.ts:103-108`: rents are left out of the trigger, so with no small-business answer the interest stands. Very rare |
| 14 | Dec3 | Form 8990 takes no rental income; Schedule E interest is a named gap | open gap | | `8990/figures.ts:169-172` (`RENTAL_OR_FARM_INTEREST` or waits) |
| 15 | Dec3 | Form 8829: Schedule A mortgage interest/taxes not tied to the home | open gap | | Named gaps `8829/deductionChoice.ts:25, 39` |
| 16 | Dec3 | A Form 6252 installment gain on a rental misses Schedule E line 43 | open bug | low | 6252 gain on Form 4797 line 4 has no activity key (`4797/activities.ts:119-159`), so `schedule-e/totals.ts:266-275` cannot add it. Line 43 is a reconciliation box, no tax |
| 17 | Dec3 | Schedule C standard-mileage vehicles left out of 4562 Part V when 4562 files | open bug | low | Schedule C Part IV goes blank when 4562 is required (`schedule-c/bindings.ts:286-291`), but `4562/resolveInfo.ts:30-48` gives a business no `vehiclesOnOtherForm` (only farms and rentals). Missing rows, no dollars |
| 18 | Dec3 | Form 2106 does not see Form 4562's 40% election | open bug | medium | `2106/depreciation.ts:139-160` reads only the vehicle's own choice; `4562/classElections.ts:76-78` reads 2106 one way only |
| 19 | Dec3 | Form 2106 mid-quarter test ignores credit basis reductions | open bug | medium | `2106/midQuarter.ts:62-67` uses `cost - section179`; Form 4562's own test uses `depreciableBasis` after credits (`4562/lines.ts:107-110`), so the "same answer" check compares two different bases |
| 20 | Dec3 | 4562 Part V depreciates listed property placed and gone in 2025 | open bug | medium | `4562/listed.ts:121-157` `firstYearRow` never reads `sameYearExit`; 4562-F18 zeroed it only in `assets.ts:261` |
| 21 | Dec3 | Section 179 on a same-year exit is unchanged | could not tell | | Need the text that bars or allows section 179 for property disposed of in its first year (Reg. 1.179 or Pub 946); the search did not find it |
| 22 | Dec3 | Form 8911 line 11 not checked against the asset's section 179 | fixed | | Commit 5202316a7; `8911/QUESTIONS.md:51`, `4562/refuelingSection179.ts` |
| 23 | Dec3 | Form 540 line 13 reads a waiting Form 1040 line 11b as $0 | fixed | | Commit f811e3ea5; `state/ca/540/taxableIncome.ts:48-52` |
| 24 | Dec3 | Schedule CA (540NR) line 30: Form 540NR never asks the spouse-itemizes answer | fixed | | schedule-ca-540nr-F14, commit 42f10d46d; `schedule-ca-540nr/resolveInfo.ts:176-181` |
| 25 | Dec3 | FTB 5805 is Form 540 only; 540NR line 123 is a named gap | open gap | | `state/ca/540nr/refundOrAmountDue.ts:148-159` |
| 26 | Dec3 | Ten prorated CA credits on 540NR and Schedule S for a nonresident not written | open gap | | `schedule-s/returnAmounts.ts:35-37` (`NOT_FORM_540`); `540nr/QUESTIONS.md:39` |
| 27 | Dec3 | `activitiesOnReturn.ts` gives back nothing for Form 8881 on Schedule C | fixed | | `facts/kinds/activitiesOnReturn.ts:265-274` now lists the 8881 reductions |
| 28 | Dec3 | 8881/QUESTIONS.md item 2 disagrees with the Schedule CA line 6 fix | open bug | medium | Farm: add-back by R&TC 17024.5(b)(9) (schedule-ca-F28, `schedule-ca/farmPlanCredit.ts`). Schedule C: `californiaAddsBack: false` (`activitiesOnReturn.ts:272`). Same credit, two rules |
| 29 | Dec3 | FTB 3809 `TWO_NOL_FORMS` gap no longer needed | fixed | | The constant no longer exists in `engine/src` |
| 30 | Dec3 | Community property: schedules and 8959/EIC use the filer's own documents | open gap | | Form 1040 lines are named gaps when column B differs (`federal/1040/communityProperty.ts:46-57`). 8959 and EIC disregard community property by law, so their use of own documents looks right |
| 31 | Dec3 | EIC `agiFloor` leaves out a Form 4835 loss | open bug | medium | Same bug as #77 (`schedule-eic/possible.ts:298-319`) |
| 32 | Dec3 | FTB 3514 line 87 waits on a missing SSN with nothing to ask | fixed | | `state/ca/3514/resolveInfo.ts:148-150` asks both SSNs |
| 33 | Dec3 | EIC Worksheet B Part 3 for a statutory employee is a named gap | open gap | | `schedule-eic/outcome.ts:24-25, 181` |
| 34 | Dec3 | Statutory W-2 box 1 counted in `qbi/incomeBound.ts` | not a bug | | Box 1 is used there only for the dependent standard deduction cap, where it is earned income (`qbi/incomeBound.ts:44-47`) |
| 35 | Dec3 | Statutory W-2 box 1 counted in Form 172 `wagesRuleOutNol` | fixed | | `172/resolveInfo.ts:57-58` (`wagesOf` leaves it out) |
| 36 | Dec3 | Statutory W-2 box 1 counted in Schedule CA (540NR) | fixed | | `schedule-ca-540nr/resolveInfo.ts:64-69` |
| 37 | Dec3 | Statutory W-2 box 1 counted in FTB 3514 | open gap | | Named gap `state/ca/3514/lines.ts:26-27, 139` |
| 38 | Dec3 | Section 962: no statement for Form 1040 line 16 | open bug | low | `1040/taxAndCredits.ts:34` "The engine writes no statement"; the instructions require one. No dollars |
| 39 | Dec3 | Form 2210 line 1 keeps the section 965 liability | not a bug | | `irs-2210-inst-2025::sec::line-1::b01` says "You may exclude": optional. `2210/QUESTIONS.md:107` records it; its reason ("no fact") is stale now that `965-a/triggered.ts` exists |
| 40 | Dec3 | Form 1118 lines 8a/10 and Form 8993 line 22 are stated, not joined | open gap | | Listed under "Links to join" (`8993/QUESTIONS.md:41-45`); Form 1040 line 16 uses the computed figures (`federal/section962Tax.ts`) |
| 41 | Dec4b | A K-1 with Schedule K-3 can hold foreign income the 1116 election misses | open gap | | `passThrough/routing.ts:282-287`: K-3 attached is a named gap on Schedule E |
| 42 | Dec4b | A stated ISO spread has no vesting rule | not a bug | | The stated amount is the adjustment; above $10,000 Form 3921 is required (`engine/src/isoSpread.ts:92-105`) |
| 43 | Dec4b | An earlier year's ISO exercise that vests in 2025 has no input | open bug | medium | `isoSpread.ts:107-121` reads only 2025 Forms 3921 or a stated 2025 spread; nothing asks about unvested shares from earlier exercises |
| 44 | Dec4b | Foreign wages without Form 2555, and foreign rent, have no foreign mark | duplicate | | 1116-F2 row: "no question was added" (`docs/law-audit/fixes/1116.md:7`) |
| 45 | Dec4b | Forms 8834 and 8911 keep their own "Form 6251 line 8 is a gap" | fixed | | Both now use `6251/amtForeignTaxCredit.ts` (`8834/credit.ts:180`, `8911/credit.ts:226`) |
| 46 | Dec4b | Forms 3800 and 8911 list Form 5695 as not computed | fixed | | `3800/tax.ts:102`, `8911/credit.ts:128` read Form 5695 line 15 |
| 47 | Dec4b | Cade's clean vehicle and refueling tools lack the passive fields | open gap | low | Engine asks `passive` (`facts/kinds/cleanVehicle.ts:86-92`, `refuelingProperty.ts:103-111`); `cade/src/mastra/tools/ingestCleanVehicleReport.ts` has no such field and no refueling tool exists. The return waits; no wrong number |
| 48 | Dec4b | FTB 3801-CR Part VI (basis election) has no cap | fixed | | 3801-cr-F4; `state/ca/3801-cr/QUESTIONS.md:60` |
| 49 | Dec4b | FTB 3801-CR basis election has no Form 4797 / Schedule D-1 link | open gap | | Documented "not now": the sale's California basis is a stated answer (`3801-cr/QUESTIONS.md:60`) |
| 50 | Dec4b | Form 8582-CR makes Form 2555 a gap | open gap | | `8582-cr/returnInputs.ts:29, 87` |
| 51 | Dec4b | Schedule RDP: partner's Form 1098-E box 2 has no field | open bug | medium | `state/ca/schedule-rdp/sources.ts:68-71` checks only this filing's box 2; the partner's interest is used in full (`lines.ts:332`) |
| 52 | Dec4b | A farm's section 179 gap leaves Schedule RDP line 6 asking nothing | open gap | | The farm gap carries to the line; no wrong number |
| 53 | Dec4b | FTB 3805V filing test leaves out the Form 461 loss list | fixed | | `state/ca/3461/mustFile.ts:112-131` adds `form461OtherLosses` |
| 54 | Dec4b | FTB 3805V filing test treats the capital loss carryover as nonbusiness | open bug | low | `3461/mustFile.ts:58-62` counts only the 2025 business capital loss; the carryover's business part never files the form. Changes only next year's carryover |
| 55 | Dec4b | NOL marriage question not asked with only a carryover | open bug | medium | `172/resolveInfo.ts:96-99` returns before `form172MissingInputs`; `schedule-1/nolDeduction.ts:79-80` gaps only on an explicit `false` |
| 56 | Dec4b | A pedigreed QEF's sale is ignored by Form 8621 | open bug | medium | A QEF `disposition` makes no Form 8949 row and no gap (`8621/fund.ts:60` uses it for Part IV only); the gain is lost unless a separate sale fact exists |
| 57 | Dec4b | A QEF distribution's foreign tax has no field | open bug | medium | `facts/kinds/pficFund.ts:141` `distributions?: number`; only section 1291 distributions carry `foreignTaxWithheld` (`:57-58`, read in `8621/line15.ts:101`) |
| 58 | Dec4b | Schedule CA: stale "no ingestion path" gap reasons | not a bug | | Stale text in `schedule-ca/otherGains.ts:19-24`, `form8853.ts:21-23`, `foreignExclusion.ts:22-26`, `nolDeduction.ts:64`; no dollars |
| 59 | Dec4b | `TAKES_FORM_540_FORM` still lists FTB 3801 for line 5 | not a bug | | FTB 3801 is still Form 540 only (`state/ca/3801/formScope.ts:141` `NONRESIDENT_GAP`) |
| 60 | Dec4b | `CA_SECTION_179D_GAP` text is stale | not a bug | | Text only (`schedule-ca/answerLines.ts:90-91`) |
| 61 | Dec4b | Pub 1032: military pay does not lower the casualty 10% floor | open bug | medium | `schedule-ca-540nr/militaryPay.ts:151-154` adjusts lines 11, 12, 23, 29, not line 15. `ftb-pub-1032-2025::sec::modified-federal-adjusted-gross-income::b01` |
| 62 | Dec4b | Pub 1032: military pay does not lower the 540NR exemption credit phase-out | open bug | medium | No military-pay read in `state/ca/540nr/` (grep); same Pub 1032 block names the exemption credit |
| 63 | Dec4b | FTB 3800 files only on the documents' interest, dividends and sales | fixed | | 3800-ca-F1, commit 63908701c (`3800-ca/whoFilesByLines.ts`) |
| 64 | Dec4b | FTB 3800 has no qualified disability trust rule | could not tell | | R&TC 17041(g)(1) adopts IRC 1(g), which includes 1(g)(4)(C); FTB 3800's earned income text (`ca-3800-inst-2025::sec::part-i-child-s-net-unearned-income::b02`) does not name it. Needs a person's decision |
| 65 | Dec4b | Schedule B line 7a counts a possession resident's own accounts as foreign | open bug | low | `8938/resolveInfo.ts:53-68` uses all assets; 8938-F1's `possessionAsset` filter (`8938/assetsCounted.ts:70`) is not applied. A box, no dollars |
| 66 | Dec4b | A code P IRA Form 1099-R goes on 2025 lines 4a/4b | open bug | medium | `1040/retirementSlots.ts:228-252`: IRA rows take box 2a whatever the code; code P is gapped only for employer plans (`line1hGaps.ts:23-24`) |
| 67 | Dec4b | Form 8863 MAGI misses Puerto Rico income | fixed | | `8863/credit.ts:59-68`, `filingInfo.ts:72-76` |
| 68 | Dec4b | FTB 3885A line 3 depreciates an asset placed and gone in 2025 | open bug | medium | `state/ca/3885a/lines.ts:123-131` never reads `sameYearExit`; only the convention test skips it (`:112`) |
| 69 | Dec4b | Schedule D (540) does not guard a Form 4684 amount | open bug | medium | `schedule-d-ca/otherSources.ts:1-26` guards 6781, 8824, 8621, 8814, not 4684; a casualty gain in federal line 10 moves to Schedule CA line 7a in silence |
| 70 | Dec4b | Real estate sale with codes E, H or L is a gap with stale text | open gap | | `schedule-d-ca/lines.ts:20-21` "models the adjustment on neither return" is stale; the gap holds |
| 71 | Dec4b | California basis of a QOF interest (no step-up) is not asked | open bug | medium | `schedule-d-ca/mustFile.ts:59-68`: CA basis is an optional stated answer; `qof.ts` asks only `californiaTaxedGain` |
| 72 | Dec4b | Form 8911 reads K-1 code AO by box number, ignoring a Form 8082 change | open bug | medium | `8911/resolveInfo.ts:20-28` reads `readK1Facts` as printed, not `k1AsReported` (`passThrough/items.ts:341-354`). The second half ("a credit item with a treatment change read before the limits") could not be told |
| 73 | Dec6 | Merged PRs #796, #797, #798 | not a bug | | Status line |
| 74 | Dec6 | Schedule 2 lines 18/21 add a waiting 17n or Form 8611 as 0 | open gap | low | 17h is fixed (`schedule-2/waits.ts:16-22`); 17n (`8866/results.ts:48-50`) and line 16 (`8611/results.ts:30`) can be blank while waiting and are still summed. Each wait has its own missing input |
| 75 | Dec6 | Address and routing helpers duplicated across refund forms | not a bug | | Proposal (housekeeping) |
| 76 | Dec6 | FTB 3596 and Form 8911 `filesOnlyWithAmountOn` on another form's line | fixed | | FTB 3596 now uses `filesWhenItsLines` (`3596/spec.ts:16`); Form 8911 lists its own line 3 too (`8911/bindings.ts:22`) |
| 77 | Dec6 | `agiFloor` omits computed Schedule 1 deductions | open bug | medium | `schedule-eic/possible.ts:156-172, 298-319`: no student loan interest, educator expenses, Form 4835 loss. Still gates Schedule EIC (`:426-427`), FTB 3506 (`3506/resolveInfo.ts:246-249`), FTB 3514. Schedule R and 8863 no longer use it; 8880 has a fallback |
| 78 | Dec6 | Credit Limit Worksheets add waiting Schedule 3 lines as $0 | open gap | low | `8863/credit.ts:133-138` sums lines 1, 2, 6d, 6l. A gap there blanks the result (gapsOnRead); a wait comes with its source's missing input |
| 79 | CP1 | Merged PRs #799, #800 | not a bug | | Status line |
| 80 | CP1 | Eager reads of a fallback line can taint a settled result | not a bug | | Pattern note; the case was fixed in 8862-F4 |
| 81 | CP1 | `filesOnlyWithAmountOn` companions must treat stop-lines as false | not a bug | | Pattern note; fixed in 8862-F3/F4 |
| 82 | CP1 | No notice or attached-statement primitive (8886-F3, F6) | not a bug | | Proposal; recorded in 8886 fix record |
| 83 | CP1 | Merged PR #801 (8962) | not a bug | | Status line |
| 84 | CP1 | Waiting cross-form lines drop to $0 in `sum(...)` | not a bug | | Pattern note; concrete cases are #74 and #78 |
| 85 | CP1 | Merged PRs #802, #803, #804 | not a bug | | Status line |
| 86 | CP1 | Stale short-circuits in `waitsFor6g` and Form 8396 `line9Of` leak $0 | not a bug | | 8812 reads line 6g, so a gap there blanks the line (gapsOnRead); `8396/bindings.ts:56-63` returns blank, not $0 |
| 87 | CP1 | Schedule SE line 8a sums only W-2 boxes 3 and 7 | fixed | | `schedule-se/resolveInfo.ts:222-236` adds tier 1 RRTA compensation |
| 88 | CP1 | `excessSocialSecurity.ts` duplicates `isRailroadW2` | not a bug | | Housekeeping (`schedule-3/excessSocialSecurity.ts:57`) |
| 89 | CP1 | Audit decision-only fallbacks and stale calendar-year links | not a bug | | Proposal |
| 90 | CP1 | Merged PR #805 (8867) | not a bug | | Status line |
| 91 | CP1 | Merged PR #806 (Schedule F) | not a bug | | Status line |
| 92 | CP1 | Information-return boxes and statutory limits belong in the `*OnReturn` pipeline | not a bug | | Pattern note |
| 93 | CP1 | Merged PR #807 (Schedule R) | not a bug | | Status line |
| 94 | CP1 | Migrate `agiFloor` forms to `filesWhenItsLines` | open bug | medium | Same as #77 |
| 95 | CP1 | Age-65 checks read `bornBeforeJan2_1961` instead of `reached65ByDeath` | not a bug | | Form 1040 line 12d applies it (`1040/deductions.ts:55-60`); the CA senior exemption text has no death rule (`ca-540nr-booklet-2025::sec::line-9-senior-exemptions::b01`) |
| 96 | CP1 | Audit credit forms for nonresident or dual-status checks | not a bug | | Proposal |
| 97 | CP1 | Centralize Schedule 3 credit-limit guards | not a bug | | Proposal; see #78 |
| 98 | CP1 | Merged PR #808 (Schedule J) | not a bug | | Status line |
| 99 | CP1 | QDCG shortcuts must guard every Schedule D Tax Worksheet trigger | not a bug | | Pattern note; Form 2210 guards the 4952 election (`2210/returnAmounts.ts:285-286`); schedule-j-F8 is a reported gap |
| 100 | CP1 | Form 8379 line 13a: W-2 box 1 that goes on Schedule 1 has no owner | open bug | medium | `8379/resolveInfo.ts:44` `line1aWages` is all of box 1, including inmate pay and nonqualified pension that Form 1040 line 1a leaves out |
| 101 | CP2 | `qbiIncomeMayExceedThreshold`: MAGI bound omits Form 1040 lines 1b and 1d | open bug | medium | `8960/mustFile.ts:134-191` has no household employee wages or Medicaid waiver payments; used by `qbi/incomeBound.ts:66-70` and 8960 must-file |
| 102 | CP2 | QBI bound subtracts the standard deduction for a dual-status alien | open bug | medium | `qbi/incomeBound.ts:32-48` has no dual-status check; such a filer has no standard deduction |
| 103 | CP2 | Pre-resolver helpers skip gaps that live only in a resolver | not a bug | | Pattern note; the 8606 and FTB 3805P cases were fixed in 8915-F F4 |
| 104 | CP2 | International forms use the IRS yearly average, not the H.10 business-day average | open bug | medium | Still in `5471-schedule-e/rates.ts:55`, `8865/translate.ts:63`, `1118/deemedPaid.ts:44`. Fixed for Schedules H, I-1, M and Form 8858 (decisions 8858-1, 5471-schedule-i-1-1, 5471-schedule-m-1). Dollars small |
| 105 | CP2 | Zero-dollar guards must still ask when companion facts exist | not a bug | | Pattern note |
| 106 | CP2 | CA credit forms cap Schedule P at line 8 (A2) and line 18 (B2) | fixed | | All `creditUsed.ts` now use 9 and 19 (e.g., `3531/creditUsed.ts:49`, `3820/creditUsed.ts:53`) |
| 107 | CP2 | FTB 3840 leaves header fields blank like 3872-F2 | open bug | low | `state/ca/3840/bindings.ts:114-127` binds additional information, private mailbox and foreign address to `blank` |
| 108 | CP2 | Form 3800 Part IV checks no line-specific origin-year windows | open bug | low | `3800/sources.ts:136-158`. Input check only: a real carryover always has a valid origin year |
| 109 | CP2 | No Form 7220 for the PWA increased credit | open bug | medium | `7213/QUESTIONS.md:25`, `8911/QUESTIONS.md:72-75`: "not now", but no gap. "You must complete Forms 7213 and 7220 ... to claim the increased credit" |
| 110 | CP2 | `lessOne` floors overlap instead of checking expenses used by another credit | could not tell | | Deduction cuts are applied in order and floored (`activitiesOnReturn.ts:398-430`). Need each credit's rule on wages counted for two credits to tell whether a credit base double-counts |
| 111 | CP3 | Annual thresholds ignore a decedent's short year | not a bug | | Pattern note; the 8873 case was fixed in #822 |
| 112 | CP3 | 38 CA forms use `namesOnReturn` instead of `namesOnCaliforniaReturn` | fixed | | No `namesOnReturn(` left under `engine/src/state/ca` |
| 113 | CP3 | 8858/DECISIONS.md header breaks `npm run decisions` | fixed | | Row 8858-1 is in `docs/rule-decisions.md:345` |
| 114 | CP3 | FTB 3532 checks the closed relationship set | open gap | | An unknown spelling falls to "a person checks the box" gap (`state/ca/3532/qualifyingPerson.ts:164-172`) |
| 115 | CP3 | Form 8814 checks the closed relationship set | open bug | medium | `8814/parent.ts:55-58`: a variant not in the set (for example "great-grandchild") passes as the filer's own child |
| 116 | CP3 | FTB 3506 line 1f uses the mailing address and allows a P.O. box | open bug | low | P.O. box now rejected (`3506/resolveInfo.ts:42-44, 115-116`). The household employee's place is still `identity.address` (`:59-75`), not the principal residence |
| 117 | CP3 | FTB 3592 and 3503 read `num(...) ?? 0 > 0` on a carryover fact | open bug | low | `3592/resolveInfo.ts:71`, `3503/resolveInfo.ts:121`: a malformed carryover fact counts as 0 and asks nothing |

## Open bugs

### High

- **#4 California HSA earnings (Schedule CA lines 2 and 3, column C).** The engine adds HSA interest and dividends to California income only if the taxpayer states them as a line 2b or 3b addition (`schedule-ca/partIStated.ts:170-174`; the stated key's comment names HSA earnings, `facts/kinds/caScheduleCaAdjustments.ts:76`). Nothing asks for them when Form 8889 files. FTB Pub 1001 says: "all interest earned and any taxable dividends earned on HSAs are taxable in the year earned" (`ftb-pub-1001-2025::sec::health-savings-account-hsa::b01`). Example: $2,000 of HSA dividends leaves California income $2,000 short, about $186 at 9.3%. Smallest fix: ask the California HSA earnings when an HSA holder files Form 8889, and add them to lines 2/3 column C.

### Medium

- **#77, #31, #94 `agiFloor` misses deductions.** The EIC's least-AGI bound leaves out student loan interest, educator expenses and a Form 4835 loss (`schedule-eic/possible.ts:156-172, 298-319`). Schedule EIC, FTB 3506 and FTB 3514 use it to rule the credit out, with no later check on the real line 11. Example: single, one child, $49,000 wages, $2,000 interest, $2,500 student loan interest: the floor is $51,000 (over the $50,434 limit), so the EIC is ruled out, but AGI is $48,500. Fix: add those deductions to the bound, or move these forms to `filesWhenItsLines` as Form 8880 did.
- **#6 Trader's Schedule C on Schedule SE.** `schedule-se/person.ts` puts every Schedule C on line 2 except a notary's and a statutory employee's, so a business with `tradesFinancialInstruments` and a profit pays SE tax. Pub 550: "Gains and losses from selling securities or commodities as a trader are not subject to self-employment tax" (`irs-pub-550-2025::sec::special-rules-for-traders-in::b05`). The 8960 instructions say a trader's expenses may reduce SE income, so a loss may stay; a person should decide that half. Fix: keep a trading business's profit off line 2.
- **#18 Form 2106 and the 40% election.** `2106/depreciation.ts:139-160` uses 100% for a vehicle acquired after January 19, 2025 unless the vehicle itself says `elected_40_percent`. The section 168(k)(10) election is for the year, and Form 4562 already reads the 2106 side (`4562/classElections.ts:76-78`). Example: a $30,000 car, 100% use: 100% gives the $20,200 cap, 40% gives about $15,600. Fix: read the return's class elections in 2106, as `electionOut.ts` does for the election out.
- **#19 Form 2106 mid-quarter basis.** The joined test uses `cost - section179` for Form 4562's assets (`2106/midQuarter.ts:62-67`), but Form 4562 tests `depreciableBasis` after credit reductions (`4562/lines.ts:107-110`). With a Form 3468 or 8911 basis cut, the two can disagree and pick the wrong convention. Fix: use `federalAssetFigures(asset).depreciableBasis` and skip same-year exits there too.
- **#20 Listed property placed and gone in 2025.** `4562/listed.ts:121-157` figures MACRS for a 2025 listed asset whatever its `sameYearExit`. Reg. 1.168(d)-1(b)(3)(ii): "No depreciation deduction is allowed for property placed in service and disposed of during the same taxable year" (quoted in `4562/assets.ts:257`). Fix: return 0 depreciation in `firstYearRow` when `sameYearExit` is set.
- **#68 FTB 3885A same-year exit.** `state/ca/3885a/lines.ts:123-131` depreciates such an asset for California while federal gives 0, so column B subtracts the difference. Fix: the same zero rule as federal.
- **#28 Form 8881 in California.** For a farm, Schedule CA line 6 gives back the deduction the 8881 credit took (schedule-ca-F28, R&TC 17024.5(b)(9): "Federal tax credits and carryovers of federal tax credits" do not apply). For a Schedule C business, `activitiesOnReturn.ts:272` says `californiaAddsBack: false` and 8881/QUESTIONS.md item 2 says no adjustment. One of the two is wrong. Fix: pick one reading in a DECISION and apply it to both lines.
- **#43 ISO shares that vest in 2025.** An exercise of unvested shares in an earlier year with no 83(b) election creates the AMT adjustment when the shares vest. `isoSpread.ts` reads only 2025 Forms 3921 and a stated 2025 spread, and asks nothing about earlier exercises. Fix: a question and an input for vesting in 2025.
- **#51 Partner's Form 1098-E box 2.** Schedule RDP gaps line 21 only when this filing's 1098-E has box 2 checked (`schedule-rdp/sources.ts:68-71`); the partner's interest is used in full (`lines.ts:332`). The federal rule gaps the same case (`schedule-1/studentLoanInterest.ts:94`). Fix: a box 2 field on the partner fact, gapped the same way.
- **#55 NOL marriage question.** On a joint return with only an NOL carryover, `172/resolveInfo.ts:96-99` returns before the question is asked. Schedule 1 line 8a then deducts the whole carryover (`nolDeduction.ts:79-80` gaps only on an explicit "no"). The 172 instructions limit a pre-marriage loss to the spouse who had it (`marital.ts:20`). Fix: ask `nol.spouses_married_all_years` whenever a joint return has carryover rows.
- **#56 Pedigreed QEF sale.** A pedigreed QEF's `disposition` feeds no Form 8949 row and no gap; the gain is reported only if a separate sale fact also exists. Fix: gap Schedule D when a QEF fund states a disposition that no sale fact matches.
- **#57 QEF distribution foreign tax.** The QEF part of the fund fact has `distributions?: number` (`pficFund.ts:141`) and no foreign tax; the fact forbids also recording a 1099-DIV. A withheld tax is lost from Form 1116. Fix: a foreign tax field, read by `1116/sources.ts`.
- **#61, #62 Pub 1032 military pay.** Schedule CA (540NR) lowers federal AGI by the military pay for lines 11, 12, 23 and 29 only (`militaryPay.ts:151-154`). Pub 1032 also lists the casualty 10% floor and the exemption credit phase-out (`ftb-pub-1032-2025::sec::modified-federal-adjusted-gross-income::b01`). Fix: wrap line 15 and Form 540NR line 39 the same way.
- **#66 Code P on an IRA Form 1099-R.** IRA rows go on lines 4a/4b with box 2a whatever the code (`1040/retirementSlots.ts:228-252`); code P (taxable in 2024) is gapped only for employer plans (`line1hGaps.ts:23-24`). Example: $300 of earnings on a returned 2024 excess contribution is taxed in 2025 instead of on an amended 2024 return. Fix: gap line 4b for an IRA row with code P, as line 1h does.
- **#69 Form 4684 on Schedule D (540).** Line 10 is federal line 7a, which holds a Form 4684 casualty gain from federal Schedule D, but lines 1 to 3 have no row for it (`schedule-d-ca/otherSources.ts`). The difference moves to Schedule CA line 7a in silence. Fix: a row or a gap for Form 4684's Schedule D amounts, like the other four forms.
- **#71 QOF interest basis in California.** California did not defer the gain, so its basis in a QOF interest is the full cost, but the CA basis is only an optional stated answer (`schedule-d-ca/mustFile.ts:59-68`). A sale then uses the federal basis and overstates the California gain. Fix: ask the California basis for a QOF interest sold.
- **#72 Form 8911 and Form 8082.** Line 2 reads code AO from the K-1 as printed (`8911/resolveInfo.ts:20-28`), not `k1AsReported`, and by box number, which AGENTS.md forbids. With a Form 8082 change the credit uses the wrong amount. Fix: read the pass-through items by type.
- **#100 Form 8379 line 13a.** The injured spouse's column (b) uses all W-2 box 1 (`8379/resolveInfo.ts:44`), but column (a) is Form 1040 line 1a, which leaves out inmate pay and a nonqualified pension in box 1. Fix: subtract those amounts as line 1a does.
- **#101, #102 QBI and 8960 income bound.** The MAGI upper bound has no Form 1040 line 1b or 1d (`8960/mustFile.ts:134-191`), and `certainStandardDeduction` subtracts a standard deduction a dual-status alien does not get (`qbi/incomeBound.ts:32-48`). Near the threshold Form 8995 can be chosen where 8995-A belongs. Fix: add the two lines and return 0 for a dual-status alien.
- **#104 Average exchange rates.** Schedule E of Form 5471, Form 8865 and Form 1118 still use the 3-decimal IRS yearly table, while decisions 8858-1, 5471-schedule-i-1-1 and 5471-schedule-m-1 chose the H.10 business-day average of 26 CFR 1.989(b)-1. Dollars are small (8858-1: $69,546 vs $69,500). Fix: use the same helper as Schedule I-1.
- **#109 Form 7220.** Forms 7213, 8911 and the other PWA credits take the 5x amount with no Form 7220 and no gap. Form 7213 instructions: "You must complete Forms 7213 and 7220 and attach both forms ... to claim the increased credit amount". Fix: a named gap on the increased credit until Form 7220 exists.
- **#115 Form 8814 relationship check.** `8814/parent.ts:55-58` fails only relationships in the closed set, so a spelling outside it passes as the filer's child. Fix: use `isQualifyingChildRelationship` and the child set together.
- **#13 Form 8990 receipts test.** `largeBusinessKeys` sums only Schedule C receipts (`8990/figures.ts:191-197`); a farm counts in the must-file version but rents count nowhere. With no small-business answer, the limit does not hold the interest. Very rare at this income. Fix: add rental receipts, or always ask the small-business answer when a business has interest.

### Low

- **#8 Schedule 2 line 12 prints 0.** After Form 8960 leaves the return, line 12 keeps its cached 0 (ran careane). No dollars. Fix: re-run, or clear, the fields that read a form taken off.
- **#16 Schedule E line 43.** A rental's Form 6252 gain has no activity key on Form 4797, so a real estate professional's line 43 misses it. No tax. Fix: carry the rental key through Form 6252.
- **#17 Part V and Schedule C mileage vehicles.** When Form 4562 files, Schedule C Part IV is blank and Part V has no row for a standard-mileage vehicle. Fix: give a business `vehiclesOnOtherForm` like a rental.
- **#38 Section 962 statement.** The instructions say to attach a statement showing the tax; the engine writes none. No dollars.
- **#54 FTB 3805V filing test.** The business part of a capital loss carryover does not file the form. Only the carryover to 2026 changes.
- **#65 Schedule B line 7a.** A possession resident's own accounts answer "Yes". Fix: apply `possessionAsset` in `foreignAccountsOnReturn`.
- **#107 FTB 3840 header.** Additional information, private mailbox and foreign address are always blank. Fix: copy 3872-F2's header rules.
- **#108 Form 3800 Part IV windows.** Only the 20-year floor and carryback limits are checked. An input check; no real carryover hits it.
- **#116 FTB 3506 line 1f.** A household employee's place of care is the mailing address, not the principal residence.
- **#117 FTB 3592 and 3503.** A malformed carryover fact counts as 0. Fix: ask the key again when it is not a number.
