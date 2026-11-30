# Schedule RDP: open questions

The worksheet is pages 9 and 10 of FTB Pub. 737 (2025); its instructions are
the same publication (`ftb-pub-737-2025`). The design follows the owner's
decision: this filing's federal return is the user's own (single or head of
household), the California return is married/RDP, and the other partner's
federal return is stated, not figured.

## Doubts with no conflicting text

1. **The partner's identity is the spouse facts.** For California "references
   to a spouse ... also refer to a California RDP"
   (`ftb-pub-737-2025::sec::ftb-pub-737-2025-page-3::b01`). The partner's
   name, SSN and date of birth are `identity.spouse.*`. A single federal Form
   1040 does not print them. No dollars.
2. **The partner's AGI checks the partner's lines.** The fact holds the
   partner's Form 1040 line 11b. Column B line 27 must equal it, or column D is
   a gap. A line that is absent holds nothing. No dollars when the lines are complete.
3. **Line 7a figures the limit on each partner's Schedule D line 16.** The
   example adds the two limited losses ("A $3,000 loss plus a $2,000 loss",
   `::instructions-for-california-rdp-adjustments-worksheet::b03`); both are
   under the limit there, so line 16 and line 7a agree. The engine adds the
   amounts before the limit, as a joint Schedule D does, and asks for the
   partner's line 16 only when line 7a is ($3,000). Dollars: yes, when a
   partner's loss is over $3,000 and the other partner has a gain.
4. **A stated line 7a adjustment applies before the limit.** A home sale
   exclusion (`::line-7a::b02`) lowers the gain, then the limit applies. No
   dollars unless the couple's net is a loss.
5. **Line 1e is asked only from this filing's side.** The joint dependent
   care exclusion is $5,000 (`::line-1e::b01`). The engine asks for line 1e's
   adjustment when this filing's W-2 box 10 holds benefits. A partner's
   excluded benefits are not on the partner's return lines, so a couple where
   only the partner has benefits is not asked. Dollars: the excess over $5,000.
6. **Line 21 asks for the partner's interest only when the partner deducted
   some.** A partner whose own modified AGI was over $100,000 deducted none;
   the couple's modified AGI is then usually over $200,000 too. Dollars: rare,
   when this filing's losses bring the couple under $200,000.
7. **Line 6b is figured with the Form 1040 worksheet only.** With an IRA
   deduction next to social security, Pub. 590-A figures the two together; the
   engine takes the couple's line 20 as stated. With a foreign earned income,
   housing or American Samoa exclusion, line 6b and line 21 are gaps (Pub. 915,
   Pub. 970). No dollars when the stated line 20 reflects it.
8. **Column C prints only a change.** A figured line whose column D equals
   column A plus column B leaves column C blank. A stated 0 leaves it blank too.
9. **Schedule CA (540) lines 2a to 6a take the sum of the TP1 and TP2 boxes.**
   The worksheet has no column D there; Schedule CA's line is one box. No dollars.
10. **A separate California return (married/RDP filing separately).** "All
    adjustments for community property will be made in column C"
    (`::column-b::b01`), but lines 1a to 1d, 1f, 1g and most others have no
    column C box. The engine takes the stated adjustments of the lines that
    have one and figures the $1,500 capital loss limit. When the federal return
    already splits community income (the 2010 IRS memo, `::ftb-pub-737-2025-page-3::b02`),
    no other change is needed. Dollars: yes, for community income the federal
    return did not split.
11. **A former RDP who files single files by the explicit decision only.** Its
    California and federal statuses match, so the engine asks for no
    adjustment and figures no limit again; stated adjustments apply.
