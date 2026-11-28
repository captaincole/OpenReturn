# Form 8906 — open doubts

Form 8906 (2025) holds its own instructions (`irs-8906-form-2025`). The
statute was read in the law library (`usc-26-2025`, section 5011, 280C, 6102).

## Two texts conflict

### Line 4: each K-1 rounds before the add (decision A143)

- Line 4 adds the distilled spirits credits that partnerships and S
  corporations pass through on K-1s.
- Form 1040 instructions: "include cents when adding the amounts and round off
  only the total" (`irs-1040-inst-2025::sec::rounding-off-to-whole::b01`).
- Form 3800: an aggregate "from more than one pass-through entity" is broken
  down "by the EIN of the pass-through entity ... in Part V"
  (`irs-3800-inst-2025::sec::part-v-3::b01`), one whole-dollar amount a K-1.
- Engine: each K-1 rounds, then they add, so line 5 equals Form 3800 line 1n
  (`resolveInfo.ts`, row A143, as row A96). The blind fill rounded once: two
  K-1s of $300.40 give $601 there and $600 here.
- Statute: 6102(c) applies whole-dollar rounding "only to such final amount"
  (`usc-26-2025::sec::s6102::c`). It does not say whether each K-1, which
  Form 3800 shows by EIN, is a final amount.

### Who files with a K-1 alone (decision A144)

- K-1 instructions: "Code AL. Distilled spirits credit. Report this amount on
  Form 8906; or Form 3800, Part III, line 1n"
  (`irs-1065k1-inst-2025::sec::box-15-credits::b10`).
- Form 8906: such a taxpayer is "not required to complete or file this form"
  (`irs-8906-form-2025::sec::purpose-of-form::b01`).
- Engine: a K-1 credit alone goes on Form 3800 line 1n and does not file Form
  8906 (`resolveInfo.ts`, row A144, as row A126). No dollar changes.
- Statute: silent. Section 5011(a) makes the credit a section 38 credit and
  names no form (`usc-26-2025::sec::s5011::a`).

### Line 1: the statute counts a lot by liters only (for docs/law-findings.md)

- Form: "1. Divide the number of liters in the lot by 9. 2. Multiply the
  result by a fraction, the numerator of which is the stated proof of the lot
  and the denominator of which is 80"
  (`irs-8906-form-2025::sec::specific-instructions::b01`).
- Statute, section 5011(d)(2): "The number of cases in any lot of distilled
  spirits shall be determined by dividing the number of liters in such lot by
  9" (`usc-26-2025::sec::s5011::d`). It has no proof fraction. Section
  5011(d)(1) defines a case as "12 80-proof 750-milliliter bottles".
- Engine: the form's formula, because a form's own instructions decide how the
  form is filled (`lines.ts`, `casesInLot`). This is not a `DECISION`: the
  instructions do not conflict with each other.
- Dollars: the instructions' example lot (ninety 500 ml bottles of 150-proof
  rum) is 9.375 cases, $2.79 of credit; by the statute, 5 cases, $1.49. The
  chel bourbon lot (1,200 liters at 100 proof) is 166.667 cases by the form
  and 133.333 by the statute, $9.91 of credit. A lot under 80 proof gives
  less by the form than by the statute.
- A person decides whether the statute overrides the form.

## Should we do this now

### Line 1 keeps three decimal places — done

- Source: "The result is 9.375, which is the number of cases in the lot"
  (`irs-8906-form-2025::sec::specific-instructions::b02`). The form does not
  say how many places line 1 keeps.
- Engine: the lots add with all their decimals, and the total rounds once to
  three places, as the example prints. Line 3 multiplies the printed line 1.
- Dollars: none in practice. A thousandth of a case is $0.0003.

### The credit is neither income nor a lower deduction — done

- Sources: the Schedule C instructions list the credits that go in line 6
  other income: "Any amount of credit for biofuel claimed on line 3 of Form
  6478" and the Form 8864 credit (`irs-1040sc-inst-2025::sec::line-6::b01`).
  Line 26 lists the credits that reduce wages: Forms 5884, 8844, 8932 and 8994
  (`irs-1040sc-inst-2025::sec::line-26::b01`). Form 8906 is in neither list,
  and it names no adjustment (`irs-8906-form-2025::sec::purpose-of-form::b01`).
