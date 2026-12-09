# FTB 3821 — open questions

Each item is a place where the form and its instructions do not settle a
rule. It gives the source text, the default the engine applies, and whether
the default changes a dollar amount.

## Two texts conflict

### 1. The order in Schedule P (540) Section A2 (decided, 3821-1)

- Section A2 sets no order (`ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01`);
  Section B2 puts limited carryovers first (`::section-b2-instructions::b01`).
- Default: code 247 (eight years) comes after the film, LAMBRA, 234 (five
  years) and 238 (seven years) credits, and before codes 205 and 204 and the
  FTB 3540 credits. DECISION in `creditUsed.ts`, row 3821-1 in `DECISIONS.md`.
- Changes dollars: only when the tax over TMT cannot cover every Section A2 credit.
- Blind fill (2026-11-28): a preparer who used the Credit Table's printed
  order ("Use the credit in the earliest section possible",
  `ca-540-sched-p-inst-2025::sec::credit-table-instructions::b01`) put 247
  before 234. Example: a $10,000 code 247 credit, a $4,000 code 234 credit and
  $9,000 of tax over TMT. The engine uses $5,000 of code 247 and carries
  $5,000; the Credit Table order uses $9,000 and carries $1,000. The engine
  keeps 3821-1: the group's one order (A171, A172) puts the shorter carryover
  first.
- FTB 3820's High-Road Cannabis Tax Credit (code 246) is placed by its own
  form; the join puts both by the same rule.

### 2. Who qualifies: the instructions add the license period (for docs/law-findings.md)

- Instructions: "The fee relief approval must be for the license period that
  begins during the taxable year" (`ca-3821-inst-2025::sec::b-qualified-taxpayer::b01`).
- Statute: a "qualified taxpayer" is an equity licensee "that has received
  approval ... for the fee waiver and deferral program"
  (`ca-rtc-2025::sec::s17053.82::b`); it names no license period.
- Default: the form's instructions decide (no DECISION row: the instructions
  and the statute disagree, and the principle is that the form's own
  instructions fill the form; a person decides whether the statute overrides
  them). The licensee fact asks whether the approval is for the license period
  that begins in 2025 (`feeReliefApprovedForPeriod`).
- Changes dollars: yes, $10,000, for a licensee approved only for an earlier period.

## Should we do this now

### 3. Line 5a split among several forms — done

- Source: "enter the sum of credit claimed on line 5a from all forms FTB 3821
  on your current year tax return" (`ca-3821-inst-2025::sec::line-5a-credit-claimed::b01`).
  No text says which form's credit is used first.
- Done: the forms take the credit used in print order: the own form, then
  one form per K-1 in the order the facts were recorded. Each takes up to its
  line 4 (`claimedByForm` in `lines.ts`).
- Changes dollars: no. The total claimed and the total carried over are the
  same; only which form's line 6 holds the carryover differs.

### 4. One own credit per return — not now

- Source: "Complete a separate form FTB 3821 for the credit generated"
  (`ca-3821-inst-2025::sec::specific-line-instructions::b01`); "If you have
  multiple cannabis licenses for which you received fee waivers, enter only
  one" (`::part-i-licensee-information::b01`); "$10,000 per taxable year for
  each qualified taxpayer" (`::line-1-credit-amount::b01`).
- Default: one licensee fact per return, one line 1 of $10,000. Two spouses
  on a joint return who each hold their own equity license are not modeled.
- Not now: no text says whether a joint return holds one qualified taxpayer
  or two, so a second own credit would invent $10,000; a CPA question.

### 5. A carryover with no license this year — done

- Source: line 3 "Enter the credit amount from the 2024 form FTB 3821, line 6"
  (`ca-3821-inst-2025::sec::line-3-credit-carryover-from-prior-year-s::b01`).
- Done: a carryover above 0 files the own form with line 1 blank; Part I
  then asks for the licensee fact (the name and number of the earlier license).
- Changes dollars: no.

### 6. A licensee fact with no approval answer — done (tax review, 2026-11-28)

- Source: "A qualified taxpayer for purposes of the CETC means an equity
  licensee that has received approval"
  (`ca-3821-inst-2025::sec::b-qualified-taxpayer::b01`).
