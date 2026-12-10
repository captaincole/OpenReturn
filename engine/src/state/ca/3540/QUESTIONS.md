# FTB 3540 — open doubts

The instructions publish no example with numbers. Each point below is a place
where the form and its instructions do not settle a rule. The items are in
three groups: two texts that conflict (decided, with a row in
`docs/rule-decisions.md`), doubts with one text or none (done now, or a reason
why not), and changes to a pattern of the repository.

## Two texts conflict

1. **The order of use (row A175).** Schedule P (540) Section B2 says it "is
   to your advantage to apply credits with limited carryovers before credits
   with no limitation on carryover. However, you may apply credits with no
   limitation on carryover first"
   (`ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01`); Section A2
   gives no order. The engine puts the FTB 3540 credits after the other forms'
   credits of the same section, a limited carryover first (the shorter limit
   first), then the unlimited ones; a tie keeps the Credit Table's printed
   order. The DECISION comment is in `repealedCredits.ts`. The same order
   sets the Part I lines (line 1a is the first credit used); no text says
   which credit goes on line 1a. After the joins with FTB 3554, FTB 3814 and
   FTB 3835, the other forms' credits include codes 234 and 238 in Section A2
   and code 243 in Section B2, and the passive credits of Section B2 take FTB
   3523's research credit (183) and FTB 3521's low-income housing credit (172).
2. **A tie between two unlimited Section B2 credits (row A175).** No text
   breaks it. The engine keeps the Credit Table's printed order, so code 196
   comes before code 185. The blind fill used the order the taxpayer stated
   them. With $4,000 of tax, $3,000 of 185 and $2,500 of 196, the engine
   carries $1,500 of 185; the blind fill carries $1,500 of 196. The credit used
   this year is $4,000 either way; only which code carries forward changes.
3. **The four-place proration of Part II (row A176).** The form prints column
   (b) with four decimals and column (c) as "column (a) x column (b)"
   (`ca-3540-face-2025::sec::face-part-ii::b01`); the instructions recapture
   "the portion of the 360-month period"
   (`ca-3540-inst-2025::sec::b-credit-recapture-definition::b01`). The engine
   follows the form's arithmetic. The DECISION comment is in `lines.ts`.

## Should we do this now

1. **The form files next to Schedule P (540).** Done. "You do not need to
   complete this form if you file Schedule P ... However, complete this form
   if you are required to report a credit recapture"
   (`ca-3540-inst-2025::sec::part-i-credit-carryover::b03`). "Do not need"
   allows the form. The engine files it by fallback whenever a carryover or a
   recapture is stated, so Part I shows the carryover to later years; if an
   explicit decision sets `decisions.scope.must_file_3540 = false` while
   Schedule P (540) files, Schedule P (540) and Form 540 still apply the Part I
   credits and Schedule P reports any unstated carryover keys. No dollars
   change when FTB 3540 files.
2. **Columns (e) and (f).** Done. Column (e) is 0: "If you are not a
   corporation, enter 0" (`ca-3540-inst-2025::sec::column-a::b02`). Column (f)
   is 0 when Form 540 line 35 is $5,000,000 or less, as FTB 3547 line 7c: the
   limit disallows nothing. Above it every FTB 3540 credit is a gap. No dollars
   change.
3. **An expired or expiring carryover.** Guarded. Some codes have a finite
   carryover limit, for example "up to five years" from TY 2020 for code 240
   (`ca-3540-inst-2025::sec::code-240::b01`) and "up to seven years" from
   TY 2012–2016 for code 224 (`::code-224::b01`), and the limit is "extended by
   the number of taxable years the credit was not allowed"
   (`::part-i-credit-carryover::b02`): only credit a limitation did not
   allow gets the longer period (R&TC 17039.2(e), 17039.3(f), 17039.4(i)).
   Optional per-code metadata (`ca_repealed_credit.carryover_origin.<code>`)
   records an origination year or an extended final carryover year. Done
   (2026-12-10, `expiry.ts`): a credit past its own period (code 224, pre-2014
   code 218, pre-2010 code 203) asks
   `prior_year.ca_business_credit_limitation_denied`. No, or a stated
   extended year before 2025: expired, so Part I does not list it. Yes: the
   form asks the origin fact's extended year and uses it. In a credit's last
   year (code 240, 2014 code 218, 2010 code 203) column (g) and Schedule P
   column (d) print the form's arithmetic (decision 3540-1). Carryovers from a disregarded SMLLC
   (`ca_repealed_credit.disregarded_entity.<code>`) are limited to the stated
   tax on the LLC's income under R&TC § 17039(g)(2)
   (`::single-member-llc-smllc::b01`; `ca_disregarded_entity.tax_on_income`,
   decisions facts-5 and facts-6); each code is its own credit. A solar code
   (180, 181) through an LLC stays a gap: its Section C part against AMT has
   no rule.