- Statute: section 280C, which lowers a deduction for some credits, does not
  name section 5011 (`usc-26-2025::sec::s280c::a` to `::h`).
- Engine: no income and no reduced deduction; Schedule C is as stated. The
  unit test "the credit is neither income nor a lower deduction" holds it.

### The lots of a fact are only the lots line 1 counts — not now

- Source: an eligible wholesaler counts spirits "bottled in the United States
  and purchased by you during the tax year directly from the bottler"; a
  section 5005 person counts spirits "stored in a warehouse operated by, or on
  behalf of, a state ... and for which title has not passed on an
  unconditional sale basis" (`irs-8906-form-2025::sec::specific-instructions::b01`).
- Engine: the fact holds only those lots, and its claimant says which test
  they meet. Not now: the tests are facts about each purchase that only the
  taxpayer knows, so Cade asks them and the engine does not check them per lot.

### Spirits stored for more than one year — not now

- Form: the credit counts "the number of cases of bottled distilled spirits
  purchased or stored during the tax year"
  (`irs-8906-form-2025::sec::how-to-figure-the-credit::b01`).
- Statute: for a section 5005 person, the cases "stored in a warehouse ... on
  which title has not passed on an unconditional sale basis"
  (`usc-26-2025::sec::s5011::a`). Unlike the wholesaler's test, (a)(1)(B) has
  no "during the taxable year".
- Neither text says whether a case that stays in the warehouse over several
  years counts in each year, or only once.
- Engine: it counts the lots the fact states for the year. Not now: no text
  settles it, and the engine does not track a case from one year to the next.
- Dollars: $0.30 for each case in a second year.

### A business the owner does not materially participate in — not now

- Source: a passive activity credit goes in Form 3800 column (d) and Form
  8582-CR limits it (`irs-3800-inst-2025::sec::transferees-of-eligible-credits-under-section::b05`).
- Engine: Form 3800 line 1n is a gap, as for Form 8826. Form 8906 lines 1 to
  5 still print. Not now: the engine does not figure a passive Schedule C
  business for any credit form.

### A fiscal-year taxpayer — not now

- Source: the cost is "for the most recent calendar year ending before the
  beginning of the tax year" (`irs-8906-form-2025::sec::how-to-figure-the-credit::b01`).
- Engine: the printed 0.29717. Not now: an individual return is a
  calendar-year return.

## Pattern change

None. The form uses the existing fact, Form 3800 source and pass-through
patterns.

## Records

### Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header (name, identifying number) | Stated rule (as every credit form) |
| Line 1, the lot formula | Published example with numbers; the statute differs (above) |
| Line 1, rounding of the total | Own reading |
| Line 3 | Stated rule (the form's arithmetic and the 1040 rounding rule) |
| Line 4 | Stated rule; K-1 rounding by decision A143 (row A96's rule) |
| Line 5 and Form 3800 line 1n | Stated rule |
| Who files with a K-1 alone | Decision A144 (row A126's rule) |
| Income inclusion or reduced deduction | Own reading (the texts list neither) |

### Blind fill (2026-11-27)

A second preparer filled 14 cases from the blank form and its instructions
only. Every line matches the engine but one:

- Case 6, two K-1s of $300.40 each. The blind fill added the cents and rounded
  once (line 4 = $601, line 5 = $898). The engine rounds each K-1 first
  (line 4 = $600, line 5 = $897), by decision A143 above. The same rule holds
  on Forms 8846, 8586, 8826, 8882, 6478 and 8820.
- Line 1 shows three decimal places in the engine and four in the blind fill
  (0.111 against 0.1111). No dollar changes.
- The blind preparer's other doubts (line 4 blank with no K-1, a K-1 alone,
  small credits that round to 0) agree with the engine.

### Second opinions

- PolicyEngine-US 2.154.2 (commit c1fea42a38): it does not model Form 8906.
  Its `general_business_credit` is a bare input with no formula, and no
  variable or parameter names the distilled spirits credit or section 5011.
- IRS Direct File: not reachable here (no checkout), and its scope is
  individual returns with no business credits, so it has no Form 8906.
