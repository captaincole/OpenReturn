# Law audit: findings

This document indexes where the engine's form rules and the official texts do not agree, across **all 257 audited forms (100% complete — 195 / 195 Federal and 62 / 62 California)**. Full findings and rejected candidates for each audited form live in `docs/law-audit/forms/<form>.md`, linked from the summary table below. The audit itself changed nothing in the engine. The fixes that followed are recorded in [fixes/README.md](fixes/README.md): the state of each class 1 finding (fixed, already fixed, refuted, a named gap, or open), by form. The list of all 257 forms and their audit state is in [tracking.md](tracking.md). The method and its test run are in [pilot.md](pilot.md).

- Audit dates: Chunk 1 (16 forms) on 2026-11-27 (`main` after PR #408); Waves 1–15 (113 forms) on 2026-11-30 to 2026-12-02 (`main` after PR #587); Waves 16–32 (128 forms) on 2026-12-03 to 2026-12-05 (`main` after PR #753).
- Texts: the 2025 form faces, instructions and publications in the corpus, the Internal Revenue Code, 26 CFR Parts 1 and 301, and California's Revenue and Taxation Code in the law library (2,152 unique law sections read across 76,655 verbatim-checked quotes with 0 failures).

## How a finding was made

1. A reader with no access to the code wrote each form's record: every requirement of the form face and the instructions, with what the regulation and the statute say. A script checked each quote word for word against the stored text.
2. A second reader with no access to the texts wrote what the code does, one claim for each decision.
3. A matcher compared the two in both directions: a requirement the code does differently, a requirement with no code and no reported gap, and code with no requirement.
4. The lead checked each candidate. The largest ones were confirmed in the code by hand. A finding with "low" or "medium" confidence rests on reading the code; no engine run confirmed it unless the finding says so.

A gap the engine reports openly (`unsupported`, or a question it asks) is not a finding.

## The four classes

1. The texts agree with each other, and the engine does something else or less, with no reported gap. A stale comment or a stale gap reason is in this class too.
2. Two texts disagree, and the engine follows one. Most are an old regulation against a newer statute.
3. A text is unclear, has an error, or the library does not hold the passage that would settle the point.
4. A possible loophole: a stated answer that nothing checks decides an amount.

## The findings to read first

These change tax for a taxpayer the product is built for, with inputs the engine takes today.

| Finding | Form | What happens | Example |
| --- | --- | --- | --- |
| 6251-F1 | Form 6251 | The form files only for a stock option exercise or one of four credit forms. A taxpayer who owes the minimum tax for another reason gets no form, no tax and no gap. | Tens of thousands of dollars in the example |
| 8960-F1, 8960-F2 | Form 8960 | The form does not file when the only investment income is a rental or a royalty, and its income test leaves out rents. | $1,900 and $1,558 too low |
| 8582-F1 | Form 8582 | A partnership's rental income is never treated as nonpassive (the building rented to the owner's own business). | $9,600 too low |
| 8582-F3 | Form 8582 | A recorded "Form 8582 does not file" decision lets the whole rental loss through with no check of the limits. | $4,800 too low |
| schedule-a-F1 to F3 | Schedule A | The state tax line leaves out state estimated payments, withholding on forms other than Form W-2, and a prior-year balance paid in 2025. | The deduction is too low |
| schedule-a-F7 | Schedule A | Gifts to charity have no limit by percentage of income and no reported gap. | The deduction can be too high |
| 8889-F1, F2, F6 | Form 8889 | One form for both spouses, no last-month rule, and a "no" on line 15 taxes every dollar of the distributions. | $2,150 too low; $4,000 of income too high |
| schedule-se-F2 | Schedule SE | A spouse's business on a joint return: the only answer the open question accepts drops the spouse's tax. | $7,065 too low |
| 4952-F3 | Form 4952 | The limit counts every Schedule D gain, also on property not held for investment. | $6,000 too high |
| 1116-F1, 1116-F6 | Form 1116 | The election to skip the form accepts a foreign bank's own statement, and the interest allocation leaves out rental and business interest. | $134 and $528 too high |
| 8995-F1 | Form 8995 | With two businesses, or a spouse's business, the deduction stays blank with no reason. | Return does not complete |
| schedule-2-F1, F3 | Schedule 2 | Accepted W-2 box 12 codes A/B/M/N/Z/K, 1099-MISC box 15, and 1099-NEC box 3 never trigger Schedule 2; excess HSA/IRA/MSA contributions never trigger Form 5329 or line 8. | $370 to $10,000+ too low |
| schedule-b-F1 to F3 | Schedule B | Line 4 silently turns an `unsupported` line 3 exclusion into $0 into Form 1040 line 2b; 1099-INT boxes 10–12 (market discount & bond premium) are ignored. | $72 to $220+ error |
| 8949-F1 to F6 | Form 8949 | Column (h) and Schedule D substitute $0 for `adjustmentAmount` (dropping wash sales); noncovered trades (including 2025 1099-DA) default to $0 basis; pre-2000/leap-day/inherited dates misclassify as short-term. | Thousands of dollars |
| schedule-e-F5, F6, F7 | Schedule E | `personalUseDays > 0` silently blanks rental income; a home rented <15 days wipes out all other Part I properties; accepted 1099-MISC box 1 rents and box 2 royalties are ignored. | Full rental income dropped |
| 540nr-F2, F5, F13, F51 | Form 540NR | An FTB 3514 gap on line 88 blanks line 92 and wipes out all W-2 withholding & estimated payments; nonresident must-file misses CA state IDs; 10 CA credit forms and nonresident Schedule S OSTC are dropped. | Up to 100% of withholding wiped |
| 4562-F2 to F5, F14, F29 | Form 4562 | Depreciable basis omits modeled Form 8911/3468 credit reductions; bonus depreciation allows disqualified/same-year-disposed property; § 179 omits 39-yr real property and duplicates across activities. | Thousands of dollars |
| 3800-F1, F14, F24 | Form 3800 | Form 8911/8936 passive K-1 credits hardcoded `passive: false` (bypassing 8582-CR); Part II line 7 coerces unsupported Schedule 2 line 1z sub-lines to $0; unsupported Part III net EPE drops to $0 on Schedule 3. | Credits/payments misstated |
| 461-F1 to F4 | Form 461 | Must-file omits Form 4797 ordinary losses, Form 4835 losses, and Schedule E prior-year unallowed losses (skipping Form 461 unguarded); K-1 box 4c guaranteed payments double-counted. | Excess losses flow unguarded |

