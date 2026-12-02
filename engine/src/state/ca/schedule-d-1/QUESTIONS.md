# Schedule D-1: doubts and defaults

Each item says where the form and its instructions do not settle a rule, the
default the engine applies, and whether the default can change a dollar amount.
Schedule D-1 is federal Form 4797 with California amounts, so the doubts of
`federal/4797/QUESTIONS.md` hold here too (more than one property per part,
Part IV statements, line 11 at 0, abandonments).

## Two texts conflict

Each is decided by the author and waits for a person's review: a `DECISION`
comment in the code and a row in `docs/rule-decisions.md` (section "Decided by
the author, waiting for a person's review").

1. **Line 30b, farmland held 10 years or longer (A1).** "Enter 100% of line 30a
   on line 30b if your property was held for 10 years or longer"
   (ca-540-sched-d1-inst-2025::sec::irc-section-1252-property::b01). The same
   block: ordinary income on farmland "held more than one year but less than 10
   years". Decided (`lines.ts`): the federal percentage, and no line 30 from the
   10th year. Changes dollars: yes.

2. **Part IV column (a): which property (A2).** The bullets in part-iv::b01
   ("not used predominantly in your trade or business at any time", "ceased to
   be qualified property before the close of the second taxable year") read
   against the form's heading, "When Business Use Drops to 50% or Less", and
   purpose item 6 (a-purpose::b03). Decided (`facts/kinds/section179Recapture.ts`):
   the heading and federal Form 4797, business use fell to 50% or less this year.
   Changes dollars: yes, the whole recapture.

3. **Line 37 years (A3).** Column (b): "from the year it was placed in service to
   the current year" (part-iv::b02); federal line 34, "up to (but not including)
   the current year". Decided (same file): through 2024 for column (b), through
   2025 for column (a), as federal. Changes dollars: yes, one year of
   depreciation on the listed property.

## Should we do this now

4. **California amounts default to the federal ones.** Done. A sale or recapture
   fact holds a California field only when the amount differs (as
   `depreciation.ts` does); an absent field is the federal amount. Changes
   dollars: yes, if a difference is not stated.

5. **Line 29a and 29d periods.** Done. California counts additional depreciation
   after 1976 and from 1971 through 1976 (irc-section-1250-property::b01);
   federal after 1975 and from 1970 through 1975. For property acquired in 1977
   or later the federal amounts serve; before 1977, or with a different
   California depreciation, the sale must state the California amounts, else the
   schedule is a gap. A California additional depreciation of 0 is straight
   line: lines 29a–29e are blank and 29g is 0. Changes dollars: no (a gap).

6. **R&TC 18171 and the section 1250(b) modifications** (irc-section-1250-property::b01).
   Not now: the corpus has no R&TC text, and only old property is affected. The
   engine applies the federal rules with the stated California amounts. Changes
   dollars: possibly, for old property.

7. **Who files.** Done. "Complete and attach this form ... only if your
   California gains or losses ... are different" (a-purpose::b01). The schedule
   files when a fact states a California amount that differs, and line 18b, the
   section 1231 gain to Schedule D, or a Part IV recapture differs from federal
   Form 4797 (or cannot be compared yet). A different basis that changes no gain
   files nothing. Changes dollars: no.

8. **Line 8, California nonrecaptured losses.** Done. The California answer when
   stated, else the federal answer; when both are missing and line 7 is a gain,
   the schedule asks for the federal answer. Changes dollars: yes, if the
   California amount differs and is not stated.

9. **Lines 4, 5, 15, 16.** Done (2026-12-01). Lines 4, 10 and 15 take each
   FTB 3805E that files this year, figured from the facts with California's
   amounts (`received.ts`), routed as federal Form 6252 routes (the line
   instructions say the same: `ca-3805e-inst-2025::sec::line-26-and-line-37::b01`).
   FTB 3805E reads Schedule D (540), which reads this schedule, so this
   schedule cannot read FTB 3805E's resolver. Lines 5 and 16 take federal
   Form 8824 "using California amounts" (`b-special-rules::b01`): Form 8824's
   own arithmetic on each business exchange with the California basis and
   recapture of its FTB 3840 fact. Example (`kwamesa`): federal Form 4797
   line 5 $23,000, Schedule D-1 line 5 $21,000. Changes dollars: yes, that is
   the point.
   **Lines 3, 14, 18a.** Blank by rule. Only Form 4684 Section B has lines
   39, 31, 38a and 35 (b)(ii), and no fact holds a business or
   income-producing casualty (the casualty fact is Section A). If federal
   Form 4797 ever holds such an amount, its line 7 or 17 holds more than the
   parts this schedule takes, and lines 3, 14 and 7–21 are a gap
   (`lines.ts federalHasUntakenPart`). Changes dollars: no.

10. **A passive loss.** Not now: it needs a change to FTB 3801 (see "Proposals
    for a discussion"). "Get form FTB 3801 ... to see how much of the loss is
    allowed before entering it on Schedule D-1" (b-special-rules::b07). A loss on
    line 2 or 10 while FTB 3801 files makes lines 7–21 a gap. A federal summary
    gap (a K-1 section 1231 item, Form 8582 with a loss) is a gap here too,
    because line 19 copies the federal line. Changes dollars: no (a gap).

11. **Line 38 destination.** Done for a Schedule C business; not now for the
    others, because Schedule CA has no line rule yet that takes a farm or rental
    recapture difference. "Enter on the line for reporting the type of business
    income that resulted in the recapture" (part-iv::b03). A recapture that names
    a Schedule C business on the return goes to Schedule CA line 3; any other
    makes that column's line 38 a gap, and Schedule CA line 3 a gap when its
    amounts differ. A passive business's recapture is not sent through FTB 3801.
    Changes dollars: no for the figured cases.

12. **Schedule D (540) line 1 row.** Done. The form says to enter the gain on
    line 1 and names no columns. One row, "Schedule D-1, net section 1231 gain",
    with the gain in column (e) and columns (b) to (d) blank. With no California
    difference Schedule D-1 does not file, and the row carries the same gain as
    federal Schedule D line 11 when Schedule D (540) files for another reason.
    Changes dollars: no.

13. **Lines 19–21 when a line is blank.** Done. A blank line 19 or 20 counts as
    0 (no ordinary gain or loss). Changes dollars: no.

14. **Form 540NR and Schedule CA (540NR).** Not now: the engine's Form 540NR has
    no rules. Schedule D-1 files only on Form 540. Changes dollars: no.

15. **Copies.** Done. "If you have more than 4 transactions to report, use
    additional forms" (part-iii::b01). Lines 2 and 10 have three rows. Copy n
    holds rows 3n to 3n + 2 of lines 2 and 10 and columns 4n to 4n + 3 of Part
    III; the totals print on the first copy only. Part IV has one column per
    kind (section 179, section 280F) and adds every property's recapture, as
    federal Form 4797 does. Changes dollars: no.

16. **Depreciation on property bought and sold in the same year.** Not now: the
    sale fact's depreciation is the taxpayer's stated record, and federal Form
    4797 reads the same fact, so a check belongs on the fact kind for both forms.
    Property "placed in service and disposed of in the same year" takes no
    depreciation (irs-pub-946-2025::sec::excepted-property::b01); the made-up
    taxpayers `tylin` and `beslan` follow it. Changes dollars: no.

17. **Line 15, which old sales (schedule-d-1-1).** Decided by the author:
    the line 15 date (June 7, 1984), not FTB 3805E's (January 1, 1985).
    See `DECISIONS.md`. Changes dollars: no for any sale after 1984.

18. **The like-kind exchange description.** "Write 'Like-Kind Exchange from
    Form 8824' as the property description, and enter the gain or loss, if
    any ... on line 5 or line 16" (`b-special-rules::b01`). Lines 5 and 16
    have no description box on the 2025 form. Default: the amount only, and
    blank when no gain or loss is recognized (the printed-zero rule). The
    "Related Party Like-Kind Exchange" note in the top margin has no box
    either. Changes dollars: no.

19. **The California recapture of an exchange.** Form 8824 line 21 with
    California amounts needs the California depreciation of the property
    given up. A new optional answer on the FTB 3840 fact,
    `givenUp.californiaRecapture` (`facts/kinds/caLikeKindExchange.ts`), holds
    it. Absent: the federal recapture, unless the California basis differs
    and the federal fact has recapture. Then lines 5, 7–12 and 15–21 wait, and
    the schedule asks for the FTB 3840 fact again. Changes dollars: no (a wait).

20. **Line 4 holding period before 1988.** "More than one year (more than six
    months if acquired before January 1, 1988)" (`line-26-and-line-37::b01`).
    Default: more than one year for every sale, as federal Form 6252 does.
    Only an installment sale made in 1987 or before can differ. Changes
    dollars: no in practice (the split between lines 4 and 10).

21. **Who files, with lines 4, 5, 15 and 16.** Done. An installment sale whose
    FTB 3805E amounts differ (`3805e/lines.ts californiaAmountsDiffer`) or a
    business exchange whose FTB 3840 fact states a different basis or a
    recapture counts like a sale with California amounts: the schedule files
    when a line it sends on differs from federal Form 4797. Changes dollars: no.

22. **Remaining section 1252 recapture on old farmland.** Not now: the
    installment sale fact's `remainingRecapture` is a stated amount, read by
    federal Form 6252 too, so a check belongs on the shared fact kind. "Skip
    line 27 if you dispose of such farmland during the 10th or later year after
    you acquired it" (`irs-4797-inst-2025::sec::line-27::b01`); the engine does
    not check a stated recapture against that date. The `kwamesa` orchard was
    moved to a 2017 purchase (7th year) so its $6,000 can arise. Changes
    dollars: no, if the stated amount is right.

## Pattern change

None. Before: a California form that mirrors a federal form already called the
federal line functions (FTB 3885A calls Form 4562's). After: Schedule D-1 does
the same with Form 4797's, on a sale whose amounts are swapped for the
California ones (`california.ts`).

## Second opinions

- Blind fill (14 cases, `.scratch/blind/`, not committed): no dollar
  difference with the engine. 15 lines differ only as blank against 0. The
  blind fill printed 0 where the engine leaves a line blank: lines 6, 7 and 11
  when Part III's line 35 is 0 (cases 3 and 4; line 6 in case 14), and lines
  13, 17, 18b and 20
  when a Part III column has no recapture (cases 7, 8). The blind fill made the
  same choice as the engine on items 1, 2, 3 and 5.
- PolicyEngine-US 2.153.8 (commit b3edc044, 2026-11-23; sparse checkout of
  `gov/irs` and `gov/states/ca` variables and parameters): it does not model
  Form 4797 or Schedule D-1. The Form 4797 gain is a bare input
  (`other_net_gain_gross_income` reads `other_net_gain_person`), with no
  section 1231 lookback, no section 1245, 1250 or 1252 recapture and no Part IV.
  California's subtractions and additions name no Schedule D-1 or depreciation
  difference (`parameters/gov/states/ca/tax/income/agi/subtractions.yaml`,
  `variables/gov/states/ca/tax/income/ca_additions.py`); a difference could
  enter only as the bare inputs `ca_other_subtractions` or `ca_other_additions`.
  Nothing to compare.
- IRS Direct File: federal only, and it does not support Form 4797 or
  California. The repo names no checkout of its tax logic (issue #140). Not
  compared. The repo names no other reference implementation for this form.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header | stated rule |
| Lines 1a–1c | stated rule (federal arithmetic) |
| Lines 2, 6–13, 17, 18b (Parts I and II) | published example with numbers (federal examples, California amounts equal) |
| Lines 19–21b | stated rule |
| Lines 22–28b, 31a–32b (Part III) | published example with numbers (Pub. 544 truck); California amounts own reading |
| Lines 29a–29g | stated rule; California periods own reading (item 5) |
| Lines 30a–30c | published example (Pub. 225 logic) and a decision (item 1) |
| Lines 33–35 | published example with numbers |
| Lines 36–38 | published example with numbers (Pub. 946) |
| Lines 4, 15 (FTB 3805E) and line 10 FTB 3805E rows | stated rule (FTB 3805E line instructions); amounts from Form 6252 arithmetic tested with its published examples |
| Lines 5, 16 (Form 8824, California amounts) | stated rule; amounts from Form 8824 arithmetic tested with its published examples; California recapture own reading (item 19) |
| Lines 3, 14, 18a | stated rule (blank: no Form 4684 Section B in the engine), gap guard own reading |
| Line 29f | stated rule (corporations only: blank) |

The Schedule D-1 instructions print no numeric example for lines 3–5 and
14–16. `tests/unit/state/ca/schedule-d-1/received.test.ts` checks them on the
`kwamesa` return and its variants.

## Proposals for a discussion

- **FTB 3801 and Schedule D-1.** A passive activity's Schedule D-1 gain should
  also reach FTB 3801 to free other passive losses (b-special-rules::b07). The
  change would add a Schedule D-1 amount to FTB 3801's worksheets, as Form 8582
  would need for Form 4797. Not made here: it changes how FTB 3801 is evaluated.
- **Form 4684 Section B with California amounts (lines 3, 14, 18a).** A
  branch in progress (`fields-4684`) adds Form 4684 Section B and sends its
  amounts to federal Form 4797 lines 3, 14 and 18a. Once it merges, this
  schedule should pass the same casualty amounts to `form4797Lines` in
  `resolveInfo.ts` (California amounts equal federal until a fact states one)
  and bind lines 3, 14 and 18a to `lines.line3`, `line14`, `line18a`. Until
  then, the gap guard (item 9) keeps a federal casualty amount from being
  dropped here.
- **The attached California Form 8824 and Form 4684.** "Complete and attach
  federal Form 8824 ... using California amounts" (`b-special-rules::b01`), and
  the same for Form 4684. The engine figures the California amounts but prints
  no second copy of a federal form with them. It would be a new kind of copy
  (a federal form filled from a state's amounts).
