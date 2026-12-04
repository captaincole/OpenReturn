# Schedule S — open questions

Schedule S has no published example with numbers. The FTB instructions
(`ca-540-sched-s-inst-2025`) give the rules only. Each place below is a rule
that the form and the instructions do not settle. The engine applies the
default named. A person decides whether to keep it.

## Sorted by kind

1. **Two official texts give different numbers; a person decides:** item 11.
2. **Work that could be done; not now:** items 6 and 8 say why. Items 5 and
   7 are applied; item 4 needs no work. Items 1, 2, 3, 9, 10 and 12 are
   defaults that need no work.
3. **Pattern change:** none. Form 540 lines 43 and 44 were unsupported; they
   now hold this credit and the credit for prior year AMT (item 13, applied).

## 1. Rounding of lines 5 and 10

- Source: "Divide line 3 by line 4. Do not enter more than 1.0000" (the form).
  The instructions say nothing more (`ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01`).
- Default: four places, rounded half up (0.20645 is 0.2065). Line 6 multiplies
  by the rounded ratio.
- Changes a dollar amount: yes, by a few dollars at most, if FTB means to drop
  the fifth place.

## 2. A ratio with no income or no AGI

- Source: the same line text. It does not say what to enter when line 3 is 0
  or less, or when line 4 is 0 or less.
- Default: line 3 at 0 or less gives 0.0000. Line 4 at or under line 3 (a
  zero or negative AGI too) gives 1.0000. Line 10 works the same way.
- Changes a dollar amount: rarely. With California AGI at 0 or less, line 2 is
  0, so the credit is 0 either way.

## 3. The lump-sum distribution on line 4

- Source: "Residents – Form 540, line 17, and any lump-sum distribution from
  Schedule G-1" (`ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01`).
  It does not name a line of Schedule G-1.
- Default: Schedule G-1 line 6 (the capital gain taxed in Part II) plus line 10
  (the taxable amount of Part III). These are the amounts G-1 taxes outside AGI.
- Changes a dollar amount: yes, only for a return with Schedule G-1.

## 4. The PTE elective tax credit on line 2

- Source: "Form 540, line 48 (without other state tax credit and PTE elective
  tax credit)" (`ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01`).
- Default: line 2 is line 35 less the credits on lines 40 and 46 and every
  other credit of lines 43 to 45, each read from its own form (the prior year
  AMT credit from Schedule P (540) line 10; the passive, prison inmate labor,
  film, LAMBRA, Section A2 and Section B2 credits from theirs). It never
  subtracts the PTE credit, so nothing is added back. Form 540 lines 43 to 45
  are not read: they can hold this credit.
- Changes a dollar amount: no. FTB 3804-CR has rules now, and line 2 already
  leaves its credit out.

## 5. New Hampshire, Tennessee and the District of Columbia

- Source: "New Hampshire (NH) (business profits tax)", "Tennessee (TN) (excise
  tax only)", "District of Columbia (DC) (unincorporated business tax and
  income tax, the latter for dual residents only)"
  (`ca-540-sched-s-inst-2025::sec::c-california-residents::b01`).
- Applied (law audit schedule-s-F2): the fact's `taxKind` answer is asked for
  these three places. DC allows the unincorporated business tax, and the
  income tax only with `dualResident`; NH the business profits tax; TN the
  excise tax. Another kind files no copy.

## 6. The group nonresident return exception

- Source: residents in a group nonresident return with a listed state, AZ, OR
  or VA "may also claim a credit ... unless any of these states allow a credit
  for taxes paid to California on the group nonresident tax return"
  (`ca-540-sched-s-inst-2025::sec::c-california-residents::b02`).
- Default: a stated group return allows the credit. The engine does not check
  whether the other state allows its own credit on that return.
- Changes a dollar amount: yes, in that rare case.
- Not now: the other state's rule is not in the corpus, so there is nothing to
  check against.

## 7. Separate California returns, joint other-state return

- Source: "When a joint tax return is filed in the other state and separate
  California tax returns are filed, the credit is allowed in proportion to the
  income reported on each California tax return"
  (`ca-540-sched-s-inst-2025::sec::b-application-of-the-credit::b01`).
