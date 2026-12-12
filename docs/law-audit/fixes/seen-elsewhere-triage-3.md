# Triage of seen-elsewhere.md, part 3 (lines 301 to 381)

Checked on `law-audit-delivery` at `cd5ebf81f`. A wait (blank line that lists a missing input) never reaches a return that is ready to file, so a report that only says "a waiting form reads as $0" is an `open gap`, not an `open bug`. A gap on a form line also blocks the return (gapsOnRead).

| # | Section (short) | The report, shortened to one line | Verdict | Severity | Evidence (file:line, finding id, or commit) |
|---|---|---|---|---|---|
| 1 | 3523 #829 | CA forms bind header names with `namesOnReturn` under `withRdpPartnerGaps` | fixed | | No CA file calls `namesOnReturn(` now; commit 43f7f4d76 |
| 2 | 3523 #829 | CA credit forms have no MFS guard for R&TC 17039(e)(3) | not a bug | | 17039(e)(3): "the credit may be taken by either or equally divided" (ca-rtc-2025::sec::s17039::e), so one spouse may take all. FTB 3523 chose a gap on purpose (3523/figures.ts:39) |
| 3 | 3592 #830 | 3531, 3805Z, 3809, 3835, 3503 cap Section B2 at line 18 | fixed | | All now 19 (3531/creditUsed.ts:49, 3805z/creditUsed.ts:36, 3809/creditUsed.ts:50, 3835/creditUsed.ts:64, 3503/creditUsed.ts:59); commit 43f7f4d76 |
| 4 | 3592 #830 | 3503, 3531, 3548, 3835 use `namesOnReturn` | fixed | | commit 43f7f4d76 |
| 5 | 3568 #831 | 35+ CA forms use `namesOnReturn` | fixed | | commit 43f7f4d76 |
| 6 | 8995-a-sched-b #832 | Schedule A (8995-A) drops a 4th SSTB and blanks Form 8995-A | fixed | | 8995-a/schedules.ts:50-66 figures the amount directly when the business has no column |
| 7 | 3870 #834 | 30+ CA forms use `namesOnReturn` | fixed | | commit 43f7f4d76 |
| 8 | 3821 #835 | 3507 uses `namesOnReturn` | fixed | | commit 43f7f4d76 |
| 9 | 3821 #835 | 3814, 3820, 3808, 3540 stop Section A2 at line 8 | fixed | | `LAST_SECTION_A2_LINE = 9` in each; 3540/scheduleLine.ts:41 `[6, 7, 8, 9]` |
| 10 | 3821 #835 | 3548, 3820, 3814, 3831 gap on Form 540 line 35 > $5M instead of reading businessCreditLimit | open gap | | 3820/creditUsed.ts:213, 3814:145, 3831:114, 3548:170 return `OVER_BUSINESS_CREDIT_LIMIT`; over-cautious, no wrong number |
| 11 | 3913 #836 | `withRdpPartnerGaps` leaves 3541 program and election boxes active on RDP filings | fixed | | 3541/bindings.ts:308-309 wrap them in `gapsOnRdpFiling` |
| 12 | 3913 #836 | 3514 `0.header.separated_spouse_eitc` stays active on RDP filings | not a bug | | A box from this filing's own answers (3514/bindings.ts:77-85); every amount on the form is a gap on an RDP filing, so no dollars |
| 13 | 6765 #838 | 3885A `isResearchCost` misses "174(b)" and similar | open bug | medium | 3885a/amortization.ts:53-57 exact match on "174"/"174A"; 6765/coordination.ts:32-34 matches prefixes |
| 14 | 5884 #839 | 8844, 8932, 8994 helpers reduce Schedule C line 26 while their form is gapped | fixed | | Helpers return an empty map when stopped: empowermentZone.ts:243, paidFamilyLeave.ts:372, differentialWageGap.ts:194-203 |
| 15 | 5884 #839 | 8932/8994 conflict gap on Form 3800 with no hold on Schedule C/F | open gap | | 8932/form3800.ts:101-106 puts the conflict gap on Form 3800, which blocks Form 1040 |
| 16 | 5471-core #840 | Form 1116 `cfcInclusionOnReturn` does not pass filing status/SSNs/boycott gap | open bug | low | 1116/otherForeignIncome.ts:24; only changes the no-Form-1116 election when the taxpayer's own inclusion is 0 and the spouse is in item H |
| 17 | 5471-core #840 | Schedule M uses a 3-decimal calendar-year rate, not H.10 | fixed | | 5471-schedule-m/averageRate.ts:49-56 (decision 5471-schedule-m-1) |
| 18 | 7211 #841 | `trustsWithCredit` `(amount ?? 0) !== 0` in 8586, 8835, 7207 | fixed / open gap | | 8835/passThroughCredits.ts:62 and 7207/passThroughCredit.ts:46 fixed; 8586/passThroughCredits.ts:61 still drops it, but a 1041 credit item has no route, so Schedule E line 41 is a gap (passThrough/routing.ts:273) |
| 19 | 8833 #843 | Form 1116 line h is a gap for a taxpayer living abroad | open gap | | 1116/resolveInfo.ts:181-183, bindings.ts:176 `unsupported(NO_RESIDENCE)` |
| 20 | 7204 #844 | Schedule C (1116) Part V prints `referenceId` without format or uniqueness check | open bug | low | 1116-schedule-c/plan.ts:309; text box only |
| 21 | 7204 #844 | Form 1116 stated foreign taxes: no check that cash-basis `datePaid` is in 2025 | open bug | low | 1116/sources.ts:184-200; dollars only when the stated date contradicts the year (contested taxes are checked, resolveInfo.ts:219-236) |
| 22 | 8846 #846 | `californiaAddsBack: false` for 8881, 8882, 8900 should be checked against R&TC 17024.5(b)(9) | could not tell | | activitiesOnReturn.ts:271-295. Recorded as open questions (8881 QUESTIONS 2, 8882 item 8, 8900 item 7). 8896 now adds back by the same 17024.5(b)(9) reasoning; a person must decide California conformity |
| 23 | 8882 #848 | 8896, 8900, 8908, 8941, creditBasisScope place against unreduced businesses | not a bug | | 8896 (figures.ts:73-75) and 8908 (form3800.ts:81) now take `placedOn`; for 8900/8941 a clash needs two credits on one asset or line whose sum passes the line, which credit rates make impossible |
| 24 | 3596 #849 | Form 8867 `STATED_KEYS` ignores `return_preparer.paid_preparer` | open bug | low | 8867/resolveInfo.ts:12; a paid-prepared EIC/CTC/AOTC/HOH return with only the signing preparer files no Form 8867 (no dollars) |
| 25 | 3596 #849 | Form 8867 `filesOnlyWithAmountOn` overrides `must_file_8867 = true` | not a bug | | 8867/bindings.ts:262-267 includes the HOH box; with no benefit box checked the form is not required |
| 26 | 8933 #850 | Audit checklist (TIN matching, date formatters, certification boxes) | not a bug | | A proposal with no named case |
| 27 | 5870a #851 | CA resolvers gated on `must_file_ca_540` drop Schedule CA (540NR) amounts | not a bug | | 5870a/resolveInfo.ts:81 reads `files540NR`; schedule-ca-540nr/bindings.ts:48 lists form-5870a |
| 28 | 3835 #852 | Check gap order before `<= 0` returns in credit forms | not a bug | | A proposal |
| 29 | 8611 #853 | 8697 and 8866 accept a malformed `filedAndPaidOn` and use April 15 | open bug | low | 8697/interest.ts:25-29; facts/kinds/lookBackInterest.ts:85 has no date check. Malformed input only |
| 30 | 8865 #856 | International schedules may omit income or companion forms; apply spouse filtering everywhere | could not tell | | Names no line; would need one failing case |
| 31 | 8896 #858 | 8826/8882 coordination call `lowSulfurDieselFigures` without `placedOn` | not a bug | | 8826/coordination.ts:183, 8882/coordination.ts:204. Only when Form 8896 already has its own gap, which blocks the return |
| 32 | 5471-rest #847 | Precompute H.10 averages per copy for speed | not a bug | | Performance advice |
| 33 | 8932 #860 | 5884/8844/8994 combined wage reductions can clamp at $0 | not a bug | | activitiesOnReturn.ts:402 floors at 0, but each credit is a fraction of distinct wages already in the line (8844 and 8994 count wages net of the others), so the sum cannot pass the line |
| 34 | 3503 #861 | 3531, 3809, 3835, 3801-CR stop at line 18 | fixed | | 3801-cr/creditUsed.ts:78 `[16, 17, 18, 19]`; others 19; commit 43f7f4d76 |
| 35 | 8908 #859 | Form 7220 not modeled across PWA credit forms | duplicate | | 7211-F9, 7213-F2, 7218-F1, 8911-schedule-a-F2: needs a person; 3468-F1: gap reported |
| 36 | 8908 #859 | Basis-reducing credits should check basis left after earlier credits | not a bug | | A proposal |
| 37 | 1118 #862 | Look for boycott guards and fiscal-year matching elsewhere | not a bug | | A proposal |
| 38 | 3547 #864 | 3814, 3831, 3820 add K-1 credit on Schedule CA line 5 col C with K-1 col (c) stated | fixed | | Each `deductionReduction.ts` adds 0 on line 5 (3814:15, 3831:21, 3820:25) |
| 39 | 3541 #865 | Header boxes unguarded, names dropped on RDP filings | fixed | | Rows 1 and 11 |
| 40 | 3541 #865 | Non-Schedule-P paths should check the $5M aggregate limit | not a bug | | A proposal; the forms gap above $5M (row 10) |
| 41 | 3800-ca #868 | Form 8615 line 1 earned income omits partnership guaranteed payments for services | open bug | medium | 8615/childReturn.ts:83-87 counts only Form 1040 line 1z, Schedule C/F profit and a disability trust |
| 42 | 3554 #867 | 3547, 3808, 3814, 3820, 3831 cap Section A2 at line 8 | fixed | | All `LAST_SECTION_A2_LINE = 9` |
| 43 | 5713 #871 | Schedule B asks an entry for operations outside the boycotting country | not a bug | | 5713-schedule-b/lines.ts:84-95 asks `boycottOperation`; an operation outside the country can still be a boycott operation, so the question is needed |
| 44 | 3805z #869 | 3541 guards own credit > $5M, others guard line 35 > $5M | not a bug | | 3541 credits go through schedule-p/businessCreditLimit.ts (3541/partIV.ts:17); no wrong number found |
| 45 | 3814 #872 | 3540 and other A2 forms cap at line 8 | fixed | | 3540/scheduleLine.ts:41 |
| 46 | 5074 #874 | Schedule 1 line 20 blank on a joint return where only the spouse contributed to a traditional IRA | open bug | medium | schedule-1/answers.ts:107 reads the taxpayer only; answerBindings.ts:89 returns blank before `JOINT_RETURN_GAP` |
| 47 | 7207 #875 | 8835 `differs()` compares raw addresses | fixed | | 8835/copies.ts:157-175 uses normalized address and rounded coordinates |
| 48 | 7207 #875 | 7210 and 7211 compare addresses with trim/lowercase only, 7211 compares raw coordinates | open bug | low | 7211/copies.ts:79-101, 7210/facility.ts:97-118; electricityFacilities.ts:100 is fixed |
| 49 | 1116-sched #866 | Audit guards when widening a type to `Unsupported`; test fixture tips | not a bug | | Advice |
| 50 | 8689 #876 | Form 2210 line 2 subtracts only the first Form 5329's non-distribution taxes | open bug | medium | 2210/returnAmounts.ts:136-139 with 5329/taxTotals.ts:174-182 (copy 0 only); the comment at returnAmounts.ts:31-35 admits it |
| 51 | 3808 #870 | 3554, 3814, 3820, 3831 cap A2 at line 8 | fixed | | All 9 |
| 52 | 3808 #870 | 3807 ignores `row.percentage` on trade lines | not a bug | | By design: trade lines take Section A line 4 (3807/resolveInfo.ts:161-163; fact doc facts/kinds/caLambra.ts:114-121) |
| 53 | 8994 #877 | 8826 coordination adds Form 5884 wages without `workOpportunityGap` check | not a bug | | 8826/coordination.ts:89; only matters when Form 5884 already has its own gap, which blocks the return |
| 54 | sched-g-1 #881 | Form 4972 lets disqualifying 1099-R codes (5, 9, G, L, U, ...) through | open bug | medium | 4972/copies.ts:62-82 rejects only IRA/Roth codes and 8, P, E. Very rare (born before 1936) |
| 55 | 8911 #883 | Form 7220 not modeled | duplicate | | 8911-schedule-a-F2 (needs a person) |
| 56 | 8911 #883 | Reuse `FormSpec.filesOnlyWith` for child schedules | not a bug | | A proposal |
| 57 | 3540 #884 | Form 540 line 63 prints a partial sum while a recapture waits | open gap | | 540/otherTaxes.ts:109-113; line 64 waits (otherTaxes.ts:153-160), so the return waits too |
| 58 | 965-a #885 | Multi-year spreads should check date of death | not a bug | | A proposal |
| 59 | 3807 #888 | 3805Z and 3809 lack same-year NOL exclusivity (R&TC 17276.7(d)) and multiple-business guards | open bug | medium | 3805z/resolveInfo.ts:246 reads one business fact; no same-year check against FTB 3805V in 3805z/ or 3809/ (only 3807/figures.ts:78) |
| 60 | 3807 #888 | 3809 lacks a pre-2008 NOL expiry guard | fixed | | 3809/figures.ts:64, 230-231 |
| 61 | 2555 #889 | Form 5329 `rothMagiOf` reads a waiting 8815/8839 line as $0 | open gap | | 5329/taxTotals.ts:49; a waiting Form 8815 makes Schedule B wait (schedule-b/interestLines.ts:56-67); any wait lists a missing input |
| 62 | 3809 #890 | 3805Z accepts pre-2008 EZ NOL carryovers with no expiry guard | open bug | medium | 3805z/figures.ts:111-121; FTB 3809 and 3807 gap the same case |
| 63 | 3809 #890 | 3805Z and 3807 Worksheet II line 1 leaves out casualty, disaster and Schedule A business deductions | open bug | medium | 3805z/figures.ts:117,121 use Section B line 14; 3807/figures.ts:146. Text: ca-3805z-booklet-2025::sec::form-540-and-form-540nr-filers::b01 |
| 64 | 3831 #891 | 3820 double-counts K-1 credit on line 5 and has a spurious 3801-CR gap | fixed | | 3820/deductionReduction.ts:25; no 3801 check left in 3820/creditUsed.ts (commit ac304efb0) |
| 65 | 3831 #891 | 3541 credit-program boxes under `0.header.*` bypass the RDP gap | fixed | | Row 11 |
| 66 | 3521 #892 | Schedule S line 2 reads renter's credit while its record waits | open gap | | schedule-s/returnAmounts.ts:48-52; the waiting record lists a missing input |
| 67 | 3521 #892 | Schedule S line 2 omits the Section B1 household credits | open bug | medium | schedule-s/returnAmounts.ts:129-150 sums every credit of line 47 except joint custody HOH, dependent parent and senior HOH (schedule-p/sectionB1.ts:265) |
| 68 | 3820 #893 | 3547 still double-counts on Schedule CA line 5 | fixed | | 3547/deductionReduction.ts:46-52 skips it when K-1 col (c) is stated |
| 69 | 3820 #893 | Credits should check same-expenditure overlap with 3820 and each other | not a bug | | A proposal |
| 70 | 3853 #886 | Recheck forms when Schedule CA lines gain support; read death/placement facts | not a bug | | Advice |
| 71 | 4197 #894 | Schedule SE ignores the declined-Form-5884 conflict mark | open gap | | schedule-se/person.ts:123,178; Schedule C/F (schedule-c/resolveInfo.ts:58) and Form 3800 carry `DECISION_CONFLICT_GAP`, which blocks Form 1040 |
| 72 | 5805f #895 | FTB 5805: no 453A interest on line 1, no K-1 estimated payments, no Schedule X guard, no prior-year no-liability question, blank waiver explanation accepted | open bug | medium | 5805/partII.ts:73; 5805/resolveInfo.ts:120-160; none of the 5805f-F1, F2, F4, F5, F6 fixes reached FTB 5805 |
| 73 | sched-r-ca #896 | Side-channel `FilingInfo` reads bypass gapsOnRead | not a bug | | Advice |
| 74 | 3532 #897 | CA forms read only `ca_return.claimable_as_dependent` | open bug | medium | schedule-p/statedInputs.ts:102-106, 540-2ez/resolveInfo.ts:98, 3532/qualifyingPerson.ts:312; 540/answers.ts:121-125 and 1040/answers.ts:166-173 check every key |
| 75 | 8936 #887 | 8863 and 5695 limit worksheets read waiting or gapped credits as $0 | open gap | | 8863/credit.ts:133-138 reads Schedule 3 through the form accessor, so a gap blanks it (gapsOnRead); a wait lists a missing input |
| 76 | 3805v #898 | FTB 3461 who-files test omits negative California K-1 Schedule E adjustments | open bug | medium | 3461/mustFile.ts:77-93 (`columnBAmounts`) has no `californiaScheduleEAdjustment`; a gap left by the 3461-F1 fix |
| 77 | 540-2ez #899 | Form 540: code 400 uncapped, HOH renter's credit without separate-residence check, senior exemption ignores death | open bug | medium | 540/contributions.ts:19-25, 540/lines.ts:139, 540/exemptions.ts:121-124; the 540 2EZ fixes F33, F31, F8 did not reach Form 540 |
| 78 | 8835 #900 | 8586 drops statement-only trust credits | open gap | | Same as row 18 |
| 79 | 8835 #900 | 7211 compares Form 3468 locations without normalization | open bug | low | Same as row 48 |
| 80 | 3506 #901 | K-1 (1065) box 13 code O has no route | open gap | | passThrough/partnershipBoxes.ts:150 `dependent_care` type has no route, so Schedule E line 41 is a gap (routing.ts:273) |
| 81 | 3506 #901 | Check FTB 3504 military pay AGI refiguring in other CA forms | not a bug | | A proposal |
| 82 | 8941 #902 | Single-fact credits (8826, 8882) cannot hold several businesses | not a bug | | Input-model note; 8941 already gaps (8941/figures.ts MULTIPLE_NON_JOINT_GAP) |
| 83 | 8912 #903 | 8911, 8834, 8859 tax-limit worksheets have no `creditsWait` | open gap | | Waiting credits list missing inputs; gaps pass through gapsOnRead |
| 84 | 3468 #904 | Check 7220 guards, post-179 basis and double claims in other forms | not a bug | | A proposal; 7220 itself is row 35 |

