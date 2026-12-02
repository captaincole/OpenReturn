# Form 8995 — open doubts

Each doubt has no conflicting text, so none is a decision (no `DECISIONS.md` row).

## Line 7 holds two parts in one stated amount

- The form face: "Qualified REIT dividends and qualified PTP (loss) carryforward from the prior year" (`irs-8995-face-2025::sec::face-page-1::b02`). Last year's line 17 "must be carried forward to next year" (`irs-8995-inst-2025::sec::line-17::b01`).
- The instructions add: "Include here the qualified portion of PTP (loss) carryforward allowed in calculating taxable income in the current year" (`irs-8995-inst-2025::sec::line-7::b01`).
- Default: one stated answer, `qbi.reit_ptp_loss_carryforward` (`facts/kinds/qbiCarryforward.ts`), holds both parts. The engine models no PTP: a PTP's K-1 items are a gap upstream (`passThrough/passiveActivity.ts`, `passThrough/routing.ts`). So in a return the engine computes, the second part is 0.
- Dollars: none on a modeled return.

## A stated amount of 0 or less

- The fact is a loss, stated as a positive amount (the box prints in parentheses).
- Default: 0 or a negative number gives a blank line 7, the same as no answer.
- Dollars: none, unless a person records a loss as a negative number. Cade's tool text should say "positive".

## A carryforward alone does not file the form

- Line 17's loss carries "regardless of whether the qualified PTP(s) that generated the loss is still in existence" (`irs-8995-inst-2025::sec::line-17::b01`).
- Default: the must-file rule stays `qbi/whichForm.ts`. With no QBI and no REIT dividends, Form 8995 does not file, and the loss waits for a year with REIT dividends or PTP income. The taxpayer states the same amount next year.
- Dollars: none for 2025: lines 8 and 9 would be 0.

## Absent answer means no carryforward

- The answer is optional (`tests/integration/optionalInputs/federal-8995.ts`): Cade records it only when last year's line 17 (or Form 8995-A line 40) held a loss.
- Dollars: a taxpayer who has a carryforward and does not say so gets a deduction 20% of the carryforward too large, up to line 6.

## Proposals for a discussion

- **Line 3, the prior-year business loss.** Line 3 still takes only a K-1's carried basis loss (`qbi/resolveInfo.ts`). Last year's line 16 has no fact, so line 3 stays `unsupported` for that case. The same answer feeds Schedule C (Form 8995-A) line 2, which another lane owns. Proposal: one stated answer next to `qbi.reit_ptp_loss_carryforward` (`qbi.business_loss_carryforward`, last year's Form 8995 line 16 or Schedule C (Form 8995-A) line 6), read by both forms in one change.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, line 1 rows, lines 2, 4, 5 | stated rule (earlier work) |
| Line 3 | stated rule; the prior-year line 16 case is a gap |
| Line 6 | stated rule (REIT dividends only; no PTP) |
| Line 7 | stated rule (stated answer, face and line-7 text) |
| Lines 8, 9, 17 | stated rule (form arithmetic) |
| Lines 10 to 16 | stated rule (earlier work) |

No published example with numbers covers lines 7, 8 or 17.
