# Form 8582 questions

Doubts the form and its instructions do not settle, with the default the
engine applies. Each item is under one of three headings: two texts that
conflict (decided, with a row in DECISIONS.md), work to do now or later, and
a change to how the engine works.

## Two texts conflict

1. **Part IX row rounding (found by the blind fill).** The instructions'
   example keeps cents ($782.50 and $2,347.50, `part-ix-2::b01`); the Form
   1040 instructions round each amount to whole dollars. The blind fill
   rounded each column (d) row half up ($783 and $2,348), so its rows total
   $3,131 against Part VII's $3,130. The engine gives the last row the
   remainder ($2,347, allowed $653), so the forms take the same allowed loss
   as Part VIII. DECISIONS.md 8582-1.

2. **A rental's Form 4797 Part I and Part II amounts in Parts IV and V.**
   Part IV's rule nets amounts on one form (`part-iv-2::b02`); Part IX keeps
   Form 4797 Parts I and II apart. The engine keeps them apart in every part.
   DECISIONS.md 8582-2.

3. **Law finding: separately identified deductions.** The regulation lists
   deductions "(A) Arise in a rental real estate activity ... in taxable years
   in which the taxpayer actively participates" among those identified
   separately (`cfr-26-2025::sec::s1.469-1t::f-2-iii-A`), as Publication 925
   does (`irs-pub-925-2025::sec::a-b-c-total::b03`). The form's instructions
   use Part VIII for a Schedule E activity "even if part of the loss is a
   current year Schedule E loss and part of it is a prior-year unallowed
   Schedule E loss" (`irs-8582-inst-2025::sec::part-viii-allowed-losses::b01`).
   The engine follows the instructions (DECISIONS.md 8582-3). For
   `docs/law-findings.md`.

## Should we do this now

4. **Which form holds a carried loss in Part IX.** Line 1a takes "the net loss
   plus any prior-year unallowed loss from the activity that's reported on the
   same form" (`irs-8582-inst-2025::sec::part-ix-activities-with-losses-reported-on-two::b02`).
   The rental fact holds one carried loss, with no form. Default: the
   activity's own schedule (Schedule E), where a rental's carried loss is
   normally deducted. Changes dollars: yes, the split between Schedule E line
   22 and Form 4797, not the total allowed. Not now: a carried loss by form
   is a new answer on the rental fact, worth adding when a taxpayer has one.

5. **Part VII's "form or schedule" for a Part IX activity.** Part VII asks for
   "the form or schedule and line number on which the loss will be reported"
   (`part-vii-allocation-of-unallowed-losses::b01`). Such an activity reports
   on two or more. Done: "See Part IX"; Part IX names each line. Parts VI
   and VIII print the one line when one form holds the loss ("Form 4797, line
   2" for a loss only on Form 4797). Changes dollars: no.

6. **Part IX ratios.** Column (c) has no printed decimal places; its total
   prints "1.00". Done: five places, as Parts VI and VII print them, the last
   form taking the remainder so the ratios total 1.00000. A form with 0 in
   column (b) prints 0.00000. Changes dollars: no.

7. **The printed ratio or the exact one (found by the blind fill).** Parts
   VII and IX multiply "each ratio in column (b)" or "each ratio in column
   (c)" by the amount shared (`part-vii-allocation-of-unallowed-losses::b02`,
   `part-ix-activities-with-losses-reported-on-two::b04`). Done: the printed
   five-place ratio, as the text names it; the last row takes the remainder.
   The exact ratio gives the same total and can move a dollar or two between
   rows on a large loss: one third of a $500,000 unallowed loss is $166,665
   with 0.33333, $166,667 exact.

8. **The copy count.** One copy of Part IX for each activity
   (`part-ix-activities-with-losses-reported-on-two::b02`). Done: the count
   reads the facts (Schedule E line 21 is `line21Amount`), with line 9 as 0.
   With a Part IV loss, Part II needs line 6, which is a gap with a Form 4797
   amount, so the count is one. Changes dollars: no.

