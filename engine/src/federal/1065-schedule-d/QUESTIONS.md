# Schedule D (Form 1065) — open questions

## What this schedule is in the engine

- Schedule D (Form 1065) belongs to a partnership's own return. "Attach to Form
  1065 or Form 8865" (`irs-1065-schd-face-2025::sec::face-header::b01`). The
  partnership uses it to report its capital gains and losses
  (`irs-1065-schd-inst-2025::sec::general-instructions::b01`).
- The engine does not prepare Form 1065 and will not. The schedule is here
  because it is on the IRS list of forms for an individual return.
- It files only by the decision `decisions.scope.must_file_1065_schedule_d`.
  No fact of the individual files it. With partnership totals stated and no
  decision, the decision is pending. With no totals, it does not file.
- Its amounts are the partnership's own stated totals: one
  `partnership_capital_gains.<slug>` fact per partnership
  (`facts/kinds/partnershipCapitalGains.ts`), one printed copy each. It never
  reads the individual's Form 8949, 1099-B or trade facts.
- It sends nothing to Form 1040, Schedule D (Form 1040) or Schedule E. A
  partner's share reaches the individual's return only through the Schedule
  K-1 facts and the layers in `federal/passThrough/`.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment in `lines.ts` and a
row in `DECISIONS.md`.

### 1. Whole dollars or cents (1065-schedule-d-1)

- Source: "Cents can be rounded to whole dollars on Schedule D. If cents are
  rounded to whole dollars, all amounts must be rounded"
  (`irs-1065-schd-inst-2025::sec::rounding-off-to-whole-dollars::b01`).
- Default: whole dollars on every line, as on every other form.
- Changes dollars: under $1 a line.

### 2. Column (h) from the rounded columns (1065-schedule-d-2)

- Source: "include cents when adding the amounts and round only the total"
  (`rounding-off-to-whole-dollars::b01`), against the column heading "Subtract
  column (e) from column (d) and combine the result with column (g)"
  (`irs-1065-schd-face-2025::sec::face-part-i::b01`).
- Default: the form's arithmetic, rounded (d) − rounded (e) + rounded (g).
- Changes dollars: up to $1 a row.
- For `docs/law-findings.md`: section 6102(c) says whole-dollar rounding is
  "applicable only to such final amount", not to "items which must be taken
  into account in making the computations" (`usc-26-2025::sec::s6102::c`). That
  reads closer to Text A. The instructions still decide; a person may revisit.

## Should we do this now

Defaults with no conflicting text. Items 3 to 6 and 8 are done; item 7 is not,
and says why.

### 3. Which totals go on line 1a or 8a (done)

- Source: "The partnership can report on line 1a ... or line 8a ... the
  aggregate totals from any transactions (except sales of collectibles) for
  which" basis was reported and no adjustment is needed (`b01–b02`). "If the
  partnership chooses to report these transactions on lines 1a and 8a, don't
  report them on Form 8949."
- Default: the partnership states the choice. Totals stated as
  `basisReported` print on line 1a or 8a; others print where they are stated.
  The engine does not check the collectibles exclusion: it has no sale list.
- A stated adjustment on line 1a or 8a is a gap for that part: such a sale
  belongs on Form 8949. Changes dollars: no.

### 4. Lines 4 and 11 take a gain only (done)

- Source: "Short-term capital gain from installment sales from Form 6252, line
  26 or 37" (`face-part-i::b01`). Form 6252 reports only gain.
- Default: a stated amount below 0 is a gap for that part. Changes dollars: no.

### 5. A part with no amounts (done)

- Default: line 7 or line 15 is blank when no line of its part has an amount
  (the printed-zero rule). A row stated with zeros prints 0. Changes dollars: no.

### 6. Column (g) of a row with no adjustments (done)

- Default: blank, not 0. Column (h) is the same either way. Changes dollars: no.

### 7. Line 7 "or 11", line 15 "or 11" (not now)

- Source: "Enter here and on Form 1065, Schedule K, line 8 or 11"
  (`face-part-i::b02`). Line 11 takes amounts such as a gain on a specially
  allocated installment sale or a section 1045 rollover (`items-for-special-treatment::b07`, `::b14`).
- Default: the schedule prints its own totals. The engine fills no Schedule K,
  so where the total goes after this schedule is outside the engine.
- Not now: Schedule K belongs to Form 1065, which the engine will not prepare.

### 8. The QOF question (done)

- Default: the fact states the answer (required). Yes checks Yes; no checks
  No. The Form 8949 attachment it asks for is the partnership's.

### 9. Rows past the form's space (done)

- The schedule has one row for each kind of total, and no list of sales, so a
  partnership cannot run out of rows. A second partnership prints a second copy
  (`copies` in `spec.ts`), one per `partnership_capital_gains` fact.

## Pattern change

### 10. An entity's schedule printed from stated totals

- Before: the engine printed only forms of the individual's own return, each
  filed from the individual's facts or decisions.
- After: Schedule D (Form 1065), a partnership's schedule, files only by the
  decision `decisions.scope.must_file_1065_schedule_d`, from a new fact kind
  of the partnership's stated totals, and sends nothing to the individual's
  forms.

## Confidence

| Field group                        | Confidence                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| Header (name, EIN)                 | stated rule (the fact)                                                          |
| QOF Yes/No                         | stated rule                                                                     |
| Totals rows, columns (d), (e), (g) | stated rule (stated totals, rounded)                                            |
| Totals rows, column (h)            | published example with numbers (b03, b05)                                       |
| Lines 4–6, 11–14                   | stated rule                                                                     |
| Lines 7 and 15                     | stated rule (form arithmetic); published example for line 15 with one row (b03) |

No field is unsupported by design. Every field is a gap only when the decision
files the schedule and no partnership totals are stated, or when a stated
amount has no line (items 3 and 4).

## Blind fill (2026-11-29)

- A blind preparer filled 14 cases from the blank form and the instructions.
  All 14 match the engine on every line and column: no dollar difference, and
  no blank against 0.
- The preparer's doubts are items 2 (column (h) from the rounded columns), 5
  (a row of zeros prints 0, an empty part is blank) and 6 (column (g) blank).
  The preparer made the same choice as the engine on each.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc75bc), `variables/gov/irs` and
  `parameters/gov/irs`: it models no partnership return. Partnership income is
  an input of the individual (`tax_unit_partnership_s_corp_income`), and no
  variable figures a partnership's capital gains. Nothing to compare.
- IRS Direct File (issue #140): no checkout in the repo, and Direct File
  prepares no partnership return. Nothing to compare.

## Proposals for a discussion

- None. A partnership's Form 8949, Form 6252 and Form 8824 are not made from
  its own sales: the totals are stated. Building them would mean preparing the
  partnership's return, which is out of scope.
