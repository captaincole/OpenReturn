# Verify: Schedule CA (540) and Form 540 law-audit fixes

Checked on `main` at cd5ebf81f. Read-only. The 28 named unit test files pass (328 tests). Two probes ran with the session's tsx on the juilin scenario, moved to California. They ran outside the repository and changed no file.

## Verdicts

| Finding | Outcome in the record | Your verdict | One-line reason | Evidence (file:line, block id) |
| --- | --- | --- | --- | --- |
| 540-F1 | fixed | holds | The spouse's date of birth prints on joint and separate returns. It is asked on a separate return. | 540/header.ts:61; ca-540-inst-2025::sec::date-of-birth-dob::b01 |
| 540-F2 | fixed | holds | The county and residence block are blank under 18, with no 2024 resident return, and for the county abroad. No dollars. | 540/principalResidence.ts:31-50; ::principal-residence::b01 |
| 540-F3 | already fixed | holds | Lines 7 to 9 read line 6 for each person. The answer is never asked (Problem 2). | 540/exemptions.ts:46-126; ::line-8-blind-exemptions::b01 |
| 540-F4 | fixed | holds | A blind spouse on a separate return counts only with no gross income and no one to claim the spouse. | 540/exemptions.ts:79-99; ca-rtc-2025::sec::s17054::f |
| 540-F6 | fixed | holds | A separate return whose spouse itemizes takes line 29, or 0 with none. Line 18 and Schedule CA line 30 share one rule. | schedule-ca/standardDeduction.ts:78-87; 540/taxableIncome.ts:169-176; s17073.5::c |
| 540-F7 | already fixed | holds | The worksheet is right: federal line 2 is earned income plus $450, or $1,350, capped at $5,706 or $11,412. The answer is not asked (Problem 2). | 540/lines.ts:66-77; irs-1040-inst-2025::sec::line-16::b03; ::california-standard-deduction-worksheet-for-dependents::b01 |
| 540-F11 | fixed | holds | A sale dated 1986-08-17 to 1989 or 2008 to 2012 with a payment this year asks for line 13c. Lines 61 and 64 wait for it. | schedule-p/installmentSales.ts:25-49; ca-540-sched-p-inst-2025::sec::line-13c-installment-sales::b01 |
| 540-F12 | already fixed | test is weak | No dollars. The comment is corrected, and Schedule P files by its own lines. The record names no test. | schedule-p/whoFilesByLines.ts:1-22 |
| 540-F13 | already fixed | holds | Schedule P files by its lines on every return. The investment-fee case and the NOL case are tested. | schedule-p/whoFilesByLines.ts; tests whoFilesByLines.test.ts:120 |
| 540-F14 | already fixed | holds | The child's exemption is the smaller of line 6 and earned income plus $9,750. | schedule-p/lines.ts:85-87 |
| 540-F15 | fixed | holds | 5% of W-2 code Z and 1099-MISC box 15, plus the stated interest. Lines 63 and 64 wait for the interest. | 540/otherTaxAnswers.ts:83-89; s17508.2::a |
| 540-F16 | fixed | holds | Uses the federal section 453A list at 12.3%. Minor: it uses the federal unrecognized gain even when FTB 3805E holds a different California basis. | 540/otherTaxAnswers.ts:100-113; s17560::e |
| 540-F17 | fixed | holds | Line 71 reads 1099-G box 11 and 1099-DIV box 16 from the shared withholding list. | 540/withholding.ts:27-40; ::line-71-california-income-tax-withheld::b01 |
| 540-F18 | fixed | holds | W-2 box 17 counts only when box 15 is CA or blank. | 540/withholding.ts:21-36; californiaFilingInfoResolvers.ts:94 |
| 540-F19 | fixed | holds | The K-1 (541) or (100S) estimated tax is asked of a filer with a 1041 or 1120-S K-1. Line 72 adds it. | californiaFilingInfoResolvers.ts:116-122; 540/answers.ts:201-209 |
| 540-F20 | already fixed | holds | Line 94 is line 91 less line 78. Lines 111 and 114 add it. | 540/refundOrAmountDue.ts:32-37, 144-151, 234-246 |
| 540-F21 | already fixed | holds | The FTB 5805 box is bound. No dollars. | 540/refundOrAmountDue.ts:207-214 |
| schedule-ca-F1 | fixed | holds | Modified AGI is line 11b plus Schedule 1 line 8a, which the engine stores as a positive amount. | 3805v/figures.ts:209-213; s17276.24::d |
| schedule-ca-F2 | fixed | holds | Column B takes back the 280E expenses of a licensed business, with a gap for a California loss that the loss limits would touch. | schedule-ca/section280E.ts:58-84, 102-110; s17209::a |
| schedule-ca-F3 | fixed | partly | The FTB 3461 bound misses two column B amounts that later fixes added: a K-1's negative California adjustment (F22) and the 280E add-back (F2). | 3461/mustFile.ts:77-93 |
| schedule-ca-F4 | already fixed | holds | Lines 1e, 1h and 2a column A copy Form 1040. The unsupported list is empty. | schedule-ca/partIStated.ts:162-167; bindings.ts:541 |
| schedule-ca-F5 | already fixed | holds | Line 8g column A copies Schedule 1 line 8g. | schedule-ca/partIStated.ts:92-100 |
| schedule-ca-F6 | fixed | partly | The gaps hold. The waits work only for a fixed list. Form 540 line 19 still reads a waiting line 17 as 0 (new, Problem 1). | 540/taxableIncome.ts:179-183; schedule-ca/partIWaits.ts:16-67 |
| schedule-ca-F7 | fixed | holds | The reason names lines 11 through 21, 23 and 25. | schedule-ca/bindings.ts:131-145 |
| schedule-ca-F8 | fixed | holds | With exempt military pay, lines 11 and 12 column B are gaps above 30% of the refigured AGI. | schedule-ca/tribalExemption.ts:258; ftb-pub-1001-2025::sec::item-differences-between-federal::b02 |
| schedule-ca-F13 | fixed | holds | The employer HSA amount moves to line 1h column C with its type. | schedule-ca/movingExpenses.ts:40-45, 91-98; ::h-other-earned-income::b02 |
| schedule-ca-F16 | fixed | holds | Schedule D (540) line 2 takes each K-1's California gain. Line 7a is a named gap when a child's capital gain distributions are present. | schedule-d-ca/resolveInfo.ts:107-108, 155-160; schedule-ca/capitalGain.ts:39-42 |
| schedule-ca-F17 | fixed | partly | When FTB 3801 files, a passive rental's stated California depreciation is asked but never used. Line 5 drops the difference (Problem 3). | 3801/californiaRentals.ts:137; schedule-ca/answerLines.ts:132-144 |
| schedule-ca-F18 | fixed | holds | Line 3 is a gap when FTB 3801 files and a Schedule C business is passive. | schedule-ca/answerLines.ts:281-283; ::line-3-business-income-or-loss::b02 |
| schedule-ca-F19 | fixed | holds | With one business, the reclassified business adds no FTB 3885A difference. With two or more, a difference is a gap. | schedule-ca/activities.ts:180-194, 242-244; ::line-3-…::b04 |
| schedule-ca-F21 | fixed | holds | If FTB 3523 is decided not to file, the California credit is 0. The gap names the missing answer. | schedule-ca/activities.ts:257-261; answerLines.ts:231-232 |
| schedule-ca-F22 | fixed | holds | With no FTB 3801, line 5 adds each K-1's column (c), and the answer is asked. Side effect in Problem 5. | schedule-ca/activities.ts:202-211; answerLines.ts:132-139 |
| schedule-ca-F23 | fixed | gap, as recorded | FTB 3801 now files for a real estate professional's Form 4835 loss. Line 5 then carries FTB 3801's named farm gap, not $20,000. | 3801/formScope.ts:114-144; s17561::a |
| schedule-ca-F24 | fixed | holds | Line 8z keeps the FTB 3461 carryover and the FTB 5870A amount next to the per capita income. | schedule-ca/excessBusinessLoss.ts:89-99; tribalExemption.test.ts:39-66 |
| schedule-ca-F25 | fixed | holds | Line 8p column B is blank while FTB 3461 waits. The totals wait with it. | schedule-ca/excessBusinessLoss.ts:66-74; partIWaits.ts:52-64 |
| schedule-ca-F27 | fixed | holds | The MTI is line 17 less line 18, plus lines 9b1 and 9b2 only, so line 9b3 stays out. | 3805v/figures.ts:103-120; ca-3805v-inst-2025::sec::part-ii-modified-taxable-income-mti::b01, ::b02 |
| schedule-ca-F28 | fixed | partly | Right for a farm. The same rule (17024.5(b)(9), "special credits") gives nothing back for a Schedule C business, whose Form 8881 entry still says `californiaAddsBack: false`. | schedule-ca/farmPlanCredit.ts; facts/kinds/activitiesOnReturn.ts:271-274; federal/8881/QUESTIONS.md item 2 |
| schedule-ca-F29 | fixed | holds | Each treaty item states `californiaExempt`. The item is asked, and line 8z column C waits for it. | schedule-ca/treatyAnswers.ts; treatyExemption.ts; ::line-8-other-income::b15 |
| schedule-ca-F39 | fixed | holds | Part II totals and Form 540 line 18 wait while Schedule A line 17 is blank. The gaps pass on by reading. | schedule-ca/partIITotals.ts:24-51 |
| schedule-ca-F41 | already fixed | holds | California investment fees break the FTB 3526 exception. | 3526/income.ts:196-202; ca-3526-inst-2025::sec::b-who-must-file::b01 |
| schedule-ca-F44 | gap reported | gap, as recorded | The gap fires only with an easement, when the easements plus 50%-organization capital gain property exceed 30% of AGI. | schedule-ca/naturalHeritage.ts:53-66, 101 |
| schedule-ca-F47 | fixed | holds | Same rule as 540-F6. | schedule-ca/standardDeduction.ts:84 |
| schedule-ca-F48 | already fixed | holds | Worksheet line 2 adds the gambling losses on line 16, capped by line 16. | schedule-ca/itemizedWorksheet.ts:42-60 |
| schedule-ca-F49 | fixed | holds | Same rule as 540-F7. The answer is not asked (Problem 2). | schedule-ca/standardDeduction.ts:63-71 |
| schedule-ca-F50 | fixed | holds | Line 21 adds the stated other expenses to the investment fees and lists both types. | schedule-ca/line21.ts:21-43 |