4. **Line 2b, the remaining term.** Done as a stated answer. "The numerator
   is the remaining term of five years" (`ca-3540-inst-2025::sec::credit-218-2::b01`).
   The text does not say how to count a part year, so the taxpayer states the
   years left (0 to 5). The credit is for costs before 2018 (`::credit-218::b01`),
   so a 2025 recapture needs a credit first claimed in 2021 or later. The
   engine does not check that, because no fact holds the first year.
5. **Line 2a, the months operated.** Done. The form prints "360 months less
   number of months facility operated ÷ 360 months". The taxpayer states the
   months. Recapture applies only to housing that stops "within 360 months
   after completion" (`ca-3540-inst-2025::sec::b-credit-recapture-definition::b01`),
   and to a facility sold "within five years" (`::credit-218-2::b01`). At 360
   months or more, or with no year of the term left, there is no recapture:
   Part II's line is blank (not a share of 0), and the fact alone does not
   file the form. The blind fill found this (its case 10: 400 months; the
   engine first printed $12,000 in column (a) with 0.0000 and $0).
6. **The solar energy credits (180, 181) in Section C.** Done. They offset tax
   in Section B2 and can also reduce AMT in Schedule P (540) Section C
   (`ca-540-sched-p-inst-2025::sec::credit-table::b05`, `::b08`). Schedule P
   lines 23 and 24 take the carryover left after Section B2 against AMT, Form
   540 line 61 reads line 25, and FTB 3540 column (d) adds the Section C
   amount (`sectionCUsed`) while column (g) subtracts it.
7. **Code 185 twice.** Not now: rare. A nonpassive orphan drug carryover on
   FTB 3540 and a passive one on FTB 3801-CR share a code, and Schedule P takes
   one code on one line of a section
   (`ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01`). The engine
   makes both a gap.
8. **The $5,000,000 limit for credits that are not business credits.** Not
   now: rare. The political contributions (184), young infant (161) and
   employee ridesharing (194) credits are personal credits. The engine makes
   every FTB 3540 credit a gap above $5,000,000 of tax. It is a gap, not a
   wrong number.
9. **Form 540NR.** Not now: the FTB 3547 model makes its credit a gap on Form
   540NR too. Form 540NR lines 58 to 60 and 73 name FTB 3540 in their gap.
10. **A carryover under $1.** Done. Column (c) rounds to whole dollars. A
    carryover that rounds to 0 is no row and files nothing.
11. **"FTB 3540" next to Form 540 line 63.** Not now: the instructions say to
    write it there (`ca-3540-inst-2025::sec::specific-column-instructions-2::b01`),
    and the form has no field for it. The engine fills the amount only.
12. **The credits that read the tax left.** Done. Schedule S line 2 is "Form
    540, line 48 (without other state tax credit and PTE elective tax credit)"
    (`ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01`),
    so it subtracts every FTB 3540 credit taken. FTB 3801-CR's passive credits
    and FTB 3804-CR's PTE credit take the tax left after them. Neither scenario
    files those forms, so `tests/unit/state/ca/3540/otherCredits.test.ts`
    adds a code 196 carryover to domon (Schedule S, FTB 3804-CR) and leonin
    (FTB 3801-CR) and checks each line.
13. **More than five credits.** Not now: the form has five Part I lines, and
    a sixth credit is a named gap. See the continuation statement below.

## Pattern change

### Proposals for a discussion

- **More than five credits.** Before: a sixth FTB 3540 credit is a gap,
  because the form has five lines and the instructions name no continuation.
  After: the engine writes a continuation statement, which it does for no form
  today.

## Confidence

| Field group                                                                                                                                    | Confidence                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Header                                                                                                                                         | stated rule (the FTB 3547 model)                |
| Part I columns (a) to (c)                                                                                                                      | stated rule                                     |
| Part I column (d), Schedule P (540) Sections A2, B2 and C (codes 180, 181)                                                                     | stated rule; the order is own reading (A175)    |
| Part I column (d) without Schedule P (540)                                                                                                     | stated rule                                     |
| Part I columns (e) and (f)                                                                                                                     | stated rule (e); own reading (f)                |
| Part I column (g)                                                                                                                              | stated rule                                     |
| Part II lines 2a and 2b                                                                                                                        | stated rule; the rounding is own reading (A176) |
| Form 540 line 63                                                                                                                               | stated rule                                     |
| More than five credits, a fifth Section A2 or Section B2 credit, credits through more than one disregarded SMLLC, a solar credit through one, line 35 over $5,000,000 | unsupported                                     |

## Second opinions

- **PolicyEngine-US 2.154.3** (commit fa8c98f, 2026-11-28),
  `variables/gov/states/ca` and `parameters/gov/states/ca`: it does not
  model FTB 3540. It has no repealed credit carryover, no farmworker housing
  or environmental tax credit recapture, and no Schedule P (540) credit
  sections; its California nonrefundable credits are the renter's and
  dependent care credits. Nothing to compare.
- **IRS Direct File** has no California return. No other reference
  implementation of FTB 3540 was found.