## What repeats across forms

- **Filing tests are the weak point.** Forms 6251, 8960, 8959, 8889 and FTB 3514 each have a case where the form does not file, so its lines never run and no gap shows. The scenarios do not find these, because a scenario starts from a return that has the form.
- **Stale gap comments and reasons.** A comment says a fact or a form does not exist, and it exists now (Forms 8814, 4797, 8839, 8853 and 2555, Schedule K-1 box 14, royalties, railroad compensation in Form W-2 box 14). More than a dozen findings are of this kind. `grep -rn "no fact" engine/src` finds more candidates at no cost.
- **Railroad compensation.** Form 8959, Schedule SE line 8a and Schedule 8812 line 21 each ignore Form W-2 box 14. Schedule 3 already detects a railroad Form W-2.
- **A January 1 birthday.** FTB 3514, Form 8889, Schedule 8812 and Form 8863 each count it in their own way. Only the Form 1040 instructions state the rule (the age is reached the day before).
- **A stated answer decides the amount.** An explicit "does not file" or "files" decision skips the tests of Forms 8582 and 8995. The grounding review is the only check.
- **Old regulations.** Regulations under sections 25A, 163(d), 408, 408A and 1402 still hold rules that the statute has replaced. The engine follows the statute and the instructions each time.

## Where two instructions disagree

- **The election to claim the foreign tax credit with no Form 1116.** The Form 1040 instructions list five conditions; the Form 1116 instructions list three. The two also name a different tax amount as the cap (Schedule 2 line 1a against line 1z). The engine follows the Form 1116 instructions (1116-F3, 1116-F4).
- **Foreign currency.** The texts in the library say to convert income at the rate when received. The engine converts an amount with no date at the yearly average, under a recorded decision of 2026-11-24 (1116-F9, 1116-F10).
- **Earned income of exactly one-half of support.** The Form 8863 instructions say "less than"; the statute says "does not exceed" (8863-F6).
- **Property taxes against net investment income.** The Form 8960 instructions allow them; the regulation lists income taxes only (8960-F7).
- **The self-employment tax deduction in the rental loss income test.** The Form 8582 instructions and Publication 925 add it back; the statute's list does not have it (8582-F4).
- **California's young child and foster youth credits.** The form reduces the credit by parts of $100; the statute counts each part of $100 as a full $100 (3514-F6).

## Errors found in the official texts

- Section 1401(b)(2)(B) points to section 3121(b)(2) for the wages that reduce the threshold. The regulation reads it as section 3101(b)(2) (8959-F3).
- Form 8960 instructions, line 4a: income "not subject to" self-employment tax goes on line 4b. The statute says the opposite (8960-F12).
- Form 8606 instructions: a wrong year on line 4, and a sentence on the 10% tax that the instructions' own example does not follow (8606-F8, F9, F10).
- Form 8582 instructions: one paragraph names the allowed-loss column as the place to find last year's unallowed loss (8582-F7).
- Form 8863 instructions: two text errors with no dollars (8863-F9).

## Limits of the library

