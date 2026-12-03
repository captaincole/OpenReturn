# Schedule RDP: open questions

The worksheet is pages 9 and 10 of FTB Pub. 737 (2025); its instructions are
the same publication (`ftb-pub-737-2025`). The design follows the owner's
decision: this filing's federal return is the user's own (single or head of
household), the California return is married/RDP, and the other partner's
federal return is stated, not figured.

## Two texts conflict

Each is decided and recorded in `DECISIONS.md`, with a `DECISION` comment.

1. **The sign of column C on line 20** (schedule-rdp-1): "as a positive
   amount" against the form's arithmetic. The arithmetic wins.
2. **The sign of column C on line 6b** (schedule-rdp-2): line 6's sentence
   against "(column A + column B) ± column C = column D". One rule for every line.
3. **Method 1 or the worksheet for line 13** (schedule-rdp-3): the worksheet
   for every RDP filing; with no adjustment it gives method 1's sum.
4. **The line 21 phase-out ratio** (schedule-rdp-4): "at least three places".
   A blind fill rounded to 0.333 and got $1 more; the engine keeps the whole
   ratio, as Schedule 1 does. Dollars: $1 at most.
5. **The partner's California amounts are stated** (schedule-rdp-5, the
   owner's decision): one fact, no second computed return.
6. **Part II column A for the couple** (schedule-rdp-6): both partners'
   Schedule A lines combined, the limits on the couple's AGI (Pub. 737), not
   one return's Schedule A (the Schedule CA instructions).

## Should we do this now

Doubts with no conflicting text. Each is done, or says why not.

1. **The partner's identity is the spouse facts.** Done. For California
   "references to a spouse ... also refer to a California RDP"
   (`ftb-pub-737-2025::sec::ftb-pub-737-2025-page-3::b01`). The partner's
   name, SSN and date of birth are `identity.spouse.*`. A single federal Form
   1040 does not print them. No dollars.
2. **The partner's AGI checks the partner's lines.** Done. The fact holds the
   partner's Form 1040 line 11b. Column B line 27 must equal it, or column D is
   a gap. A line that is absent holds nothing. No dollars when the lines are complete.
3. **Line 7a figures the limit on each partner's Schedule D line 16.** Done.
   The example adds the two limited losses ("A $3,000 loss plus a $2,000 loss",
   `::instructions-for-california-rdp-adjustments-worksheet::b03`); both are
   under the limit there, so line 16 and line 7a agree. The engine adds the
   amounts before the limit, as a joint Schedule D does, and asks for the
   partner's line 16 only when line 7a is ($3,000). Dollars: yes, when a
   partner's loss is over $3,000 and the other partner has a gain.
4. **A stated line 7a adjustment applies before the limit.** Done. A home sale
   exclusion (`::line-7a::b02`) lowers the gain, then the limit applies. No
   dollars unless the couple's net is a loss.
5. **Line 1e is asked only from this filing's side.** Not now: a partner's
   excluded benefits are on no line of the partner's return, so the engine
   has nothing to ask from. The joint dependent care exclusion is $5,000
   (`::line-1e::b01`); the engine asks for line 1e's adjustment when this
   filing's W-2 box 10 holds benefits. Dollars: the excess over $5,000.
6. **Lines 1h, 20 and 21 are asked on every return they can change.** Done.
   A partner whose single phase-out took the whole student loan deduction
   ($100,000 of modified AGI) or the whole IRA deduction ($89,000 when
   covered by a plan) prints no line 21 or 20, yet the couple's joint range
   ($170,000; $126,000) may allow it. The partner's interest paid is asked on
   every joint return, and line 20's adjustment too; line 1h's (the partner's
   health coverage in W-2 box 1, `::line-1h::b02`) whenever a partner has
   wages. 0 is an answer. Dollars: up to $2,500 (line 21), $7,000 per
   partner (line 20), the imputed coverage (line 1h).