Counts: 39 holds, 4 partly, 2 gap as recorded, 1 test is weak (540-F12), 0 does not hold.

## Problems

**P1 (new, medium). Form 540 line 19 prints $0, and the tax below it prints $0, while Schedule CA waits.** The F6, F25 and F39 fixes make Form 540 lines 14 to 17 blank while a Part I answer waits (540/taxableIncome.ts:79-124). Line 19 checks only line 18: `if (typeof deductions !== "number") return undefined; return atLeast(0, sum(form["line.17_ca_agi"], -deductions));` (540/taxableIncome.ts:179-183). `sum()` reads the blank line 17 as 0. The comment above it says "lines 19 to 115 wait with the line they read; 0 would print a wrong tax". In the probe, juilin in California waits for the K-1's California adjustment. Line 17 is blank and line 18 is $5,706, but line 19 is $0, line 64 is $0 and line 97 is $0. This happens on any California return while a stated California depreciation, a K-1 column (c), a treaty answer or an FTB 3461 answer waits. Those are common inputs for the target user. Pending answers keep `readyToFile` false, but the draft Form 540 shows no tax. Smallest fix: line 19 returns undefined when line 17 is not a number, and a test checks lines 19 and 64 in the waiting case of partITotals.test.ts.

**P2 (medium, existed before the fixes). Nothing asks whether someone can claim the filer.** The 540-F3, 540-F7 and schedule-ca-F49 rules are right when `ca_return.claimable_as_dependent` is stated. The key is in the optional list: "no answer means no one can claim the filer, and lines 7 to 9 and 18 take the full amounts" (tests/integration/optionalInputs/ca-540.ts:16-18). It is a default in 540/QUESTIONS.md item 5. Form 1040 asks no question of its own (federal/1040/answers.ts:150-176). AGENTS.md says never to silence the required-inputs check with an optional entry when a missing answer changes a value. In the audit's example, a college student whom a parent can claim, with $18,000 of wages and no answer stated, gets $153 on line 7. With $0 of earned income, the same student gets $5,706 on line 18, not $1,350. Smallest fix: ask the line 6 question once on every return. It could be scoped by age or student status if that is too broad.

