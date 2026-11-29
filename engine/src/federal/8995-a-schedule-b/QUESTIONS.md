# Schedule B (Form 8995-A): open questions

Schedule B reports a choice to aggregate trades or businesses into one for the
W-2 wage and UBIA limits. The taxpayer states the aggregation
(`facts/kinds/qbiAggregation.ts`): the businesses, the description, the
factors met, the ownership requirement, and whether it changed from last year.
The unit tests use 26 CFR 1.199A-1(d)(4)(viii), Example 8, for the totals.

## Two texts conflict

None. No item below has two official texts that point different ways.

## Should we do this now

1. **Line 1's text.** The line asks for a description and "an explanation of
   the factors met" (irs-8995a-schb-face-2025::sec::face-page-1::b01). The
   engine writes the stated description, then a sentence that names the stated
   factors, then the ownership requirement, wrapped into the three rows at
   about 110 characters a row. Done; dollars: none.
2. **The requirements** (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b13):
   two or more businesses on the return, no SSTB, at least two factors, and
   common ownership with the same tax year. A stated aggregation that breaks
   one makes lines 3 and 4 a gap with the reason. Done; dollars: none.
3. **More than one aggregation.** "Complete and attach as many Schedules B as
   needed." The engine fills one copy of a form, so a second aggregation makes
   every field a gap. Not now: the copies mechanism (`federal/index.ts`) would
   give one copy per aggregation, but Form 8995-A cannot take an aggregation
   as a column yet (Pattern change below), so a second copy would change no
   dollars. Dollars: yes.
4. **More than three businesses in one aggregation.** Line 3 has three rows
   and the instructions give no continuation rule. Not now: a gap, until a
   text says where a fourth row goes.
5. **An RPE's aggregations.** A K-1 whose entity aggregates must be attached
   (::b14). No K-1 fact says so. Not now: it needs a new K-1 answer.
6. **No scenario shows Schedule B.** Its lines and the line 4 totals are
   locked by unit tests only (`tests/unit/federal/8995-a-schedule-b/`). Not
   now: a scenario with an aggregation would make Form 8995-A line 2 a gap for
   the aggregated businesses, so its Form 1040 line 13a would be blank. A
   scenario comes with the Part I aggregation column (Pattern change below).

## Pattern change

### Proposals for a discussion

- **The aggregated column on Form 8995-A.** Before: Form 8995-A, Schedule C (Form 8995-A) and the Form 461 hold all work
  business by business (`partIBusinesses`, `qbiOf`), so a business in an
  aggregation is a named gap on Form 8995-A line 2 and on its box 1(c). After:
  Part I builds its columns from the QBI businesses with each aggregation
  folded into one entry named "Aggregation 1", its box under line 1(c)
  checked and line 1(d) blank (::line-1::b01), whose QBI, W-2 wages and UBIA
  are the Schedule B line 4 totals (::line-4::b01); Schedule C (Form 8995-A)
  nets that entry as one row. It changes how Form 8995-A builds its columns,
  so it waits for a discussion.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc75, 2026-11-28) has no aggregation:
  it holds one QBI, W-2 wage and UBIA amount for each person, so it has no
  Schedule B to compare.
- The blind fill gave line 4(c) as $2,000,002 for three bakeries with QBI of
  $1,000,000, $1,000,000 and $2,000. Line 4 says "Total columns (c), (d), and
  (e)" (irs-8995a-schb-face-2025::sec::face-page-1::b02); the total is
  $2,002,000, as the engine has. An arithmetic slip; no change.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, aggregation number | stated rule |
| Line 1 rows | own reading (the text the engine writes) |
| Line 2 rows | stated rule |
| Line 3 rows (name, TIN, QBI, W-2 wages, UBIA) | stated rule |
| Line 4 totals | published example with numbers (Example 8) |
| The effect on Form 8995-A | unsupported (named gap, proposal above) |
