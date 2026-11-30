# Form 8582 questions

Doubts the form and its instructions do not settle, with the default the
engine applies. The decisions with two conflicting texts are in DECISIONS.md.

1. **Which form holds a carried loss in Part IX.** Line 1a takes "the net loss
   plus any prior-year unallowed loss from the activity that's reported on the
   same form" (`irs-8582-inst-2025::sec::part-ix-activities-with-losses-reported-on-two::b02`).
   The rental fact holds one carried loss, with no form. Default: the
   activity's own schedule (Schedule E), where a rental's carried loss is
   normally deducted. Changes dollars: yes, the split between Schedule E line
   22 and Form 4797, not the total allowed.

2. **Part VII's "form or schedule" for a Part IX activity.** Part VII asks for
   "the form or schedule and line number on which the loss will be reported"
   (`part-vii-allocation-of-unallowed-losses::b01`). Such an activity reports
   on two or more. Default: "See Part IX"; Part IX names each line. Parts VI
   and VIII print the one line when one form holds the loss ("Form 4797, line
   2" for a loss only on Form 4797). Changes dollars: no.

3. **Part IX ratios.** Column (c) has no printed decimal places; its total
   prints "1.00". Default: five places, as Parts VI and VII print them, the
   last form taking the remainder so the ratios total 1.00000. A form with 0
   in column (b) prints 0.00000. Changes dollars: no.

4. **Rows past five.** Parts IV to VIII print five rows. The instructions give
   no rule for more (an attached statement, or another copy). Default: every
   amount of the form is a named gap when Part IV or V holds more than five
   rows, and Parts VI to IX when Part VII does. Before, the form stayed blank
   with nothing asked. Schedule E line 22 still waits in that case, and the
   K-1 stage was already a gap. Changes dollars: no (a gap). Proposal B.

5. **The copy count.** One copy of Part IX for each activity
   (`part-ix-activities-with-losses-reported-on-two::b02`). The count reads
   the facts (Schedule E line 21 is `line21Amount`), with line 9 as 0. With a
   Part IV loss, Part II needs line 6, which is a gap with a Form 4797 amount,
   so the count is one. Changes dollars: no.

6. **Law finding: separately identified deductions.** The regulation lists
   deductions "(A) Arise in a rental real estate activity ... in taxable years
   in which the taxpayer actively participates" among those identified
   separately (`cfr-26-2025::sec::s1.469-1t::f-2-iii-A`), as Publication 925
   does (`irs-pub-925-2025::sec::a-b-c-total::b03`). The form's instructions
   use Part VIII for a Schedule E activity "even if part of the loss is a
   current year Schedule E loss and part of it is a prior-year unallowed
   Schedule E loss" (`irs-8582-inst-2025::sec::part-viii-allowed-losses::b01`).
   The engine follows the instructions (DECISIONS.md 8582-3). For
   `docs/law-findings.md`.

7. **A sale whose activity is not answered.** Form 4797 asks for the
   activity of each sale; until then its amount is on no Form 8582 row.
   Default: Form 8582 does not wait on it; Form 4797 lists the answer. Changes
   dollars: no once answered.

8. **Schedule 1 line 10 with a Form 4797 gap (found with mierin, not this
   form).** While Form 4797 lines 7 to 18b are a gap (a loss on line 2 or 10
   while Form 8582 files), Schedule 1 line 4 is a gap, but line 10 and Form
   1040 line 8 add it as 0. In mierin, line 10 prints $785 and AGI $142,785.
   Changes dollars: yes, until Form 4797 takes its allowed loss (Proposal A).
   The fix is in Schedule 1, outside this form.

9. **A K-1 next to a rental that sold property.** The K-1 stage builds the
   rentals' rows from the facts before Form 4797 is figured
   (`rentalRows.ts`). With a Form 4797 sale of a rental, it cannot know the
   rows, so a losing passive partnership K-1 is a gap ("the return's other
   passive activities are not known"). Changes dollars: no (a gap).

10. **The printed ratio or the exact one (found by the blind fill).** Parts
    VII and IX multiply "each ratio in column (b)" or "each ratio in column
    (c)" by the amount shared (`part-vii-allocation-of-unallowed-losses::b02`,
    `part-ix-activities-with-losses-reported-on-two::b04`). Default: the
    printed five-place ratio, as the form's arithmetic shows it; the last row
    takes the remainder. The exact ratio gives the same total and can move a
    dollar or two between rows on a large loss: one third of a $500,000
    unallowed loss is $166,665 with 0.33333, $166,667 exact. Changes dollars:
    yes, between activities or forms, not the total.

11. **Part IX row rounding (found by the blind fill).** The blind fill rounded
    each column (d) row half up ($783 and $2,348 in the example of
    `part-ix-2::b01`), so its rows total $3,131 against Part VII's $3,130 and
    its column (e) rows total $869 against $870 allowed. The engine gives the
    last row the remainder ($2,347, allowed $653), so the forms take the same
    allowed loss as Part VIII. DECISIONS.md 8582-1 holds the decision.

## Proposals for a discussion

A. **Form 4797 takes the allowed loss.** "Enter any allowed losses for Form
   4797 ... on the appropriate line ... enter 'PAL' to the left of the entry
   space" (`how-to-report-allowed-losses::b05`). Form 8582 Part VIII or IX
   gives the amount (`allocation.ts`). Form 4797's lines are figured in its
   resolver, before Form 8582, so taking it needs Form 4797's rows 2 and 10
   and lines 7 to 18b to read Form 8582 at evaluation. Line 6 must then leave
   the passive Form 4797 amounts out of Schedule 1 line 4 and Form 1040 line
   7a (`magiGap.ts`), and the K-1 stage needs the Form 4797 amounts of each
   rental (`rentalRows.ts`). This changes how another form is evaluated.

B. **Rows past five on more copies.** Print rows 6 to 10 of each part on a
   second copy of pages 1 and 2, with the totals on the first copy, as Form
   4797 does ("use additional forms", `4797/copies.ts`). The page list for a
   later copy is one list per form, so Part IX's copies (page 3 only) and
   these copies need a change to `FormCopies`. FTB 3801 and the K-1 stage
   read `allocateLosses`, which stops at five Part VII rows.

C. **More forms for Part IX.** The instructions keep apart Schedules C, E and
   F, Form 8949 Parts I and II (28% rate and other losses), Forms 4684
   (Section B), 4797 and 4835 (`part-ix-activities-with-losses-reported-on-two::b01`).
   The engine puts a rental's own schedule and Form 4797's two parts on the
   form. A passive Schedule C or F business, a K-1's section 1231 item (box
   10) and passive capital losses are gaps before Form 8582 today; each would
   add an `OtherForm`.

## Second opinions

- **PolicyEngine-US 2.155.7 (commit edf32cac4b):** it does not model Form
  8582. Its README of above-the-line deductions lists section 469, but no
  variable applies the passive limit: rental and partnership losses are bare
  inputs that go straight to the section 461(l) limit
  (`limited_business_loss.py`). Nothing to compare for Parts I to IX.
- **Other projects:** the repository names no other reference implementation
  for this form.
- **Blind fill (13 cases):** no rule changed. Differences were blank against
  0 on empty lines, Part IX row order where the blind fill left a slot for a
  form with no loss, and the rounding in item 11.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, Part I, Parts II and III | stated rule (rules and tests from before this change) |
| Parts IV and V with Form 4797 | published example (part-iv-2::b01–b02); DECISIONS.md 8582-2 |
| Parts VI and VII | published example (Pub. 925 Terry; the Form 8949 example) |
| Part VIII | stated rule; the Form 8949 example's $870 |
| Part IX columns (a) to (e) and totals | published example (part-ix-2::b01), whole dollars (8582-1) |
| Part IX form lines and carried-loss form | own reading (items 1, 2) |
| Part IX copies | stated rule (b02) |
| Rows past five | unsupported: no rule (item 4) |
