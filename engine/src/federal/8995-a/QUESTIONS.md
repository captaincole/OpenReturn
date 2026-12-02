# Form 8995-A: open doubts

Each doubt below has no conflicting official text. The engine applies the default named, and none changes a dollar amount unless the entry says so.

## Line 29 has no instruction of its own

- Source: the 2025 Form 8995-A instructions have no section for line 29. The form face prints "Qualified REIT dividends and PTP (loss) carryforward from prior years" (`irs-8995a-face-2025::sec::face-part-iv::b01`).
- Default: the line takes the stated fact `qbi.reit_ptp_loss_carryforward`. Its meaning comes from the matching Form 8995 line 7: "Include here the qualified portion of PTP (loss) carryforward allowed in calculating taxable income in the current year" (`irs-8995-inst-2025::sec::line-7::b01`), and last year's Form 8995-A line 40 or Form 8995 line 17.
- Dollars: none. The fact is one amount that the taxpayer states.

## Line 29 is optional

- Source: no rule says who must answer it. Most filers have no REIT/PTP loss from an earlier year.
- Default: the engine does not ask for it. Without the fact, line 29 is blank and line 30 is line 28 (`engine/tests/integration/optionalInputs/federal-8995-a.ts`).
- Dollars: yes, for a filer with a carryforward who does not state it: line 31 is 20% of the carryforward too high, up to 20% of line 28.

## Lines 29 and 40 print in parentheses

- Source: the form prints both boxes as "( )". Line 28 is signed: "If the net amount is a loss, enter as a negative number" (`irs-8995a-inst-2025::sec::line-28::b01`).
- Default: lines 29 and 40 hold the loss as a positive amount. Line 30 is line 28 less line 29, at least 0. Line 40 is line 29 less line 28, at least 0.
- Dollars: none. The rule before this change added line 29 to line 28, but line 29 was never filled.

## Line 40 with no REIT/PTP amounts

- Source: "Combine lines 28 and 29. If zero or greater, enter -0-" (`irs-8995a-face-2025::sec::face-part-iv::b02`).
- Default: line 40 is blank when lines 28 and 29 are both blank (the printed-zero rule in `money.ts`). It is 0 when either line holds an amount and they combine to 0 or more.
- Dollars: none. Line 40 feeds no other line this year.

## Line 40 with a K-1 whose section 199A dividends are not known

- Source: line 28 is unsupported for such a K-1 (`qualifiedReitDividendsGap`).
- Default: line 40 is unsupported with the same reason, because the loss carried depends on line 28.
- Dollars: none this year.

## The name line on a joint return

- Source: "Name(s) shown on return" (`irs-8995a-face-2025::sec::face-header::b01`). The instructions give no format.
- Default: "First Last and First Last" on a joint return, the filer alone otherwise. Form 8995 prints the same text.
- Dollars: none.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Name(s) shown on return | stated rule (the form's header) |
| Line 29, REIT/PTP carryforward | stated rule; the amount is a stated answer |
| Line 30, the combined amount (changed sign of line 29) | stated rule (the form's arithmetic) |
| Line 40, the loss carried forward | stated rule (the form's arithmetic) |
| No published example with numbers exists for lines 29, 30 or 40 | limit tests only |
