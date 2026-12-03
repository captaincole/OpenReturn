# Schedule H — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-h`
- **Audit date:** 2026-11-30
- **Kept findings:** 3 Class 1 / 0 Class 2 / 1 Class 3 / 0 Class 4 (4 total)
- **Worked examples in the instructions:** 2

## Class 1: the texts agree and the engine does something else or less

**schedule-h-F2** (high confidence). Lines A, B, and C are left blank when line C triggers Schedule H without household W-2 records.

- Text, `irs-1040sh-face-2025::sec::face-header::b01`: "C Did you pay total cash wages of $1,000 or more in any calendar quarter of 2024 or 2025 to all household employees?"
- Text, `irs-1040sh-face-2025::sec::face-header::b02`: "No. Stop. Don't file this schedule. Yes. Skip lines 1–9 and go to line 10."
- Text, `irs-1040sh-inst-2025::sec::who-needs-to-file-form-w-2-and::b01`: "You must file Form W-2 for each household employee to whom you paid $2,800 or more of cash wages in 2025 that are subject to social security and Medicare taxes."
- Engine: When household_employment.paid_1000_in_a_quarter is true and no employee.*.household_w2 facts exist (the standard case when all household employees were paid under $2,800 with no federal income tax withheld), resolveInfo.ts:34-37 triggers mustFile['schedule-h'] = true via the line C fallback, but resolveInfo.ts:45 sets householdEmployees to undefined. Because lines.ts:18-19 returns undefined for lineA when householdEmployees is undefined, lines.ts:21-27 also returns undefined for lineB and lineC, leaving lines A, B, and C completely blank on the filed Schedule H.
- Effect: No direct dollar change on lines A–C themselves (Part II FUTA is unsupported), but the filed Schedule H leaves lines A, B, and C all blank instead of A=No, B=No, C=Yes, and any downstream check on schedule-h.0.line.C_yes would miss this taxpayer (compounding schedule-h-S1F1).
- Who meets this: common
- Code: `engine/src/federal/schedule-h/lines.ts:18`
- Note from the check: Verified at resolveInfo.ts:34-37,45 and lines.ts:18-27: when household_employment.paid_1000_in_a_quarter is true with no household W-2 records, Schedule H files via the line C fallback but sets householdEmployees = undefined, leaving lines A, B, and C all blank instead of A=No, B=No, C=Yes (so even checking schedule-h.0.line.C_yes downstream would miss this filer).

**schedule-h-F3** (medium confidence). Line 1 applies no $176,100 per-employee social security wage base limit.

- Text, `irs-1040sh-inst-2025::sec::what-s-new::b01`: "The social security wage base limit is $176,100."
- Text, `irs-1040sh-inst-2025::sec::line-1::b01`: "If you paid any household employee cash wages of more than $176,100 in 2025, include on line 1 only the first $176,100 of that employee's cash wages."
- Text, `usc-26-2025::sec::s3121::a-1`: "in the case of the taxes imposed by sections 3101(a) and 3111(a) that part of the remuneration which, after remuneration (other than remuneration referred to in the succeeding paragraphs of this subsection) equal to the contribution and benefit base (as determined under section 230"
- Engine: bindings.ts:36-41 sums employee.socialSecurityWages (W-2 box 3) directly across qualifying line A employees without applying a $176,100 per-employee cap in code, relying solely on the input W-2 box 3 already being capped.
- Effect: If a household employee was paid $200,000 in 2025 and uncapped wages are recorded in box3, line 1 is $200,000 instead of $176,100 ($23,900 too high), so line 2 social security tax is $24,800 instead of $21,836 ($2,964 too high). No dollar error occurs if the input W-2 box 3 is already capped at $176,100.
- Who meets this: rare
- Code: `engine/src/federal/schedule-h/bindings.ts:39`
- Note from the check: Verified at schedule-h/bindings.ts:36-41 and ingestHouseholdW2.ts:24: box3 is summed directly with no $176,100 per-employee cap in code. Overstates line 1 and line 2 tax only when uncapped wages above $176,100 are passed in box3 (no dollar error if input W-2 box 3 is already capped).

**schedule-h-F4** (high confidence). Schedule 2 line 21, Form 1040 line 24, and Form 2210 silently omit FUTA tax when Part II is triggered via line C instead of line 9.