- Applied (law audit schedule-s-F1): on a separate California return the fact
  asks `jointOtherStateReturn`, and with a joint return `spouseCaliforniaIncome`
  (the spouse's separate Form 540 line 17). Line 7 is the joint tax times this
  return's line 17 over both returns' line 17.
- Default: the proportion applies to line 7, the tax paid, so lines 10 and 11
  limit this return's share as they would a separate return's tax. "Income
  reported on each California tax return" is read as Form 540 line 17.
- Changes a dollar amount: yes. $6,000 of joint tax, $95,000 and $63,333 of
  California AGI: line 7 is $3,600, not $6,000.

## 8. More than three income items

- Source: Part I has three rows. The instructions give no continuation
  statement (`ca-540-sched-s-inst-2025::sec::part-i-double-taxed-income::b01`).
- Default: rows 1 and 2 print the first two items. Row 3 is unsupported, so
  the return is not ready and the missing rows are named. Line 1 still adds
  every item. More states are not a limit: each state is its own copy.
- Changes a dollar amount: no.
- Not now: the form has no place for a fourth item, and FTB names no
  statement to attach; combining items on row 3 would be our own invention.

## 9. Rows and line 1 rounding

- Source: "Combine the amounts in column (b) and column (c)"
  (`ca-540-sched-s-inst-2025::sec::part-i-double-taxed-income::b02`).
- Default: each row prints whole dollars. Line 1 adds the stated amounts with
  their cents and rounds once, as the 1040 instructions say for sums.
- Changes a dollar amount: by $1 at most, only with cents in the answers.

## 10. Schedule S with no stated state

- Source: none. An explicit decision can file Schedule S with no other-state
  fact.
- Default: every line is blank, as Form 3903 does with no move.
- Changes a dollar amount: no.

## 11. Line 9 for a Virginia dual resident (kind 1)

The two texts below lead to different numbers: the dual-resident rule limits
the credit to tax on Virginia-source income, and the line 9 rule puts all the
income Virginia taxed on line 9.

- Source: "If you are a dual resident, you are allowed to claim the other state
  tax credit for taxes paid to Virginia on Virginia source income"
  (`ca-540-sched-s-inst-2025::sec::c-california-residents::b02`), and line 9
  "Residents – Enter only those items of total adjusted gross income taxed by
  the other state" (`ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b02`).
- Default: Part I holds the Virginia-source items only. Line 9 is all the
  income Virginia taxed, as stated. Line 10 then limits the Virginia tax to its
  Virginia-source share.
- Changes a dollar amount: yes. With line 9 at the Virginia-source amount,
  line 10 is 1.0000 and the credit can be larger (blind case 9: $4,000, not
  $3,266). The blind fill made the same choice.

## 12. Other credits before line 2

- Source: "Form 540, line 48 (without other state tax credit and PTE elective
  tax credit)" (`ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01`);
  "The credit is applied against California net tax, less other credits"
  (`ca-540-sched-s-inst-2025::sec::b-application-of-the-credit::b01`).
- Default: line 2 is Form 540 line 35 less the other credits on lines 40 to 46,
  not less than 0. The text settles this; it is listed because the blind fill
  raised it.
- Changes a dollar amount: yes, if a reader took line 35 instead (blind case 4:
  $750, not $686).

## 13. Form 540 line 43 when FTB 3510 is on `main` too

**Applied in the merge of `main` (2026-11-24).** How:

- `540/credits.ts` builds one list of the other credits taken, each above 0:
  the credit for prior year AMT (Schedule P line 10 column (b)), then this
  credit (Schedule P line 20 column (b), or the Schedule S total with no
  Schedule P). The first takes line 43, the second line 44. With more than two,
  both lines are blank; no third credit exists yet. The list waits while
  either credit waits, so no line is fixed too early.
- Line 44 is bound in `540/bindings.ts` and is off its `unsupported` list. With
  neither form filed, lines 43 and 44 keep main's unsupported reasons. With a
  form filed, a line with no credit is blank. A Schedule S credit of 0 is now
  blank on line 43, not a 0 with name and code.
- Schedule S line 2 reads the prior year AMT credit from Schedule P line 10
  column (b) and waits for it (`3510/creditUsed.ts`, shared with Form 540).
  It no longer reads Form 540 line 44. No cycle: line 10 column (b) is FTB
  3510 line 38, which reads Form 540 lines 31 and 32 and Schedule P Part II
  and Section A, never Schedule S.
- Lines 47 and 48 wait while either credit waits.
- Schedule P Part III keeps both rows: line 10 (main) and line 20 (this branch).
- `engine/tests/unit/state/ca/540/otherCredits.test.ts` claims both credits:
  line 43 code 188 ($6,450), line 44 code 187 ($1,500), line 47 $7,950, and
  Schedule S line 2 is line 35 less the AMT credit ($23,775 − $6,450 = $17,325).