- **Effective dates.** The library holds the statute as it reads today, with amendments that start after 2025, and it does not hold the notes with the effective dates. So the statute often shows a number that the 2025 form does not have (a $7,500 dependent care exclusion against $5,000, a 50% phase-out rate of the minimum tax exemption against 25%, a $400 minimum deduction for business income). Each form reports this once as class 3. A person must read the notes to close these points.
- **Amounts adjusted each year.** The revenue procedures and the Social Security wage base are not held. The engine's amounts match the form faces in every case checked.
- **Regulations not held.** 26 CFR Part 31 (employment taxes), the regulations for health savings accounts, and California's own regulations (title 18).
- **California.** The Budget Act factor for the earned income tax credit is not held.

## Notes for the next chunk

- Cost of this chunk: about 3.7 million Sonnet tokens for the readers and about 3.2 million Fable tokens for the matchers, with at most four agents at one time.
- The readers used "law missing" for passages they did not look for. The matchers read those passages again. The prompt now forbids it.
- The topic labels of the records are not uniform enough to compare two forms by script (many are line numbers). The next chunk needs a fixed list of subjects. The conflicts between two instructions above were found by the matchers, not by a script.
- The records and the working files are in `.scratch/law-audit` of the audit's worktree, which git does not hold.

## Free test cases

The instructions of these forms hold worked examples with their results. The matchers listed them (the last column of the next table). Each one can become an engine test with no answer key from outside.

## Count by form

Each form links to its full findings and rejected candidates under `docs/law-audit/forms/<form>.md`.

