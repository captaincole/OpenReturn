# Schedule E: open questions

Part IV (lines 38 and 39, REMIC residual interests) has rules since 2026-12-01. The
rows below are doubts with no conflicting text. Decisions are in `DECISIONS.md`.

## Part IV doubts

1. **The holder's loss limit.** Column (d) is "Taxable income (net loss) from
   Schedules Q, line 1b" (`irs-1040se-inst-2025::sec::part-iv-2::b01`). The statute
   limits a quarter's net loss to the holder's basis (see "For docs/law-findings.md").
   Default: the taxpayer states column (d) after that limit; the engine holds no basis.
   Changes dollars only for a holder whose loss is more than the basis.
2. **"Sch Q" on the dotted line.** "Enter 'Sch Q' on the dotted line to the left of
   this amount on Form 1040 ... line 15; and Form 6251, line 4, if applicable"
   (`irs-1040se-inst-2025::sec::part-iv-2::b02`). Neither catalog has a widget for
   it. Default: the amount prints; the words do not. No dollars.
3. **A REMIC held jointly on a separate return.** The fact names one owner, the
   taxpayer or the spouse. A spouse's REMIC is on a joint return only. A split of one
   interest between spouses on separate returns is not modeled. Changes dollars only
   for that case.
4. **Rounding of the floor.** With more than one REMIC, the floor is the sum of each
   column (c) rounded as its row would print. The instructions do not say. Changes at
   most $1 for each REMIC.
5. **Form 8082.** "If you are treating REMIC items on your tax return differently
   from the way the REMIC reported them on its return, you may have to file Form 8082"
   (`irs-1040se-inst-2025::sec::part-iv::b01`). The fact is the Schedule Q amounts
   as reported. Form 8082 does not read this fact. No dollars on Schedule E.
6. **Net operating loss.** Excess inclusions do not count in a net operating loss
   (section 860E(a)(3), `usc-26-2025::sec::s860e::a-3`). Form 172 already lists line
   39 as income its instructions do not sort, so a return with an NOL and a REMIC
   shows that gap.

## For docs/law-findings.md

- **Column (d) and the basis limit.** Schedule E: "(d) Taxable income (net loss) from
  Schedules Q, line 1b" (`irs-1040se-face-2025::sec::face-part-iv::b01`), with no word
  on basis. Section 860C(e)(2)(A) (`usc-26-2025::sec::s860c::e`): "The amount of the
  net loss of any REMIC taken into account by a holder ... with respect to any
  calendar quarter shall not exceed the adjusted basis of such holder's residual
  interest in such REMIC as of the close of such calendar quarter." The fact asks for
  the amount after the limit.

## Proposals for a discussion

- **More than one REMIC.** "If you are the holder of a residual interest in more than
  one REMIC, attach a continuation sheet using the same format as in Part IV"
  (`irs-1040se-inst-2025::sec::part-iv::b01`). Line 38 has one row. With two or more
  REMICs the engine makes the five columns of line 38 unsupported, because it writes no
  attached statement. Line 39, line 41, and the floor on Form 1040 line 15 and Form
  6251 line 4 still take every REMIC. Proposal: an attached-statement layer that prints
  a continuation sheet in a form's own layout. Several forms need the same thing
  (Form 8824 rows 13 and 14 in `docs/rule-decisions.md`).

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Line 38 columns (a)–(e), one REMIC | stated rule (copied from the Schedules Q) |
| Line 38, more than one REMIC | unsupported in that case (continuation sheet) |
| Line 39 | stated rule (face-part-iv::b01, part-iv-2::b01) |
| Line 41 with line 39 | stated rule (the form's arithmetic) |
| Form 1040 line 15 floor | stated rule, decision schedule-e-1 |
| Form 6251 line 4 floor | stated rule (irs-6251-inst-2025 special rule) |

No published example with numbers exists for Part IV in the corpus (searched
"REMIC", "excess inclusion", "Schedule Q" in the Schedule E, Form 6251, Form 1040
instructions and Pub. 550).
