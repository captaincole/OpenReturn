# Schedule E: open questions

Part IV (lines 38 and 39, REMIC residual interests) has rules since 2026-12-01.
Decisions are in `DECISIONS.md`.

## Two texts conflict

1. **The excess inclusion as a floor on taxable income.** Form 1040 line 15 says
   "Subtract line 14 from line 11b. If zero or less, enter -0-"
   (`irs-1040-face-2025::sec::face-page-2::b01`). Schedule E's instructions say "If the
   amount in column (c) is larger than your taxable income would otherwise be, enter
   the amount from column (c) on Form 1040 ... line 15"
   (`irs-1040se-inst-2025::sec::part-iv-2::b01`). Decided: decision schedule-e-1, the
   DECISION comment above `line15` in `federal/1040/adjustmentsAndDeductions.ts`.
2. **Column (d) and the basis limit (for docs/law-findings.md).** Schedule E: "(d)
   Taxable income (net loss) from Schedules Q, line 1b"
   (`irs-1040se-face-2025::sec::face-part-iv::b01`), with no word on basis. Section
   860C(e)(2)(A) (`usc-26-2025::sec::s860c::e`): "The amount of the net loss of any
   REMIC taken into account by a holder ... with respect to any calendar quarter shall
   not exceed the adjusted basis of such holder's residual interest in such REMIC as of
   the close of such calendar quarter." The form's text decides: the taxpayer states
   column (d) after that limit, and the engine holds no basis. Changes dollars only for
   a holder whose loss is more than the basis. A person decides whether the statute
   overrides the form here.

## Should we do this now

1. **"Sch Q" on the dotted line.** "Enter 'Sch Q' on the dotted line to the left of
   this amount on Form 1040 ... line 15; and Form 6251, line 4, if applicable"
   (`irs-1040se-inst-2025::sec::part-iv-2::b02`). Not now: neither catalog has a
   widget for it, so the amount prints and the words do not. No dollars.
2. **A REMIC held jointly on a separate return.** The fact names one owner, the
   taxpayer or the spouse, and a spouse's REMIC is on a joint return only. Not now: a
   split of one interest between spouses on separate returns is rare, and changes
   dollars only for that case.
3. **Rounding of the floor.** With more than one REMIC, the floor is the sum of each
   column (c) rounded as its row would print. Done this way; the instructions do not
   say. Changes at most $1 for each REMIC.
4. **Form 8082.** "If you are treating REMIC items on your tax return differently from
   the way the REMIC reported them on its return, you may have to file Form 8082"
   (`irs-1040se-inst-2025::sec::part-iv::b01`). Not now: the fact is the Schedule Q
   amounts as reported, and Form 8082 does not read it. No dollars on Schedule E.
5. **Net operating loss.** Excess inclusions do not count in a net operating loss
   (section 860E(a)(3), `usc-26-2025::sec::s860e::a-3`). Not now: Form 172 already
   lists line 39 as income its instructions do not sort, so a return with an NOL and a
   REMIC shows that gap.

## Pattern change

1. **More than one REMIC.** Before: line 38 has one row; with two or more REMICs its
   five columns are unsupported, because the instructions ask for "a continuation sheet
   using the same format as in Part IV" (`irs-1040se-inst-2025::sec::part-iv::b01`) and
   the engine writes no attached statement; line 39, line 41 and the floors on Form 1040
   line 15 and Form 6251 line 4 still take every REMIC. After: an attached-statement
   layer prints a continuation sheet in a form's own layout, which several forms need
   (Form 8824 rows 13 and 14 in `docs/rule-decisions.md`).

## Proposals for a discussion

- The attached-statement layer of "Pattern change" item 1.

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