- The Form 540 and Schedule P (540) instructions give no order; the order is
  still our choice.

The recipe as written before the merge:

This branch alone puts the other state tax credit on Form 540 line 43 (name
"Other State Tax", code 187). The `form-3510` branch alone puts the credit for
prior year AMT on line 43 too (name "Prior Year AMT", code 188). Each is right
alone; together they collide. The rules:

- "To claim only one or two credits, enter the credit name, code, and amount
  of the credit on line 43 and line 44. To claim more than two credits, use
  Schedule P (540), Part III" (`ca-540-inst-2025::sec::line-43-through-line-45-additional-special-credits::b01`).
- "If you claim one or two other credits, enter the name, code, and amount of
  the credit from column (b) on Form 540, line 43 and/or line 44. If you have
  more than two other credits, do not use line 43 or 44 on Form 540. Add the
  amounts from column (b) for the other credits and enter the total on Form
  540, line 45" (`ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01`).
- Neither text says which credit goes first. The recipe takes Schedule P
  Part III order (line 10 before line 20); that order is our choice.

Recipe for whoever merges the second branch:

1. In `engine/src/state/ca/540/credits.ts`, replace both branches' line 43
   functions with one ordered list of the credits claimed: the prior year AMT
   credit (Schedule P line 10 column (b), above 0) first, then the other state
   tax credit (this branch's `line43CreditAmount` amount, above 0). The first
   takes line 43 (name, code, amount), the second line 44.
2. Bind `line.44_credit_name`, `line.44_credit_code` and `line.44_credit_amount`
   in `540/bindings.ts` and take them off its `unsupported` list. Line 44 is
   blank with fewer than two credits.
3. With neither form filing, line 43 stays unsupported with main's reason
   (both branches do this). With a form filing and no credit, line 43 is blank.
4. A third other credit does not exist today. When one comes, lines 43 and 44
   stay blank and line 45 holds the total of the column (b) amounts.
5. Schedule S line 2 subtracts the other credits (`OTHER_CREDIT_LINES` in
   `schedule-s/returnAmounts.ts`). Today it reads `form-540.line.44_credit_amount`.
   After the merge, line 43 or 44 may hold this credit itself, so read the
   prior year AMT credit from its source (`schedule-p.2.part3.10_prior_year_amt_credit_used_col_b`)
   instead of lines 43 and 44. Reading lines 43 or 44 would make line 2 depend
   on its own credit.
6. Line 47 waits for both credits: keep this branch's check and the
   `form-3510` branch's `priorYearAmtCreditWaits`.
7. Schedule P line 11 already counts line 10 (main), so line 20's balance needs
   no change.
8. Add a test or scenario that claims both: line 43 is code 188, line 44 is
   code 187, and Schedule S line 2 is line 35 less the prior year AMT credit.

## Second opinions

- Blind fill (14 cases, `.scratch/blind/`, not committed): every line agrees
  with the engine, 0 differences. The blind fill made the same choice on each
  open question above.
- PolicyEngine-US 2.153.8 (commit b3edc044, 2026-11-23; sparse checkout of
  `variables`, `parameters` and `tests` under `gov/states/ca`): it does not
  model Schedule S. California's nonrefundable credits are only
  `ca_exemptions`, `ca_cdcc` and `ca_renter_credit`
  (`parameters/gov/states/ca/tax/income/credits/nonrefundable.yaml`), and no
  variable names another state's tax. Nothing to compare.
- IRS Direct File: federal only, no Schedule S. The repo names no checkout of
  its tax logic (issue #140). Not compared. The repo names no other reference
  implementation for this form.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header (name, SSN) | stated rule |
| Part I rows (a), (b), (c) | stated rule (stated answers) |
| Line 1 (b), (c); lines 3 and 8 | stated rule |
| Line 2 | stated rule; PTE add-back own reading (4) |
| Line 4 | stated rule; Schedule G-1 part own reading (3) |
| Lines 5 and 10 | stated rule; rounding own reading (1, 2) |
| Lines 6 and 11 | stated rule |
| Line 7 (state, amount), line 9 | stated rule (stated answers) |
| Line 12 | stated rule |
| Who files, one copy per state | stated rule; NH, TN, DC, group return own reading (5, 6) |
| Form 540 line 43, or line 44 after the prior year AMT credit (name, code 187, amount) | stated rule; order own choice (13) |
| Schedule P (540) line 20 (a), (b), (c) | stated rule |
| A nonresident or part-year filer (Form 540NR) | unsupported |
| A fourth Part I item (row 3) | unsupported |

No field group has a published example with numbers.
