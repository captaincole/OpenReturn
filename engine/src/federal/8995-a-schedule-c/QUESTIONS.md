# Schedule C (Form 8995-A): open questions

Doubts where the form and its instructions do not settle a rule. None has two official texts that change dollars, so this form has no `DECISIONS.md` row.

## Two texts conflict

3. **Line 2 or a row of line 1?** Line 2's text puts "the QBI portion of losses or deductions suspended ... that are included in taxable income in the current year" on line 2 (`line-2::b01`). The QBI Loss Tracking Worksheet says the same loss is included "as a loss from a separate trade or business" (`irs-8995a-inst-2025::sec::prior-year-suspended-losses-allowed-in-2020-and::b04`), and `determining-your-qbi-deduction::b19` calls it "a qualified net loss carryforward from a separate trade or business". Default: line 2, the line whose own instruction names it. Changes dollars: no. Line 3 adds a negative row and line 2 alike. No `DECISIONS.md` row: the choice changes no dollars.

## Should we do this now

Each item below is done: the engine follows the default it names.

### Line 2: what it holds

1. **The carryforward is a stated answer, optional.** Text: "This includes the amount reported in the prior year on Schedule C (Form 8995-A), line 6, or if the simplified worksheet was previously used, Form 8995, line 16" (`irs-8995a-inst-2025::sec::line-2::b01`). No document reports it. The taxpayer states it as `qbi.prior_year_loss_carryforward`. Default: absent means none, as for the capital loss carryover. The engine does not ask for it on every Form 8995-A return. Changes dollars: yes, when a taxpayer has a carryforward and does not state it.
2. **A stated 0 and no fact are the same.** Line 2 is blank in both cases, and the schedule does not file for it. Changes dollars: no.
4. **A K-1's carried qualified loss goes on line 2 whole, a specified service business's too.** Text: "Any qualified loss or deduction from an SSTB allowed in calculating taxable income isn't included on the Schedule A (Form 8995-A) as the applicable percentage was previously determined" (`determining-your-qbi-deduction::b19`). The holding's `carriedQualifiedBusinessLoss` is already the qualified part. Changes dollars: no for the engine today. When such a business is in the phase-in range now, Schedule A (Form 8995-A) line 2 is a gap for it, so line 2 here is a gap too (`SSTB_CARRIED_LOSS_GAP`).
5. **A K-1 whose QBI is a gap makes line 2 a gap.** Some K-1 gaps hide a carried part (a passive or at-risk carryover, a loss the limits cannot route). Others do not (a trust, a statement with no QBI amount). Default: every K-1 gap is line 2's gap, and every line that adds line 2 shows it. Form 8995-A already shows that K-1's column as a gap. Changes dollars: no; it turns a figure into a gap.

### Who files

6. **The schedule files for a carryforward alone.** Text: "If any of your trades, businesses, or aggregations have a qualified business loss for the current year or you have a qualified business net loss carryforward from prior years, you must complete Schedule C (Form 8995-A)" (`schedule-c-form-8995-a-loss-netting-and::b01`). The resolver adds the stated amount and a K-1's carried qualified loss to the triggers. The schedule attaches to Form 8995-A only. Changes dollars: yes, it lowers the deduction, by rule.
7. **An explicit decision that the schedule does not file still wins.** Form 8995-A line 2 then takes each row's QBI whole and leaves out a stated carryforward. A K-1 with a carried loss is a gap there (`PRIOR_YEAR_QBI_LOSS_GAP`). Changes dollars: yes, but only against the instructions; no scenario does it.

### More than three businesses

9. **A fourth business has no printed row.** The face says "If you have more than three trades, businesses, or aggregations, complete and attach as many Schedules C as needed." Lines 3 to 6 and column (b) count every business, so the dollars are right; rows past the third print on no copy. Not now: Form 8995-A has three columns and no copies either, and the two must repeat together (issue #174, forms that repeat).

### Follow-ups outside this form

8. **Form 8995 line 3 reads the stated carryforward too (done).** Below the threshold Form 8995 figures the deduction, and its line 3 takes the same amount (`irs-8995-inst-2025::sec::line-3::b01`; `irs-8995a-inst-2025::sec::line-6::b01`: "must be reported in the next tax year on Schedule C (Form 8995-A), line 2, or Form 8995, line 3"). `federal/8995/bindings.ts` line3 adds the stated amount and the K-1 parts with this form's `carryforwardFromPriorYears`. With neither, line 3 is blank (absent means none), where it was a gap; line 4 does not change. Example: QBI 40,000 and a stated 24,000 give line 4 16,000 and line 5 3,200, not 8,000.

## Pattern change

Before: a rental's suspended loss allowed this year has no QBI part on any fact, so line 2 is a gap for it. After: the rental fact states the QBI part, and line 2 takes that share of what Form 8582 allows (the proposal below).

## Proposals for a discussion

- **The QBI part of a rental's suspended loss.** A QBI rental with a loss that Form 8582 suspended in an earlier year makes line 2 a gap (`RENTAL_CARRIED_LOSS_GAP`). The QBI part of what Form 8582 allows this year comes from the QBI Loss Tracking Worksheet (`irs-8995a-inst-2025::sec::specific-instructions-2::b01`, `::b02`): each year's suspended loss split between QBI and non-QBI, then FIFO. Proposal: a stated answer on the rental fact, "the QBI part of the suspended loss", as a fixed percentage of `priorYearUnallowedLoss` (the worksheet's column B), like `carriedQualifiedBusinessLoss` on a K-1 holding. Line 2 would take that percentage of the loss Form 8582 allows. This changes how Schedule E, Form 8582 and the QBI layer share a fact, so a person should decide it.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, line 1 names | stated rule |
| Line 1 column (a) | stated rule (scenarios tcb-us-005, edarra, ivara) |
| Line 1 columns (b), (c) | stated rule; the running-total rounding is own reading |
| Line 2, stated part | stated rule (ivara) |
| Line 2, K-1 carried part | stated rule (unit test on gareth) |
| Line 2, rental suspended part | unsupported (proposal above) |
| Lines 3 to 6 | stated rule; no published example with numbers |