- Text, `irs-1040sh-inst-2025::sec::line-27::b01`: "1040 or 1040-SR Schedule 2 (Form 1040), line 9. 1040-NR Schedule 2 (Form 1040), line 9. 1040-SS Form 1040-SS, Part I, line 4. 1041 Form 1041, Schedule G, Part I, line 7."
- Text, `irs-1040sh-inst-2025::sec::line-26::b01`: "Add line 16 (or line 24) and line 25. Add the amounts on lines 16 and 25. If you were required to complete Section B of Part II, add the amounts on lines 24 and 25 and enter the total on line 26."
- Text, `irs-1040sh-inst-2025::sec::line-25::b01`: "Enter the amount from line 8. Enter the amount from line 8. If there is no entry on line 8, enter -0-."
- Engine: resolveScheduleHInfo files Schedule H when household_employment.paid_1000_in_a_quarter is true (line C fallback), and Schedule H marks Part II/III fields (lines 10–27) unsupported. However, when Part I is skipped (line A is No and line B is No, or no household W-2 records exist), lines7to9(info) is false (schedule-h/lines.ts:30), so line9(info) returns undefined and schedule-h.0.line.9_yes is undefined rather than true. Schedule 2 line 9 (schedule-2/bindings.ts:230) returns undefined without returning unsupported, and the downstream guards on Schedule 2 line 21 (schedule-2/bindings.ts:348), Form 1040 line 24 (1040/taxAndCredits.ts:183), and Form 2210 (2210/returnAmounts.ts:124) check only form['schedule-h.0.line.9_yes'] === true. Because that check is false when FUTA applies via line C = Yes (or paid_1000_in_a_quarter = true with no W-2s), Schedule 2 line 21, Form 1040 line 24, and Form 2210 compute numeric totals treating FUTA tax as $0 instead of blocking or reporting unsupported.
- Effect: A Form 1040 household employer who paid two employees $1,500 each in Q1 2025 ($3,000 cash wages, neither >= $2,800, $0 federal income tax withheld, paid_1000_in_a_quarter = true) owes $18 FUTA tax at 0.6% (or up to $180 at 6.0% without state credit) on Schedule H line 26 and Schedule 2 line 9; the engine computes Form 1040 line 24 (total tax) $18 too low (up to $180 too low) without blocking on Schedule 2 or Form 1040, and omits $18 from Form 2210 line 2.
- Who meets this: rare
- Code: `engine/src/federal/schedule-2/bindings.ts:348`
- Note from the check: Cross-reference schedule-2-F4: overlaps schedule-2-F4 on Schedule 2 line 21 (schedule-2/bindings.ts:348) and Form 1040 line 24 (1040/taxAndCredits.ts:183), but kept because it adds the unguarded Form 2210 and Form 2210-F omission at engine/src/federal/2210/returnAmounts.ts:124 (called by 2210/outcome.ts:168 and 2210-f/outcome.ts:63) and the no-W-2 paid_1000_in_a_quarter path.

## Class 3: a text is unclear, in error, or not in the library

**schedule-h-F5** (high confidence). Schedule H instructions cite only line 26 for estimated tax penalty, omitting line 8.

- Text, `irs-1040sh-inst-2025::sec::completing-form-w-2-and-form-w-3::b03`: "You may need to increase the federal income tax withheld from your pay, pension, annuity, etc., or make estimated tax payments to avoid an estimated tax penalty based on your household employment taxes shown on Schedule H, line 26."
- Text, `usc-26-2025::sec::s3510::b`: "(1) In general.—Solely for purposes of section 6654, domestic service employment taxes imposed with respect to any calendar year shall be treated as a tax imposed by chapter 2 for the taxable year of the employer which begins in such calendar year."
- Engine: Form 2210 (engine/src/federal/2210/returnAmounts.ts:39,99 and engine/src/federal/2210/outcome.ts:43-58) reads household employment taxes from schedule-2.0.line.9_household_employment_taxes, which receives Schedule H line 8 when line 9 is No (engine/src/federal/schedule-2/bindings.ts:230). The engine therefore follows IRC § 3510(b)(1) (and Form 2210 instructions) by including Schedule H line 8 taxes in Form 2210 line 2, rather than the Schedule H instruction's incomplete cross-reference to line 26 only.
- Effect: For a household employer with $1,530 on Schedule H line 8 (line 9 = No, so line 26 is blank) who has federal wage withholding and underpays estimated tax, reading Schedule H's instruction literally ('line 26' only) would exclude $1,530 from Form 2210 line 2 (lowering required annual payment by up to $1,377 and the penalty by roughly $96 at 7%); the engine includes all $1,530 per IRC § 3510(b)(1).
- Who meets this: common
- Code: `engine/src/federal/2210/returnAmounts.ts:39`
- Note from the check: Verified: 2025 Schedule H instructions (completing-form-w-2-and-form-w-3::b03) cite only Schedule H line 26 for the estimated tax penalty, omitting line 8 (used when line 9 is No and line 26 is blank). Engine follows IRC § 3510(b)(1) via schedule-2/bindings.ts:230 and 2210/returnAmounts.ts:39,99.

## Candidates the check rejected

- **schedule-h-F1**: Line C Yes FUTA-only path leaves Schedule 2 line 21 and Form 1040 line 24 unguarded, silently omitting FUTA tax. Rejected: Exact duplicate of already-kept schedule-2-F4 (same Schedule 2 line 21 at schedule-2/bindings.ts:348 and Form 1040 line 24 at 1040/taxAndCredits.ts:183 FUTA guard checking only line 9 Yes and missing line C Yes), and superseded within schedule-h by schedule-h-F4 (which adds Form 2210/2210-F). The no-W-2 blank lines A–C bug on Schedule H itself is tracked separately in schedule-h-F2.