- Done: a licensee fact whose `feeReliefApprovedForPeriod` is not yes or no
  puts the own form on the return even with a carryover of 0. The form asks
  for the licensee fact, and lines 1 to 6 (and Form 540's credit) wait. Before,
  the form did not file and the $10,000 credit dropped in silence.

### 7. FTB 4197 reads this form (one source) — done, Part II not now

- FTB 4197's CBIS row column (c) adds FTB 3821 line 1 to the other credits
  stated for the activity; column (d) is the own form's line 5a when no other
  credit is stated, a carryover used this year included ("the total credits
  claimed/used this year from the trade or business activity",
  `ca-4197-inst-2025::sec::column-a::b03`). With another credit stated, column
  (d) stays FTB 4197's gap: the other credit forms' amounts used are not in
  the engine.
- The CBIS row exists only when the return states a cannabis activity
  (`ca_cannabis_activity.<slug>`). An own FTB 3821 with no activity fact does
  not put a row on FTB 4197.
- Not now: FTB 4197 Part II (a K-1 from a cannabis entity) does not read this
  form's K-1 forms. Part II column (e) is the entity's credits used, stated on
  the FTB 4197 fact, and the two facts are not linked; linking them is a fact
  change ("Pattern change" below).
- Changes dollars: no; FTB 4197 changes no tax.

### 8. Rounding of a K-1 credit with cents — done

- Done: each form rounds its own line 2 and line 3 to the nearest dollar
  (one form per K-1, so no total is added across K-1s on one form).
- Changes dollars: at most $1 per K-1.

### 9. 0 or blank on lines 3 and 5c — done

- Done: line 3 prints 0 with no carryover, and line 5c prints 0 when Form
  540 line 35 is $5,000,000 or less (nothing is disallowed, so nothing can be
  elected). A blind preparer left both blank: line 5c applies only with an
  FTB 3870 election
  (`ca-3821-inst-2025::sec::line-5c-credit-amount-to-be-elected-as-refundable-in-future-years::b01`).
- Changes dollars: no. Line 4 and line 6 read a blank as 0.

### 10. Gaps (unsupported, with a reason) — not now

- A license held by a disregarded single member LLC: the credit is limited to
  the tax with the LLC's income less the tax without it, and none is used in a
  loss year (`ca-3821-inst-2025::sec::c-limitations::b02`). Not now: the
  engine does not figure the California tax twice.
- Form 540 line 35 over $5,000,000 when the cap binds: Schedule P (540)
  enforces the $5,000,000 aggregate limitation across Part III business
  credits (`schedule-p/businessCreditLimit.ts`), so when Form 540 line 35 exceeds
  $5,000,000 and Schedule P disallows nothing of code 247 under the cap, FTB
  3821 claims the credit on line 5a with line 5c = 0. When Schedule P disallows
  part of code 247 under the $5,000,000 cap, line 5c (and line 6) is a gap
  because the engine does not figure the FTB 3870 refundable election on FTB 3821.
- Form 540NR: Schedule P (540NR) does not take this credit; lines 58 to 60 of
  Form 540NR name FTB 3821 in their gap. Not now: no California credit with a
  TMT limit is figured on Form 540NR yet.
- A fifth Section A2 credit: Schedule P (540) Section A2 has four coded lines
  (lines 6 to 9). When four preceding Section A2 credits fill lines 6 to 9,
  code 247 needs a continuation statement, which the engine does not write.

## Pattern change

### 11. Link FTB 4197 Part II to this form's K-1 forms

- Before: FTB 4197 Part II column (e) is the credits used that the FTB 4197
  pass-through fact states, and the FTB 3821 K-1 fact is a separate fact with
  no link to it.
- After: a `cannabisPassThroughKey` on the FTB 3821 K-1 fact names the FTB
  4197 entity, and Part II column (e) reads that K-1 form's line 5a, as Part I
  column (d) reads the own form's.

## Proposals for a discussion

- Item 11 above: link FTB 4197 Part II to this form's K-1 forms through a key
  on the K-1 credit fact.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc7, `policyengine_us/variables/gov/states/ca`
  and `parameters/gov/states/ca`): it does not model this credit. Its
  California credits are the dependent care, renter, earned income, young
  child and foster youth credits; no file names cannabis. Nothing to compare.
- IRS Direct File tax logic: not compared (no checkout; issue #140). Its
  logic is for the federal return.

## Confidence by field group

| Field group                                   | Confidence                                                                             |
| --------------------------------------------- | -------------------------------------------------------------------------------------- |
| Header (name, SSN type and number, SOS blank) | stated rule                                                                            |
| Part I lines A and B                          | stated rule, stated answer                                                             |
| Line 1 ($10,000)                              | stated rule (instructions and statute)                                                 |
| Lines 2 and 3                                 | stated rule, stated answer                                                             |
| Line 4                                        | stated rule (the form's arithmetic)                                                    |
| Line 5a                                       | stated rule (Schedule P column (b)); the split among forms is own reading              |
| Line 5b                                       | stated rule ("If you are not a corporation, enter -0-")                                |
| Line 5c                                       | stated rule; unsupported when Schedule P disallows code 247 under the $5,000,000 limit |
| Line 6                                        | stated rule (the form's arithmetic)                                                    |
| No published example with numbers             | —                                                                                      |