| Form | Class 1 | Class 2 | Class 3 | Class 4 | Worked examples in the instructions |
| --- | --- | --- | --- | --- | --- |
| [Form 172](forms/172.md) | 12 | 5 | 4 | 0 | 3 |
| [Form 461](forms/461.md) | 5 | 1 | 2 | 1 | 0 |
| [FTB 540](forms/540.md) | 17 | 6 | 2 | 0 | 4 |
| [FTB 540-2EZ](forms/540-2ez.md) | 17 | 6 | 6 | 0 | 5 |
| [FTB 540NR](forms/540nr.md) | 16 | 3 | 3 | 0 | 1 |
| [Form 926](forms/926.md) | 5 | 8 | 7 | 0 | 0 |
| [Form 965-A](forms/965-a.md) | 6 | 3 | 3 | 0 | 3 |
| [Form 970](forms/970.md) | 2 | 1 | 2 | 0 | 0 |
| [Form 982](forms/982.md) | 2 | 3 | 3 | 0 | 4 |
| [Form 1040](forms/1040.md) | 34 | 11 | 8 | 0 | 9 |
| [Form 1065-SCHEDULE-D](forms/1065-schedule-d.md) | 0 | 6 | 3 | 0 | 7 |
| [Form 1116](forms/1116.md) | 8 | 2 | 4 | 1 | 6 |
| [Form 1116-SCHEDULE-B](forms/1116-schedule-b.md) | 4 | 3 | 0 | 1 | 2 |
| [Form 1116-SCHEDULE-C](forms/1116-schedule-c.md) | 7 | 2 | 1 | 1 | 1 |
| [Form 1118](forms/1118.md) | 10 | 4 | 23 | 0 | 13 |
| [Form 1118-SCHEDULE-I](forms/1118-schedule-i.md) | 0 | 4 | 5 | 0 | 0 |
| [Form 1118-SCHEDULE-J](forms/1118-schedule-j.md) | 2 | 2 | 4 | 0 | 4 |
| [Form 1118-SCHEDULE-K](forms/1118-schedule-k.md) | 0 | 6 | 2 | 0 | 2 |
| [Form 1118-SCHEDULE-L](forms/1118-schedule-l.md) | 5 | 4 | 5 | 1 | 1 |
| [Form 1310](forms/1310.md) | 5 | 1 | 0 | 0 | 2 |
| [Form 2106](forms/2106.md) | 11 | 4 | 6 | 0 | 2 |
| [Form 2120](forms/2120.md) | 4 | 0 | 3 | 1 | 5 |
| [Form 2210](forms/2210.md) | 13 | 4 | 6 | 0 | 8 |
| [Form 2210-F](forms/2210-f.md) | 2 | 2 | 2 | 0 | 0 |
| [Form 2441](forms/2441.md) | 3 | 1 | 1 | 0 | 7 |
| [Form 2555](forms/2555.md) | 11 | 7 | 7 | 1 | 3 |
| [Form 3115](forms/3115.md) | 14 | 3 | 9 | 2 | 8 |
| [FTB 3461](forms/3461.md) | 7 | 0 | 2 | 0 | 0 |
| [Form 3468](forms/3468.md) | 17 | 13 | 24 | 3 | 1 |
| [FTB 3503](forms/3503.md) | 5 | 1 | 1 | 0 | 0 |
| [FTB 3504](forms/3504.md) | 3 | 2 | 2 | 1 | 0 |
| [FTB 3506](forms/3506.md) | 12 | 7 | 4 | 0 | 1 |
| [FTB 3507](forms/3507.md) | 2 | 2 | 1 | 0 | 0 |
| [FTB 3510](forms/3510.md) | 4 | 1 | 5 | 0 | 0 |
| [FTB 3514](forms/3514.md) | 4 | 1 | 3 | 0 | 1 |
| [FTB 3521](forms/3521.md) | 8 | 4 | 3 | 2 | 0 |
| [FTB 3523](forms/3523.md) | 3 | 5 | 5 | 0 | 3 |
| [FTB 3526](forms/3526.md) | 9 | 2 | 4 | 0 | 0 |
| [FTB 3531](forms/3531.md) | 3 | 2 | 4 | 0 | 0 |
| [FTB 3532](forms/3532.md) | 7 | 5 | 8 | 1 | 0 |
| [FTB 3540](forms/3540.md) | 6 | 2 | 2 | 0 | 0 |
| [FTB 3541](forms/3541.md) | 5 | 3 | 4 | 0 | 0 |
| [FTB 3547](forms/3547.md) | 5 | 2 | 4 | 0 | 0 |
| [FTB 3548](forms/3548.md) | 2 | 1 | 4 | 0 | 0 |
| [FTB 3554](forms/3554.md) | 5 | 3 | 2 | 0 | 4 |
| [FTB 3568](forms/3568.md) | 3 | 1 | 2 | 1 | 0 |
| [FTB 3592](forms/3592.md) | 3 | 2 | 1 | 0 | 0 |
| [FTB 3596](forms/3596.md) | 4 | 4 | 1 | 0 | 0 |
| [Form 3800](forms/3800.md) | 9 | 6 | 14 | 0 | 0 |
| [FTB 3800-CA](forms/3800-ca.md) | 5 | 4 | 6 | 0 | 0 |
| [FTB 3801](forms/3801.md) | 5 | 1 | 1 | 0 | 1 |
| [FTB 3801-CR](forms/3801-cr.md) | 4 | 3 | 0 | 1 | 0 |
| [FTB 3803](forms/3803.md) | 5 | 3 | 3 | 0 | 0 |
| [FTB 3804-CR](forms/3804-cr.md) | 2 | 1 | 4 | 0 | 0 |
| [FTB 3805E](forms/3805e.md) | 4 | 1 | 1 | 0 | 0 |
| [FTB 3805P](forms/3805p.md) | 13 | 3 | 6 | 0 | 0 |
| [FTB 3805V](forms/3805v.md) | 9 | 4 | 4 | 0 | 0 |
| [FTB 3805Z](forms/3805z.md) | 5 | 7 | 7 | 2 | 5 |
| [FTB 3807](forms/3807.md) | 6 | 3 | 8 | 0 | 5 |
| [FTB 3808](forms/3808.md) | 5 | 3 | 4 | 0 | 4 |
| [FTB 3809](forms/3809.md) | 7 | 5 | 7 | 0 | 6 |
| [FTB 3814](forms/3814.md) | 5 | 2 | 1 | 2 | 0 |
| [FTB 3820](forms/3820.md) | 8 | 2 | 7 | 0 | 6 |
| [FTB 3821](forms/3821.md) | 3 | 0 | 5 | 0 | 0 |
| [FTB 3831](forms/3831.md) | 7 | 2 | 2 | 0 | 1 |
| [FTB 3835](forms/3835.md) | 4 | 1 | 3 | 0 | 0 |
| [FTB 3840](forms/3840.md) | 3 | 2 | 5 | 0 | 2 |
| [FTB 3853](forms/3853.md) | 6 | 6 | 11 | 0 | 18 |
| [FTB 3870](forms/3870.md) | 3 | 0 | 1 | 1 | 0 |
| [FTB 3872](forms/3872.md) | 2 | 3 | 1 | 0 | 0 |
| [FTB 3885A](forms/3885a.md) | 7 | 0 | 0 | 0 | 0 |
| [Form 3903](forms/3903.md) | 2 | 5 | 3 | 0 | 0 |
| [FTB 3913](forms/3913.md) | 3 | 6 | 3 | 0 | 1 |
| [Form 4136](forms/4136.md) | 0 | 2 | 5 | 0 | 1 |
| [Form 4137](forms/4137.md) | 4 | 0 | 2 | 1 | 2 |
| [FTB 4197](forms/4197.md) | 6 | 1 | 4 | 0 | 1 |
| [Form 4255](forms/4255.md) | 1 | 4 | 8 | 0 | 7 |
| [Form 4547](forms/4547.md) | 5 | 1 | 5 | 1 | 3 |
| [Form 4562](forms/4562.md) | 18 | 8 | 15 | 0 | 2 |
| [Form 4563](forms/4563.md) | 3 | 0 | 0 | 0 | 0 |
| [Form 4684](forms/4684.md) | 3 | 1 | 3 | 1 | 4 |
| [Form 4797](forms/4797.md) | 7 | 1 | 8 | 1 | 2 |
| [Form 4835](forms/4835.md) | 1 | 0 | 3 | 2 | 0 |
| [Form 4952](forms/4952.md) | 5 | 1 | 0 | 0 | 3 |
| [Form 4970](forms/4970.md) | 3 | 8 | 6 | 0 | 0 |
| [Form 4972](forms/4972.md) | 4 | 1 | 5 | 0 | 1 |
| [Form 5074](forms/5074.md) | 5 | 2 | 8 | 0 | 0 |
| [Form 5329](forms/5329.md) | 11 | 1 | 8 | 0 | 2 |
| [Form 5471](forms/5471.md) | 9 | 9 | 22 | 1 | 21 |
| [Form 5471-SCHEDULE-E](forms/5471-schedule-e.md) | 5 | 2 | 11 | 0 | 9 |
| [Form 5471-SCHEDULE-G-1](forms/5471-schedule-g-1.md) | 1 | 1 | 1 | 0 | 3 |
| [Form 5471-SCHEDULE-H](forms/5471-schedule-h.md) | 1 | 2 | 5 | 1 | 6 |
| [Form 5471-SCHEDULE-I-1](forms/5471-schedule-i-1.md) | 3 | 0 | 6 | 1 | 7 |
| [Form 5471-SCHEDULE-J](forms/5471-schedule-j.md) | 3 | 1 | 3 | 4 | 7 |
| [Form 5471-SCHEDULE-M](forms/5471-schedule-m.md) | 2 | 2 | 3 | 1 | 4 |
| [Form 5471-SCHEDULE-O](forms/5471-schedule-o.md) | 2 | 3 | 5 | 0 | 4 |
| [Form 5471-SCHEDULE-P](forms/5471-schedule-p.md) | 2 | 1 | 1 | 1 | 6 |
| [Form 5471-SCHEDULE-Q](forms/5471-schedule-q.md) | 1 | 1 | 4 | 1 | 8 |
| [Form 5471-SCHEDULE-R](forms/5471-schedule-r.md) | 2 | 2 | 1 | 1 | 7 |
| [Form 5695](forms/5695.md) | 8 | 7 | 9 | 0 | 2 |
| [Form 5713](forms/5713.md) | 4 | 3 | 5 | 0 | 1 |
| [Form 5713-SCHEDULE-A](forms/5713-schedule-a.md) | 3 | 1 | 3 | 0 | 1 |
| [Form 5713-SCHEDULE-B](forms/5713-schedule-b.md) | 0 | 1 | 2 | 1 | 1 |
| [Form 5713-SCHEDULE-C](forms/5713-schedule-c.md) | 4 | 2 | 3 | 0 | 0 |
| [FTB 5805](forms/5805.md) | 9 | 1 | 1 | 0 | 1 |
| [FTB 5805F](forms/5805f.md) | 6 | 5 | 3 | 2 | 0 |
| [FTB 5870A](forms/5870a.md) | 4 | 6 | 4 | 1 | 0 |
| [Form 5884](forms/5884.md) | 3 | 2 | 3 | 1 | 0 |
| [Form 6198](forms/6198.md) | 3 | 3 | 9 | 2 | 7 |
| [Form 6251](forms/6251.md) | 4 | 0 | 4 | 0 | 5 |
| [Form 6252](forms/6252.md) | 1 | 6 | 4 | 0 | 0 |
| [Form 6478](forms/6478.md) | 1 | 1 | 1 | 1 | 0 |
| [Form 6765](forms/6765.md) | 3 | 2 | 5 | 1 | 0 |
| [Form 6781](forms/6781.md) | 1 | 0 | 0 | 0 | 0 |
| [Form 7203](forms/7203.md) | 6 | 3 | 6 | 0 | 0 |
| [Form 7204](forms/7204.md) | 3 | 2 | 4 | 0 | 0 |
| [Form 7205](forms/7205.md) | 0 | 5 | 4 | 1 | 0 |
| [Form 7206](forms/7206.md) | 2 | 3 | 5 | 1 | 0 |
| [Form 7207](forms/7207.md) | 5 | 4 | 9 | 0 | 5 |
| [Form 7210](forms/7210.md) | 1 | 0 | 7 | 1 | 0 |
| [Form 7211](forms/7211.md) | 3 | 1 | 8 | 1 | 0 |
| [Form 7213](forms/7213.md) | 2 | 1 | 6 | 1 | 0 |
| [Form 7217](forms/7217.md) | 3 | 2 | 3 | 0 | 2 |
| [Form 7218](forms/7218.md) | 1 | 0 | 4 | 0 | 2 |
| [Form 8082](forms/8082.md) | 6 | 2 | 1 | 0 | 1 |
| [Form 8275](forms/8275.md) | 1 | 1 | 1 | 0 | 1 |
| [Form 8275-R](forms/8275-r.md) | 2 | 1 | 0 | 0 | 0 |
| [Form 8283](forms/8283.md) | 11 | 2 | 1 | 0 | 7 |
| [Form 8332](forms/8332.md) | 5 | 0 | 0 | 0 | 1 |
| [Form 8379](forms/8379.md) | 5 | 2 | 4 | 1 | 0 |
| [Form 8396](forms/8396.md) | 2 | 2 | 4 | 0 | 4 |
| [Form 8582](forms/8582.md) | 4 | 1 | 1 | 1 | 13 |
| [Form 8582-CR](forms/8582-cr.md) | 6 | 6 | 8 | 0 | 2 |
| [Form 8586](forms/8586.md) | 0 | 2 | 0 | 0 | 0 |
| [Form 8594](forms/8594.md) | 3 | 1 | 5 | 0 | 0 |
| [Form 8606](forms/8606.md) | 6 | 2 | 3 | 1 | 6 |
| [Form 8609-A](forms/8609-a.md) | 2 | 5 | 8 | 2 | 10 |
| [Form 8611](forms/8611.md) | 4 | 3 | 6 | 0 | 0 |
| [Form 8615](forms/8615.md) | 8 | 2 | 12 | 1 | 5 |
| [Form 8621](forms/8621.md) | 10 | 5 | 12 | 0 | 0 |
| [Form 8689](forms/8689.md) | 5 | 2 | 6 | 2 | 0 |
| [Form 8697](forms/8697.md) | 2 | 6 | 6 | 0 | 1 |
| [Form 8801](forms/8801.md) | 4 | 2 | 4 | 0 | 1 |
| [Form 8814](forms/8814.md) | 3 | 3 | 2 | 0 | 1 |
| [Form 8815](forms/8815.md) | 8 | 1 | 2 | 3 | 1 |
| [Form 8820](forms/8820.md) | 1 | 4 | 3 | 1 | 0 |
| [Form 8824](forms/8824.md) | 4 | 4 | 6 | 0 | 5 |
| [Form 8825](forms/8825.md) | 1 | 4 | 0 | 1 | 1 |
| [Form 8826](forms/8826.md) | 1 | 1 | 3 | 1 | 0 |
| [Form 8828](forms/8828.md) | 1 | 3 | 4 | 1 | 1 |
| [Form 8829](forms/8829.md) | 2 | 1 | 1 | 0 | 5 |
| [Form 8833](forms/8833.md) | 3 | 1 | 2 | 1 | 0 |
| [Form 8834](forms/8834.md) | 2 | 1 | 2 | 0 | 0 |
| [Form 8835](forms/8835.md) | 7 | 4 | 3 | 1 | 0 |
| [Form 8838](forms/8838.md) | 0 | 1 | 3 | 0 | 0 |
| [Form 8838-P](forms/8838-p.md) | 1 | 1 | 1 | 0 | 0 |
| [Form 8839](forms/8839.md) | 5 | 2 | 5 | 0 | 6 |
| [Form 8840](forms/8840.md) | 2 | 1 | 2 | 0 | 3 |
| [Form 8843](forms/8843.md) | 3 | 2 | 9 | 2 | 0 |
| [Form 8844](forms/8844.md) | 7 | 2 | 3 | 0 | 0 |
| [Form 8846](forms/8846.md) | 3 | 0 | 2 | 0 | 1 |
| [Form 8853](forms/8853.md) | 10 | 5 | 12 | 0 | 8 |
| [Form 8854](forms/8854.md) | 5 | 5 | 6 | 3 | 2 |
| [Form 8858](forms/8858.md) | 5 | 2 | 7 | 1 | 5 |
| [Form 8858-SCHEDULE-M](forms/8858-schedule-m.md) | 1 | 0 | 6 | 0 | 2 |
| [Form 8859](forms/8859.md) | 1 | 0 | 1 | 1 | 0 |
| [Form 8862](forms/8862.md) | 4 | 2 | 5 | 0 | 3 |
| [Form 8863](forms/8863.md) | 3 | 3 | 2 | 1 | 3 |
| [Form 8864](forms/8864.md) | 4 | 2 | 5 | 0 | 0 |
| [Form 8865](forms/8865.md) | 18 | 2 | 12 | 0 | 4 |
| [Form 8865-SCHEDULE-G](forms/8865-schedule-g.md) | 4 | 3 | 7 | 0 | 1 |
| [Form 8865-SCHEDULE-H](forms/8865-schedule-h.md) | 2 | 1 | 7 | 0 | 0 |
| [Form 8865-SCHEDULE-O](forms/8865-schedule-o.md) | 7 | 1 | 4 | 1 | 2 |
| [Form 8865-SCHEDULE-P](forms/8865-schedule-p.md) | 2 | 0 | 4 | 1 | 1 |
| [Form 8866](forms/8866.md) | 3 | 3 | 1 | 0 | 0 |
| [Form 8867](forms/8867.md) | 5 | 0 | 4 | 0 | 4 |
| [Form 8873](forms/8873.md) | 2 | 0 | 3 | 1 | 1 |
| [Form 8874](forms/8874.md) | 4 | 0 | 3 | 0 | 0 |
| [Form 8880](forms/8880.md) | 5 | 1 | 3 | 0 | 1 |
| [Form 8881](forms/8881.md) | 1 | 8 | 3 | 1 | 0 |
| [Form 8882](forms/8882.md) | 3 | 1 | 3 | 1 | 0 |
| [Form 8883](forms/8883.md) | 1 | 4 | 5 | 0 | 0 |
| [Form 8886](forms/8886.md) | 3 | 2 | 0 | 0 | 0 |
| [Form 8888](forms/8888.md) | 1 | 0 | 1 | 0 | 6 |
| [Form 8889](forms/8889.md) | 12 | 0 | 3 | 1 | 0 |
| [Form 8896](forms/8896.md) | 4 | 2 | 1 | 0 | 1 |
| [Form 8900](forms/8900.md) | 0 | 7 | 3 | 1 | 0 |
| [Form 8906](forms/8906.md) | 1 | 1 | 1 | 0 | 1 |
| [Form 8908](forms/8908.md) | 4 | 2 | 1 | 1 | 0 |
| [Form 8911](forms/8911.md) | 6 | 1 | 4 | 0 | 0 |
| [Form 8911-SCHEDULE-A](forms/8911-schedule-a.md) | 5 | 1 | 3 | 0 | 0 |
| [Form 8912](forms/8912.md) | 8 | 2 | 6 | 0 | 2 |
| [Form 8915-F](forms/8915-f.md) | 9 | 4 | 12 | 1 | 21 |
| [Form 8919](forms/8919.md) | 1 | 0 | 2 | 1 | 0 |
| [Form 8925](forms/8925.md) | 0 | 1 | 4 | 1 | 0 |
| [Form 8932](forms/8932.md) | 4 | 2 | 2 | 0 | 0 |
| [Form 8933](forms/8933.md) | 9 | 10 | 8 | 2 | 0 |
| [Form 8933-SCHEDULE-A](forms/8933-schedule-a.md) | 7 | 0 | 6 | 0 | 0 |
| [Form 8933-SCHEDULE-B](forms/8933-schedule-b.md) | 3 | 1 | 4 | 0 | 0 |
| [Form 8933-SCHEDULE-C](forms/8933-schedule-c.md) | 3 | 3 | 2 | 0 | 0 |
| [Form 8933-SCHEDULE-D](forms/8933-schedule-d.md) | 3 | 2 | 3 | 0 | 0 |
| [Form 8933-SCHEDULE-E](forms/8933-schedule-e.md) | 6 | 6 | 5 | 0 | 0 |
| [Form 8933-SCHEDULE-F](forms/8933-schedule-f.md) | 8 | 1 | 7 | 1 | 0 |
| [Form 8936](forms/8936.md) | 7 | 3 | 11 | 2 | 2 |
| [Form 8936-SCHEDULE-A](forms/8936-schedule-a.md) | 6 | 6 | 14 | 1 | 2 |
| [Form 8938](forms/8938.md) | 8 | 0 | 9 | 2 | 11 |
| [Form 8941](forms/8941.md) | 7 | 5 | 9 | 1 | 5 |
| [Form 8949](forms/8949.md) | 13 | 1 | 5 | 3 | 9 |
| [Form 8958](forms/8958.md) | 8 | 3 | 3 | 2 | 1 |
| [Form 8959](forms/8959.md) | 2 | 0 | 2 | 0 | 0 |
| [Form 8960](forms/8960.md) | 10 | 1 | 1 | 1 | 8 |
| [Form 8962](forms/8962.md) | 9 | 5 | 12 | 0 | 22 |
| [Form 8978](forms/8978.md) | 6 | 1 | 9 | 0 | 9 |
| [Form 8978-SCHEDULE-A](forms/8978-schedule-a.md) | 4 | 0 | 3 | 0 | 7 |
| [Form 8990](forms/8990.md) | 17 | 2 | 9 | 0 | 0 |
| [Form 8992](forms/8992.md) | 2 | 1 | 1 | 1 | 0 |
| [Form 8992-SCHEDULE-A](forms/8992-schedule-a.md) | 2 | 1 | 1 | 1 | 0 |
| [Form 8993](forms/8993.md) | 2 | 1 | 5 | 1 | 0 |
| [Form 8994](forms/8994.md) | 5 | 2 | 13 | 0 | 19 |
| [Form 8995](forms/8995.md) | 3 | 0 | 2 | 2 | 0 |
| [Form 8995-A](forms/8995-a.md) | 11 | 4 | 7 | 0 | 0 |
| [Form 8995-A-SCHEDULE-A](forms/8995-a-schedule-a.md) | 1 | 2 | 2 | 1 | 0 |
| [Form 8995-A-SCHEDULE-B](forms/8995-a-schedule-b.md) | 5 | 2 | 1 | 0 | 0 |
| [Form 8995-A-SCHEDULE-C](forms/8995-a-schedule-c.md) | 5 | 0 | 1 | 0 | 0 |
| [Form 8995-A-SCHEDULE-D](forms/8995-a-schedule-d.md) | 2 | 0 | 4 | 1 | 0 |
| [Form 8997](forms/8997.md) | 3 | 4 | 2 | 0 | 0 |
| [Form 9000](forms/9000.md) | 0 | 0 | 1 | 0 | 0 |
| [Schedule 1](forms/schedule-1.md) | 5 | 4 | 3 | 1 | 4 |
| [Schedule 1-A](forms/schedule-1-a.md) | 3 | 1 | 0 | 0 | 18 |
| [Schedule 2](forms/schedule-2.md) | 5 | 5 | 2 | 0 | 0 |
| [Schedule 3](forms/schedule-3.md) | 7 | 2 | 2 | 0 | 0 |
| [Schedule 8812](forms/schedule-8812.md) | 5 | 0 | 4 | 0 | 3 |
| [Schedule A](forms/schedule-a.md) | 7 | 0 | 1 | 1 | 2 |
| [Schedule B](forms/schedule-b.md) | 3 | 0 | 2 | 0 | 0 |
| [Schedule C](forms/schedule-c.md) | 14 | 4 | 5 | 0 | 6 |
| [Schedule CA (California)](forms/schedule-ca.md) | 28 | 8 | 14 | 0 | 0 |
| [Schedule CA-540NR (California)](forms/schedule-ca-540nr.md) | 17 | 3 | 5 | 1 | 1 |
| [Schedule D](forms/schedule-d.md) | 9 | 10 | 5 | 0 | 11 |
| [Schedule D-1 (California)](forms/schedule-d-1.md) | 4 | 5 | 4 | 0 | 0 |
| [Schedule D-540NR (California)](forms/schedule-d-540nr.md) | 3 | 0 | 2 | 0 | 4 |
| [Schedule D-CA (California)](forms/schedule-d-ca.md) | 6 | 0 | 1 | 0 | 4 |
| [Schedule E](forms/schedule-e.md) | 11 | 1 | 4 | 0 | 1 |
| [Schedule EIC](forms/schedule-eic.md) | 10 | 5 | 2 | 0 | 1 |
| [Schedule F](forms/schedule-f.md) | 8 | 2 | 5 | 0 | 0 |
| [Schedule G-1 (California)](forms/schedule-g-1.md) | 5 | 2 | 4 | 2 | 2 |
| [Schedule H](forms/schedule-h.md) | 3 | 0 | 1 | 0 | 2 |
| [Schedule J](forms/schedule-j.md) | 1 | 1 | 7 | 1 | 3 |
| [Schedule LEP](forms/schedule-lep.md) | 0 | 0 | 1 | 0 | 0 |
| [Schedule P (California)](forms/schedule-p.md) | 8 | 5 | 3 | 0 | 1 |
| [Schedule P-540NR (California)](forms/schedule-p-540nr.md) | 7 | 0 | 8 | 0 | 1 |
| [Schedule R](forms/schedule-r.md) | 6 | 1 | 4 | 0 | 6 |
| [Schedule R-CA (California)](forms/schedule-r-ca.md) | 6 | 3 | 1 | 0 | 4 |
| [Schedule RDP (California)](forms/schedule-rdp.md) | 11 | 3 | 5 | 0 | 4 |
| [Schedule S (California)](forms/schedule-s.md) | 3 | 0 | 4 | 2 | 0 |
| [Schedule SE](forms/schedule-se.md) | 3 | 2 | 1 | 1 | 0 |
| [Schedule X (California)](forms/schedule-x.md) | 2 | 1 | 3 | 0 | 0 |
| [Form T-TIMBER](forms/t-timber.md) | 5 | 7 | 6 | 2 | 2 |
| **All** | **1321** | **647** | **1120** | **123** | **615** |