7. **Line 6b is figured with the Form 1040 worksheet only.** Not now: Pub.
   590-A and Pub. 915 Worksheet 1 are not in the engine. With an IRA
   deduction next to social security, Pub. 590-A figures the two together;
   the engine takes the couple's line 20 as stated. Pub. 915 Worksheet 1's
   other add-backs are figured (law audit schedule-rdp-F7): Form 8815, Form
   8839 and Form 4563 on either return, the partner's from the stated
   return's `exclusions`. With a foreign earned income or housing exclusion,
   line 6b and line 21 are gaps (Pub. 915, Pub. 970), as Form 1040 line 6b
   is. No dollars when the stated line 20 reflects it.
8. **Column C prints only a change.** Done. A figured line whose column D
   equals column A plus column B leaves column C blank. A stated 0 leaves it
   blank too.
9. **Schedule CA (540) lines 2a to 6a take the sum of the TP1 and TP2 boxes.**
   Done. The worksheet has no column D there; Schedule CA's line is one box.
   No dollars.
10. **A separate California return (married/RDP filing separately).** Done
    (law audit schedule-rdp-F2). "All adjustments for community property
    will be made in column C" (`::column-b::b01`), but lines 1a to 1d, 1f,
    1g and most others have no column C box, so the split is made on the
    federal return, as the 2010 IRS memo asks
    (`::ftb-pub-737-2025-page-3::b02`): Form 8958's items
    (`community_property.item.*`) make this filing's Form 1040 report its
    half (`federal/1040/communityProperty.ts`). Without them the worksheet
    asks `ca_rdp.community_income_split`: true keeps column A; false is a
    named gap that asks for the items. The engine takes the stated
    adjustments of the lines that have a box and figures the $1,500 capital
    loss limit.
11. **A former RDP who files single files by the explicit decision only.**
    Done. Its California and federal statuses match, so the engine asks for
    no adjustment and figures no limit again; stated adjustments apply.