9. **A sale whose activity is not answered.** Form 4797 asks for the
   activity of each sale; until then its amount is on no Form 8582 row.
   Done: Form 8582 does not wait on it; Form 4797 lists the answer. Changes
   dollars: no once answered.

10. **Schedule 1 line 10 with a Form 4797 gap (found with mierin).** While
    Form 4797 lines 7 to 18b are a gap (a loss on line 2 or 10 while Form 8582
    files), Schedule 1 line 4 is a gap. Line 10 added it as 0: in mierin it
    printed $785 and AGI $142,785. Done: line 10 is now the same gap
    (`schedule-1/bindings.ts`), so Form 1040 line 9 and AGI wait. No locked
    value of another scenario changed.

11. **A K-1 next to a rental that sold property.** The K-1 stage builds the
    rentals' rows from the facts before Form 4797 is figured
    (`rentalRows.ts`). With a Form 4797 sale of a rental, it cannot know the
    rows, so a losing passive partnership K-1 is a gap ("the return's other
    passive activities are not known"). Not now: it needs Proposal A.

## Pattern change: proposals for a discussion

A. **Form 4797 takes the allowed loss.** Before: Form 4797 lines 7 to 18b,
   and Schedule 1 lines 4 and 10, are a gap while a passive rental's loss is
   on line 2 or 10. After: "Enter any allowed losses for Form 4797 ... on the
   appropriate line ... enter 'PAL' to the left of the entry space"
   (`how-to-report-allowed-losses::b05`), with the amount from Part VIII or IX
   (`allocation.ts`). Form 4797's lines are figured in its resolver, before
   Form 8582, so taking it needs Form 4797's rows 2 and 10 and lines 7 to 18b
   to read Form 8582 at evaluation. Line 6 must then leave the passive Form
   4797 amounts out of Schedule 1 line 4 and Form 1040 line 7a (`magiGap.ts`),
   and the K-1 stage needs the Form 4797 amounts of each rental
   (`rentalRows.ts`). This changes how another form is evaluated.

B. **Rows past five on more copies.** Before: every amount of the form is a
   named gap when Part IV or V holds more than five rows, and Parts VI to IX
   when Part VII does; the instructions give no rule for more rows. After:
   rows 6 to 10 of each part print on a second copy of pages 1 and 2, with the
   totals on the first copy, as Form 4797 does ("use additional forms",
   `4797/copies.ts`). The page list for a later copy is one list per form, so
   Part IX's copies (page 3 only) and these copies need a change to
   `FormCopies`. FTB 3801 and the K-1 stage read `allocateLosses`, which
   stops at five Part VII rows.

C. **More forms for Part IX.** Before: the engine puts a rental's own schedule
   and Form 4797's two parts on the form; a passive Schedule C or F business,
   a K-1's section 1231 item (box 10) and passive capital losses are gaps
   before Form 8582. After: each becomes an `OtherForm`, as the instructions
   keep apart Schedules C, E and F, Form 8949 Parts I and II (28% rate and
   other losses), Forms 4684 (Section B), 4797 and 4835
   (`part-ix-activities-with-losses-reported-on-two::b01`).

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
  form with no loss, and the rounding in item 1.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, Part I, Parts II and III | stated rule (rules and tests from before this change) |
| Parts IV and V with Form 4797 | published example (part-iv-2::b01–b02); DECISIONS.md 8582-2 |
| Parts VI and VII | published example (Pub. 925 Terry; the Form 8949 example) |
| Part VIII | stated rule; the Form 8949 example's $870 |
| Part IX columns (a) to (e) and totals | published example (part-ix-2::b01), whole dollars (8582-1) |
| Part IX form lines and carried-loss form | own reading (items 4, 5) |
| Part IX copies | stated rule (b02) |
| Rows past five | a named gap: no rule (Proposal B) |
