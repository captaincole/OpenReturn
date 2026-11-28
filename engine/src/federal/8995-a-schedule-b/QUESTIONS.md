# Schedule B (Form 8995-A): open questions

Schedule B reports a choice to aggregate trades or businesses into one for the
W-2 wage and UBIA limits. The taxpayer states the aggregation
(`facts/kinds/qbiAggregation.ts`): the businesses, the description, the
factors met, the ownership requirement, and whether it changed from last year.
The unit tests use 26 CFR 1.199A-1(d)(4)(viii), Example 8, for the totals.

## Doubts

1. **Line 1's text.** The line asks for a description and "an explanation of
   the factors met" (irs-8995a-schb-face-2025::sec::face-page-1::b01). Default:
   the stated description, then a sentence that names the stated factors,
   then the ownership requirement, wrapped into the three rows at about 110
   characters a row. Dollars: none.
2. **The requirements** (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b13):
   two or more businesses on the return, no SSTB, at least two factors, and
   common ownership with the same tax year. A stated aggregation that breaks
   one makes lines 3 and 4 a gap with the reason. Dollars: none.
3. **More than one aggregation.** "Complete and attach as many Schedules B as
   needed." The engine fills one copy of a form, so a second aggregation makes
   every field a gap. Dollars: yes.
4. **More than three businesses in one aggregation.** Line 3 has three rows
   and the instructions give no continuation rule. Default: a gap.
5. **An RPE's aggregations.** A K-1 whose entity aggregates must be attached
   (::b14). No K-1 fact says so; not modeled.

## Proposals for a discussion

- **The aggregated column on Form 8995-A.** The instructions put the
  aggregation in one Part I column: the name "Aggregation 1", the box under
  line 1(c) checked, line 1(d) blank (::line-1::b01), and the Schedule B line 4
  totals on lines 2, 4 and 7 (::line-4::b01). Form 8995-A, Schedule C (Form
  8995-A) and the Form 461 hold all work business by business today
  (`partIBusinesses`, `qbiOf`). Today a business in an aggregation is a named
  gap on Form 8995-A line 2 and on its box 1(c). Proposal: Part I builds its
  columns from the QBI businesses with each aggregation folded into one
  entry, whose QBI is the sum of its members' QBI, and Schedule C (Form
  8995-A) nets that entry as one row. That changes how Form 8995-A builds its
  columns, so it waits for a discussion.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, aggregation number | stated rule |
| Line 1 rows | own reading (the text the engine writes) |
| Line 2 rows | stated rule |
| Line 3 rows (name, TIN, QBI, W-2 wages, UBIA) | stated rule |
| Line 4 totals | published example with numbers (Example 8) |
| The effect on Form 8995-A | unsupported (named gap, proposal above) |