## Counts

84 reports from 63 bullets.

- fixed: 22 (row 18 is half fixed; it is counted as open gap)
- duplicate: 2
- open bug: 20 (high 0, medium 13, low 7)
- open gap: 12
- not a bug: 26
- could not tell: 2

## Open bugs, most severe first

There is no high. All mediums need a rare return.

1. **Row 46, Schedule 1 line 20 on a joint return where only the spouse contributed (medium).** `iraAnswers` reads only `retirement.traditional_ira.taxpayer` (schedule-1/answers.ts:107). When the taxpayer contributed nothing, line 20 returns blank at answerBindings.ts:89, before the `JOINT_RETURN_GAP` check. When the spouse's fact has only `contributions`, the spouse's Form 8606 shows `SPOUSE_WORKSHEET_GAP` (8606/resolveInfo.ts:116), so the return stops. When the spouse's fact also states `nondeductibleContributions` (for example 0), nothing stops it, and a deductible $7,000 spouse IRA is silently lost. Smallest fix: when the filing status is joint and the spouse's fact has contributions above 0, return `unsupported(JOINT_RETURN_GAP)` from line 20.
2. **Row 67, Schedule S line 2 leaves out the Section B1 household credits (medium).** Line 2 is "Form 540, line 48 (without other state tax credit and PTE elective tax credit)" (ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01). Line 48 is line 35 less line 47, and line 47 includes the joint custody HOH, dependent parent and senior HOH credits on lines 43 to 45. `californiaTaxLiability` (schedule-s/returnAmounts.ts:129-150) subtracts every other line-47 credit but not these. A $500 household credit overstates line 2 by $500, so the other state tax credit can be too high. The other state tax credit is Schedule P line 20, after Section B1, so reading `householdCreditsOnReturn` creates no cycle. Fix: subtract `householdCreditsOnReturn(read, info)` and pass on its gap or wait.
3. **Row 41, Form 8615 line 1 leaves out a partner's pay for services (medium).** The rule: "Earned income includes wages, tips, and other payments received for personal services performed" (irs-8615-inst-2025::sec::line-1::b01). `childReturn` (8615/childReturn.ts:83-87) adds only Form 1040 line 1z, Schedule C/F profit and a disability trust distribution. A child partner's K-1 box 4a guaranteed payments for services therefore count as unearned income. That raises line 1 and the tax at the parent's rate. Fix: add the K-1 `guaranteed_payment_services` amounts, as the 3800-ca-F4 fix does for FTB 3800.
4. **Row 50, Form 2210 line 2 on a joint return (medium).** `NOT_DISTRIBUTION_TAX_FIELDS` (5329/taxTotals.ts:174-182) reads only the first Form 5329. A spouse's excess-contribution tax on the second Form 5329 therefore stays in "line 8 (additional tax on distributions only)". That overstates the required annual payment and the penalty. Example: a spouse's $420 Roth excess tax stays on line 2. Fix: sum Parts III to IX across every filer with the existing `partsIIIThroughIXTax` helper (the 8689-F2 fix).
5. **Row 72, FTB 5805 lacks the five FTB 5805F fixes (medium).** Line 1 is "add line 48, line 61, line 62, and any IRC Section 453A interest from line 63" (ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b01). partII.ts:73 leaves out the 453A interest, which understates the penalty. `payments()` (resolveInfo.ts:120) leaves out K-1 estimated tax (Form 540 line 72), which overstates the penalty. The form also has no Schedule X guard, no `prior_year.ca_no_liability_full_year` question, and no wait on a blank waiver explanation. Fix: port 5805f-F1, F2, F4, F5 and F6.
6. **Row 63, FTB 3805Z and FTB 3807 Worksheet II line 1 (medium).** The booklet says: "Be sure to include casualty losses, disaster losses, and any business deductions reported on federal Schedule A as itemized deductions" (ca-3805z-booklet-2025::sec::form-540-and-form-540nr-filers::b01). 3805z/figures.ts:117-121 starts the worksheet from Section B line 14, and 3807/figures.ts:146 does the same. The modified taxable income cap is therefore too high, and the EZ or LAMBRA NOL deduction can be too large. Fix: reuse FTB 3809's `hasWorksheetIIItemizedBusinessOrCasualtyDeduction` guard (3809/figures.ts:164) as a gap.
7. **Row 62, FTB 3805Z pre-2008 NOL (medium).** 3805z/figures.ts:111-121 accepts any positive carryover. FTB 3809 (figures.ts:230) and FTB 3807 (figures.ts:141) gap a pre-2008 loss, because suspension extensions decide whether it reaches 2025 or 2026. Fix: the same `PRE_2008_NOL` gap.
8. **Row 59, FTB 3805Z and FTB 3809 same-year NOL and several businesses (medium).** R&TC 17276.7(d) bars carrying other NOLs from a loss year whose zone NOL is elected. Only FTB 3807 checks it (3807/figures.ts:78), so a 3805Z or 3809 year shared with FTB 3805V can be deducted twice. FTB 3805Z also reads one business fact (resolveInfo.ts:246). Fix: the 3807 same-year gap, and a multiple-business gap.
9. **Row 76, FTB 3461 who-files test (medium).** `columnBAmounts` (3461/mustFile.ts:77-93) adds the Schedule CA column B subtractions from depreciation and credits. It leaves out a K-1's `californiaScheduleEAdjustment` subtraction on line 5. California losses near $313,000/$626,000 can then skip FTB 3461, and Schedule CA line 8p stays blank. Fix: add the negative K-1 California adjustments, read as Schedule CA does (schedule-ca/activities.ts:206).
10. **Row 77, Form 540 lacks three fixes made on 540 2EZ (medium).** 540/lines.ts:139 gives an HOH or single filer the full renter's credit when the spouse claimed the homeowners' exemption, without asking `separateResidencesAllYear` (540-2ez-F31). 540/exemptions.ts:121-124 counts the senior exemption from the birth date alone, so a decedent who died before 65 still gets it (540-2ez-F8). 540/contributions.ts does not cap code 400 (540-2ez-F33). Fix: Form 540 should call the 540-2ez `rentersCredit` and add the same death and cap checks.
11. **Row 13, FTB 3885A research cost match (medium).** `isResearchCost` (3885a/amortization.ts:53-57) matches only "174" and "174A" after normalizing. A cost entered as "174(b)" normalizes to "174B" and gets the federal period instead of the California answer (3885a-F6), so no California difference appears. Fix: use the prefix test of 6765/coordination.ts:32-34.
12. **Row 74, CA forms read one dependent-of-another key (medium, small dollars).** Schedule P's renter's credit test (statedInputs.ts:102-106), Form 540 2EZ (resolveInfo.ts:98) and FTB 3532 (qualifyingPerson.ts:312) read only `ca_return.claimable_as_dependent`. Form 540 and Form 1040 also accept the child unearned income, EIC and other keys. A dependent recorded only on a federal key can get the $60/$120 renter's credit. Fix: use the shared `claimable()` logic.
13. **Row 54, Form 4972 box 7 codes (medium, very rare).** 4972/copies.ts:62-82 rejects IRA, Roth and corrective codes only. A named 1099-R with a code such as 5, 9, L or U is taxed under the 10-year option. Fix: allow only codes 7, A, 4 and G (when not rolled over), and gap the rest.
14. **Row 16 (low).** Form 1116's no-Form-1116 election check calls `form5471Section951aInclusion({ form5471 })` without filing status or SSNs (otherForeignIncome.ts:24). The spouse-in-item-H gap then never fires. Fix: pass the resolver's base info.
15. **Rows 48 and 79 (low).** FTB 7211 (copies.ts:79-101) and FTB 7210 (facility.ts:97-118) match a Form 3468 facility by trimmed, lower-case address and exact coordinates. A double claim with a differently written address is missed. Fix: use `addressWords` and `sameCoordinates` from electricityFacilities.ts.
16. **Row 29 (low).** Forms 8697 and 8866 use April 15 when `filedAndPaidOn` is not a valid date (8697/interest.ts:25-29), which overstates look-back interest. Fix: a missing input or gap when `utcDate` fails.
17. **Row 24 (low).** Form 8867 `STATED_KEYS` (resolveInfo.ts:12) lacks `return_preparer.paid_preparer`. Fix as 3596-F2.
18. **Row 21 (low).** A stated foreign tax whose `datePaid` is outside 2025 counts on a cash-basis 2025 Form 1116 (1116/sources.ts:184-200). Fix: a gap like `contestedRemittanceYearGap`.
19. **Row 20 (low).** Schedule C (Form 1116) Part V prints the stated reference id unchecked (plan.ts:309).

## Could not tell

- Row 22: whether California gives back the Form 8881, 8882 and 8900 reductions. A person must decide California conformity. The 8896 entry's 17024.5(b)(9) reasoning points to an add-back.
- Row 30: the Form 8865 note names no line or case.
