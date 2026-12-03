# Schedule CA (540NR) — law audit fixes

One lane: the 17 class 1 findings, and the notes other fixes left for this schedule. Tests are under `engine/tests/unit/state/ca/schedule-ca-540nr/` unless the row names another folder.

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-ca-540nr-F1 | fixed | Column A of lines 1e and 1h already copies Form 1040 (the resident fix), so lines 1z, 10 and 27 add them. Column E of line 1e (W-2 box 10) and line 1h (disability pay, corrective distributions, excess deferrals, Form 3903's excess, the employer HSA contribution, a stated column C) is now asked instead of a gap. | lawAudit.test.ts |
| schedule-ca-540nr-F2 | fixed | Column A of line 8g already copies Schedule 1. Column E of lines 8g to 8v with a stated Schedule 1 amount is now asked instead of a gap. | lawAudit.test.ts |
| schedule-ca-540nr-F3 | fixed | A Schedule 1 or Form 1040 gap already leaves lines 26, 27 and Part IV blank behind it (gap-on-read). Line 26 column A no longer gives its own wrong reason when Schedule 1 line 26 is blank behind a gap: it is blank behind it. | lawAuditGaps.test.ts |
| schedule-ca-540nr-F5 | fixed | The gap reasons of line 14 and line 26 column C and the line 26 comment name what is true now; the line 26 column A and line 8z texts were already corrected. | none (text) |
| schedule-ca-540nr-F8 | already fixed | A column B gap (FTB 3805V's NOL) leaves column D, line 27 and Part IV blank behind it (gap-on-read). | lawAuditGaps.test.ts |
| schedule-ca-540nr-F11 | already fixed | FTB 3526's gap on line 9 leaves lines 18, 30, Part IV line 2 and Form 540NR line 18 blank behind it. | lawAuditGaps.test.ts |
| schedule-ca-540nr-F12 | already fixed | Line 25 is blank behind line 24's military pay gap. | lawAuditGaps.test.ts |
| schedule-ca-540nr-F14 | fixed | The gap part was already fixed (line 30 blank behind line 24 or 29). Line 30 already applied the spouse-itemizes and dependent rules; a separate Form 540NR return now asks `ca_return.spouse_itemizes`. | lawAudit.test.ts, lawAuditGaps.test.ts |
| schedule-ca-540nr-F15 | fixed | A $0 column counts as an entry in column D, so line 27 at $0 gives Part IV line 3 of 1.0000 with California AGI above 0. | lawAudit.test.ts |
| schedule-ca-540nr-F18 | fixed | The FTB 3523 credit reduces line 3's research expenses on Form 540NR too (it was figured only with Form 540). | lawAudit.test.ts |
| schedule-ca-540nr-F21 | already fixed | FTB 3801 files with Form 540NR, so the resident rule (line 3 a gap with FTB 3801 and a passive business) applies. | lawAudit.test.ts |
| schedule-ca-540nr-F24 | already fixed | Schedule 1 line 6's passive farm gap leaves lines 6, 10 and 27 blank behind it. | lawAuditGaps.test.ts |
| schedule-ca-540nr-F28 | fixed | FTB 3803's election waits on Form 540NR as on Form 540, so line 8z no longer subtracts Form 8814 line 6 before the parents choose. | childIncome.test.ts |
| schedule-ca-540nr-F29 | fixed | Line 8z is the child capital gain gap when Schedule D (540NR) files, as with Schedule D (540). | childIncome.test.ts |
| schedule-ca-540nr-F31 | already fixed | Columns D and E of lines 9b1 to 9b3 are blank behind their column B gap. | lawAuditGaps.test.ts |
| schedule-ca-540nr-F32 | fixed | Line 21 column C is the military taxpayer's Student Loan Interest Deduction Worksheet (federal AGI plus line 21, less the military pay). | militaryPay.test.ts |
| schedule-ca-540nr-F42 | fixed | Part III lines 11, 12 (column B gift limits), 23 and 29 read federal AGI less the military pay, and line 4 column C takes the medical floor of it; decision schedule-ca-540nr-2 for line 23. | militaryPay.test.ts |

Notes from other fixes:

| Note | Outcome | What changed | Test |
| --- | --- | --- | --- |
| Spouse itemizes on Form 540NR | fixed | See F14. | lawAudit.test.ts |
| Military pay on line 1a column B | fixed | Line 1a column B takes the stated `ca_540nr.military_pay` of a servicemember domiciled outside California (asked by this schedule too); the totals wait while it is not stated. Schedule P (540NR) line 15 then computes. | militaryPay.test.ts, schedule-p-540nr/lawAudit.test.ts |
| HSA amounts | refuted | The schedule runs the resident rules: line 13 column B and line 1h column C already hold the HSA amounts. Only column E of line 1h was a gap; it is asked now (F1). | lawAudit.test.ts |
| Statutory employee's W-2 | fixed | Column E of line 1a is asked only for W-2s that are not a statutory employee's. | lawAudit.test.ts |
| Schedule D (540NR) line 2 | fixed | Line 2 takes each K-1 holding's `californiaCapitalGain`, asked when Schedule D (540NR) files, as Schedule D (540) does. | schedule-d-540nr/form.test.ts |