**P3 (medium). F17 does not reach a passive rental when FTB 3801 files.** The texts say adjustments "generally are necessary because of the difference between California and federal law relating to depreciation methods" (::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b01), and line 5 takes FTB 3801's amount when that form files. The fix asks `californiaDepreciation` of every rental whose depreciation is one stated amount (schedule-ca/activities.ts:279). When FTB 3801 files, line 5 reads FTB 3801's worksheet (answerLines.ts:140-144), and FTB 3801's California rental amount takes a depreciation difference only from asset facts: `if (!value.depreciation) return 0;` (3801/californiaRentals.ts:137). In the probe, a rental's stated $10,000 federal depreciation against a stated $2,000 California depreciation gives the same California AGI as $10,000 against $10,000: $458,337 both times. Line 5 stays blank, and no gap is shown. In that probe the federal loss of $7,900 is fully suspended, but California's result is +$100 of income: line 5 column C should be $100. With larger bonus depreciation on furnishings, the error grows. Smallest fix: depreciationDifference in californiaRentals.ts uses the stated California amount when the rental has no asset facts, or it returns a gap.

**P4 (low). F28 covers a farm but not a Schedule C business.** Line 6 column B now gives back the Form 8881 reduction under 17024.5(b)(9). The same credit on Schedule C keeps `californiaAddsBack: false` (facts/kinds/activitiesOnReturn.ts:271-274; federal/8881/QUESTIONS.md item 2, which still says no California adjustment for Schedule C or F). Line 3 cites the same "special credits" text (::line-3-business-income-or-loss::b01). Example: a $5,000 Form 8881 startup credit on a Schedule C business leaves California AGI $5,000 too high. Smallest fix: set `californiaAddsBack: true` for Form 8881 on Schedule C (line 3 column B), and update 8881 QUESTIONS.md item 2.