12. **Negative amounts print in parentheses** ("enter the result in
    parentheses", `::column-c::b01`). Lines 8a, 8d and 8s print their
    parentheses on the form, so they hold positive amounts, as Schedule 1 does.
13. **A total with nothing to add stays blank.** Line 26 adds lines 11 to 25
    (`::line-26::b01`). With no Section C amount it prints blank, not 0, as
    the other totals of the engine do. Line 27 still prints. No dollars.
14. **The line 21 phase-out keeps the whole ratio.** A blind fill rounded the
    federal worksheet's line 7 to 0.333 and got $1 more on line 21. Both
    readings fit "at least three places"; the engine's choice is
    DECISIONS.md, schedule-rdp-4. Dollars: $1 at most.

## Proposals for a discussion

1. **The other partner's California amounts.** Form 540 needs both partners'
   W-2 box 16 wages (line 12), Schedule CA columns B and C (lines 14 and 16),
   both federal Schedules A for Part II ("Combine the line items",
   `::part-ii-adjustments-to-federal::b01`, the medical floor on the joint AGI,
   the $750,000 mortgage limit), California withholding (line 71), estimated
   payments (line 72), excess SDI and the credits. The engine has only this
   filing's facts, so on an RDP filing every Form 540 line except the header,
   lines 7 to 11, 13 and 32 is a named gap, and so are Schedule CA columns B
   and C and Part II. Proposal: a second stated fact of the partner's
   California amounts (the partner's W-2 state boxes, California payments,
   Schedule CA adjustments and Schedule A lines), or the partner's documents
   on the filing with an owner, as a joint return has.
2. **The other California forms read the federal filing status.** About 60
   files in `state/ca` read `info.filingStatus` or `filingStatusOf`: FTB 3514,
   FTB 3506, Schedule P, Schedule D (540), FTB 5805 and others. On an RDP
   filing they figure with single. Their results do not reach Form 540, whose
   receiving lines are gaps, but their own lines print. Proposal: every
   California form reads `californiaFilingStatus` (a mechanical change, no
   value changes on other returns), or each form takes the RDP gap.
3. **Form 540NR and Form 540 2EZ.** Every line is a named gap on an RDP
   filing. Form 540NR also needs each partner's California-source amounts.
4. **The deductions comparison** (`deductions/evaluate.ts`) looks up the
   California standard deduction with the federal status.
5. **The pro forma Form 1040 (method 3).** Not offered: the worksheet gives
   the same line 13.
6. **The California filing status is a stated fact, `filing_status.california`.**
   The federal status is the decision `decisions.scope.filing_status`; the
   California one follows `filing_status.ca_hoh_marital_status` (FTB 3532), a
   stated fact. A decision key (`decisions.scope.ca_filing_status`) would need a
   row in Cade's review jurisdiction table
   (`cade/src/mastra/workflows/reviewDecision/jurisdictions.ts`, "CA"), which
   this change does not touch. A person decides whether the status should be a
   reviewed decision.

## Second opinions

Compared with PolicyEngine-US 2.155.6 (commit `ee1b3e79`), 2026-11-29.

- **The worksheet itself is not modeled.** PolicyEngine's California code
  (`variables/gov/states/ca`) starts California AGI from the tax unit's
  federal AGI (`ca_agi`), and its tax unit is the joint couple. It has no RDP
  worksheet, no column per partner and no separate federal returns. Nothing
  to compare line by line.
- **The limits the worksheet figures for the couple agree.** Capital loss
  limit $3,000, $1,500 separate (`capital_gains/loss_limit.yaml`). Taxable
  social security: joint base $32,000, adjusted base $44,000, 50% and 85%
  caps, separate and living together base $0 (`social_security/taxability/`).
  Student loan interest: $2,500 cap, joint phase-out from $170,000 over
  $30,000 for 2025, none separate (`ald/student_loan_interest/`).
- **The student loan phase-out ratio.** PolicyEngine multiplies by the
  unrounded ratio, as the engine does (schedule-rdp-4).
- **No other reference implementation reached.** The repository names IRS
  Direct File (issue #140), which files no California return.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Line 7a, column C and D | Published example with numbers (joint and separate) |
| Line 20, column C and D | Published example with numbers (sign: DECISIONS.md, schedule-rdp-1) |
| Column A, every line | Stated rule (`::column-a::b01`): this filing's Form 1040 and Schedule 1 |
| Column B, every line | Stated rule (`::column-b::b01`): the partner's stated return |
| Column D, lines without column C; totals 1z, 9a, 10, 25, 26, 27 | Stated rule (`::instructions-for-column-d::b01`, `::line-10-total::b01`, `::line-26::b01`, `::line-27-total::b01`) |
| Line 6b, column C and D | Stated rule (`::line-3b::b03`); sign: schedule-rdp-2 |
| Line 21, column C and D | Stated rule (`::line-21::b01`) with the engine's worksheet |
| Lines 1e, 1h, 4b, 5b, 3, 4, 5, 6, 8c, 8t, 8v, 8z, 12, 17, 24d, 24z, column C | Stated answers (the couple figures them) |
| Header | Own reading (both names on a joint return; the first SSN) |
