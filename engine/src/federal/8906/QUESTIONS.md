# Form 8906 — open doubts

Form 8906 (2025) holds its own instructions (`irs-8906-form-2025`). Each doubt
below has no conflicting text. The two choices between texts are `DECISION`
comments in `resolveInfo.ts` and rows in `docs/rule-decisions.md`.

## Line 1 keeps three decimal places

- Source: "The result is 9.375, which is the number of cases in the lot"
  (`irs-8906-form-2025::sec::specific-instructions::b02`).
- The form does not say how many places line 1 keeps.
- Default: the lots add with all their decimals, and the total rounds once to
  three places, as the example prints. Line 3 multiplies the printed line 1.
- Dollars: none in practice. A thousandth of a case is $0.0003.

## The lots of a fact are only the lots line 1 counts

- Source: an eligible wholesaler counts spirits "bottled in the United States
  and purchased by you during the tax year directly from the bottler"; a
  section 5005 person counts spirits "stored in a warehouse operated by, or on
  behalf of, a state ... and for which title has not passed on an unconditional
  sale basis" (`irs-8906-form-2025::sec::specific-instructions::b01`).
- Default: the fact holds only those lots, and its claimant says which test
  they meet. Cade asks the tests; the engine does not check them per lot.
- Dollars: none, when the lots are stated right.

## The credit is neither income nor a lower deduction

- Sources: the Schedule C instructions list the credits that go in line 6
  other income: "Any amount of credit for biofuel claimed on line 3 of Form
  6478" and the Form 8864 credit (`irs-1040sc-inst-2025::sec::line-6::b01`).
  Line 26 lists the credits that reduce wages: Forms 5884, 8844, 8932 and 8994
  (`irs-1040sc-inst-2025::sec::line-26::b01`). Form 8906 is in neither list.
  Form 8906 names no adjustment (`irs-8906-form-2025::sec::purpose-of-form::b01`).
- Default: no income and no reduced deduction. Schedule C is as stated. The
  unit test "the credit is neither income nor a lower deduction" holds it.
- Dollars: none against the texts. The law library was not installed for this
  work, so section 5011 was not read.

## A business the owner does not materially participate in

- Source: a passive activity credit goes in Form 3800 column (d) and Form
  8582-CR limits it (`irs-3800-inst-2025::sec::transferees-of-eligible-credits-under-section::b05`).
- Default: Form 3800 line 1n is a gap, as for Form 8826. The engine does not
  figure a passive Schedule C business. Form 8906 lines 1 to 5 still print.
- Dollars: yes, for that case only: the credit is not claimed until a person
  figures Form 8582-CR.

## A fiscal-year taxpayer

- Source: the cost is "for the most recent calendar year ending before the
  beginning of the tax year" (`irs-8906-form-2025::sec::how-to-figure-the-credit::b01`).
- Default: the engine uses the printed 0.29717 for the 2025 calendar year. An
  individual return is a calendar-year return.
- Dollars: none for an individual.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header (name, identifying number) | Stated rule (as every credit form) |
| Line 1, the lot formula | Published example with numbers |
| Line 1, rounding of the total | Own reading |
| Line 3 | Stated rule (the form's arithmetic and the 1040 rounding rule) |
| Line 4 | Stated rule; K-1 rounding by decision A133 (row A96's rule) |
| Line 5 and Form 3800 line 1n | Stated rule |
| Who files with a K-1 alone | Decision A134 (row A126's rule) |
| Income inclusion or reduced deduction | Own reading (the texts list neither) |

## Spirits stored for more than one year

- Source: the credit counts "the number of cases of bottled distilled spirits
  purchased or stored during the tax year"
  (`irs-8906-form-2025::sec::how-to-figure-the-credit::b01`). For a section
  5005 person, line 1 counts cases "stored in a warehouse ... and for which
  title has not passed on an unconditional sale basis"
  (`irs-8906-form-2025::sec::specific-instructions::b01`).
- Neither text says whether a case that stays in the warehouse over several
  years counts in each year, or only once.
- Default: the engine counts the lots the fact states for the year. Cade asks
  for the cases stored during the year; the engine does not track a case from
  one year to the next.
- Dollars: yes, for a case stored over two years: $0.30 for each case in the
  second year. The law library was not installed, so section 5011 was not read.

## Blind fill (2026-11-27)

A second preparer filled 14 cases from the blank form and its instructions
only. Every line matches the engine but one:

- Case 6, two K-1s of $300.40 each. The blind fill added the cents and rounded
  once (line 4 = $601, line 5 = $898). The engine rounds each K-1 first
  (line 4 = $600, line 5 = $897), by decision A133 in `docs/rule-decisions.md`,
  so that line 5 equals Form 3800 Part III line 1n, which takes one rounded
  amount for each K-1. The engine keeps the decision: the same rule holds on
  Forms 8846, 8586, 8826, 8882, 6478 and 8820.
- Line 1 shows three decimal places in the engine and four in the blind fill
  (0.111 against 0.1111). No dollar changes.
- The blind preparer's other doubts (line 4 blank with no K-1, a K-1 alone,
  small credits that round to 0) agree with the engine.

## Second opinions

- PolicyEngine-US 2.154.2 (commit c1fea42a38): it does not model Form 8906.
  Its `general_business_credit` is a bare input with no formula, and no
  variable or parameter names the distilled spirits credit or section 5011.
  Nothing to compare.
- IRS Direct File: not reachable here (no checkout), and its scope is
  individual returns with no business credits, so it has no Form 8906.