**P5 (low). FTB 3461's who-files bound misses the new column B amounts.** The bound adds column B amounts of lines 3 to 6 (3461/mustFile.ts:77-93). It leaves out a K-1's negative `californiaScheduleEAdjustment` (F22) and the 280E add-back (F2), and both make the California business loss larger. Example: a single filer with a $250,000 federal business loss and a K-1 column (c) of -$100,000 has a $350,000 California loss, but FTB 3461 does not file. Smallest fix: add both to columnBAmounts.

**P6 (low). The K-1 wait stays on when FTB 3801 files and the answer is not asked.** `partIWaits` counts `caK1ScheduleEAdjustment === "waits"` (partIWaits.ts:21) even when FTB 3801 files. In that case k1ScheduleEAdjustment asks nothing (activities.ts:209-210). In the probe (rental loss, FTB 3801 filed, nonpassive K-1), line 5 is the named K-1 worksheet gap. But Schedule CA lines 10 and 27 and Form 540 lines 14 to 17 are blank as waiting, not blank behind the gap, and no input is pending for them. With P1, line 64 prints $0. Smallest fix: set `caK1ScheduleEAdjustment` to undefined when FTB 3801 files.

**P7 (low). The F6 wait list misses some waits.** `partIWaits` lists fixed sources. Line 3, 5 or 6 column C is also blank while FTB 3831, 3547, 3814 or 3820 deduction reductions wait (`sameCostCredits` returns undefined, answerLines.ts:111-115, 291-292), and while the 280E add-back waits (section280E.ts:82). None of these is in the list, so lines 10 and 27 add the other lines as if the waiting line were 0. These cases are rare.

## Weak tests

- 540-F12: no test (a comment change only, no dollars).
- schedule-ca-F6 (partITotals.test.ts:52-68): the waiting case checks Form 540 lines 14 to 17 but not line 19 or line 64, so it misses P1.
- schedule-ca-F22 (line5K1.test.ts): only the no-FTB 3801 path. No case has FTB 3801 filed with a K-1, which is where P6 shows.
- schedule-ca-F17 (statedDepreciation.test.ts): no rental case where FTB 3801 files, which is where P3 shows.
- schedule-ca-F28 (statedDepreciation.test.ts): farm only. No test states what happens to a Schedule C Form 8881 reduction.