12. **Negative amounts print in parentheses** ("enter the result in
    parentheses", `::column-c::b01`). Done. Lines 8a, 8d and 8s print their
    parentheses on the form, so they hold positive amounts, as Schedule 1 does.
13. **A total with nothing to add stays blank.** Done. Line 26 adds lines 11
    to 25 (`::line-26::b01`). With no Section C amount it prints blank, not
    0, as the other totals of the engine do. Line 27 still prints. No dollars.
14. **Column A copies a printed 0.** Done. This filing's Schedule 1 prints 0
    on lines 8f and 13 (the HSA lines) in `annoura`; column A copies each
    line as printed, so column D shows 0 there too. No dollars.
15. **FTB 3532 files on the California status.** Done. A federal head of
    household who files married/RDP jointly for California claims no HOH
    status there ("if you claim HOH filing status",
    `ca-3532-inst-2025::sec::general-information::b02`), so FTB 3532 does not
    file. No other return changes: without the California fact the status is
    the federal one.
16. **The pro forma Form 1040 (method 3).** Not now: the worksheet gives the
    same line 13 (schedule-rdp-3).
17. **This filing's gap hides the partner's part of a line.** Done, by rule:
    a Schedule CA line whose own rule is a gap on every return (line 1a
    column B, line 7a) stays that gap on an RDP filing, and the partner's
    part of it does not print, as a collector line takes its first gap
    (`lineAmount.ts`). No dollars until the line's own rule exists.
18. **Another California form files on an RDP filing.** Done: the engine
    figures FTB 3514, Schedule P and the other 49 forms from this filing's
    facts alone (`withRdpPartnerGaps`), so while one files, every Form 540
    line after line 13 and every Schedule CA column B and C and Part II
    field names it. Schedule P files whenever the federal return itemizes;
    it changes only Form 540 line 40 and the lines after it, so Schedule CA
    and lines 12 to 35 still compute. A couple whose own federal return
    itemizes gets no line 64 until Schedule P computes for the couple.
19. **Lines the partner states no part of.** Not now: line 4 column C (the
    partner's HSA-paid medical expenses or self-employed health insurance as
    a California employee), Part II line 27 (other adjustments), the type of
    a partner-only line 6 amount, and the NOL lines 9b1 to 9b3. The line 4
    rule figures the couple's floor; the partner's HSA expenses are not
    asked. Dollars: the partner's California-only medical deduction.
20. **Part II limits not figured for the couple.** Gaps: investment interest
    (a joint Form 4952 and FTB 3526), a casualty loss (a joint Form 4684),
    combined home debt over $750,000 (Pub. 936), and the Itemized Deductions
    Worksheet above $504,411 with a partner line 16 (its gambling part).

## Pattern change

Proposals for a discussion: each changes how facts or forms work, so a
person decides.

1. **The other partner's California amounts.** Done (schedule-rdp-5): one
   stated fact, `ca_rdp.partner_california_amounts`
   (`facts/kinds/caRdpPartnerCalifornia.ts`), with the partner's W-2 state
   wages, California withholding and payments, the partner's part of
   Schedule CA columns B and C, and the partner's Schedule A. Form 540 and
   Schedule CA compute a joint return with it (`partnerCalifornia.ts`,
   `schedule-ca/rdpCouple.ts`). The proposal as written: before: on an RDP filing,
   every Form 540 line except the header, lines 7 to 11, 13 and 32 is a
   named gap, and so are Schedule CA columns B and C and Part II, because
   Form 540 needs both partners' W-2 box 16 wages (line 12), Schedule CA
   columns B and C (lines 14 and 16), both federal Schedules A for Part II
   ("Combine the line items", `::part-ii-adjustments-to-federal::b01`, the
   medical floor on the joint AGI, the $750,000 mortgage limit), California
   withholding (line 71), estimated payments (line 72), excess SDI and the
   credits. After: a second stated fact of the partner's California amounts
   (the partner's W-2 state boxes, California payments, Schedule CA
   adjustments and Schedule A lines), or the partner's documents on the
   filing with an owner, as a joint return has.
2. **The other California forms read the federal filing status.** Before:
   about 60 files in `state/ca` read `info.filingStatus` or `filingStatusOf`
   (FTB 3514, FTB 3506, Schedule P, Schedule D (540), FTB 5805 and others),
   so on an RDP filing they figure with single; their results do not reach
   Form 540, whose receiving lines are gaps, but their own lines print. After:
   every California form reads `californiaFilingStatus` (a mechanical change,
   no value changes on other returns), or each form takes the RDP gap. FTB
   3532's must-file rule already reads it.
   Done: every California form that figures an amount wraps its bindings in
   `withRdpPartnerGaps` (`rdpFiling.ts`), so on an RDP filing only its header
   and signing fields print. FTB 3840 (one exchange's amounts), FTB 3872 and
   FTB 3596 (no amounts) read the California status instead. The resolvers
   of the gapped forms still decide who files with the federal status.
3. **Form 540NR and Form 540 2EZ.** Before: every line is a named gap on an
   RDP filing. After: Form 540NR takes line 27 on line 13, once each
   partner's California-source amounts have a fact (proposal 1). Still
   gaps: the partner fact holds California amounts, not California-source
   amounts of a part-year couple.
4. **The deductions comparison** (`deductions/evaluate.ts`). Before: it looks
   up the California standard deduction with the federal status. After: it
   reads the California status. Done. With the partner's California amounts
   stated, Schedule CA line 29 is the couple's, and the comparison shows the
   couple's California side; without them line 29 waits and the comparison
   has no California side.
5. **The California filing status is a stated fact, `filing_status.california`.**
   Before: the federal status is the decision `decisions.scope.filing_status`;
   the California one follows `filing_status.ca_hoh_marital_status` (FTB
   3532), a stated fact. After, if a person wants it reviewed: a decision key
   (`decisions.scope.ca_filing_status`) with a row in Cade's review
   jurisdiction table (`cade/src/mastra/workflows/reviewDecision/jurisdictions.ts`, "CA").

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
| Lines 1e, 1h, 4b, 5b, 3, 4, 5, 6, 8c (joint), 8t, 8v, 8z, 12, 17, 24d, 24z, column C | Stated answers (the couple figures them); asked when the return shows a need (`required.ts`) |
| Line 8c column C on a separate return | Stated rule (`::mortgage-forgiveness-debt-relief-act::b01`) |
| Line 24c column D | Stated rule (`::line-8m::b01`); printing: schedule-rdp-7 |
| Header | Own reading (both names on a joint return; the first SSN) |
