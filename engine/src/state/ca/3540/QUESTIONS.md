# FTB 3540 — open doubts

The instructions publish no example with numbers. Each point below is a place
where the form and its instructions do not settle a rule. The two decisions
with conflicting texts are rows A153 (the order of use) and A154 (the
four-place proration) in `docs/rule-decisions.md`.

## Doubts

1. **The form files next to Schedule P (540).** "You do not need to complete
   this form if you file Schedule P ... However, complete this form if you are
   required to report a credit recapture" (`ca-3540-inst-2025::sec::part-i-credit-carryover::b03`).
   "Do not need" allows the form. The engine files it whenever a carryover or a
   recapture is stated, so Part I always shows the carryover to later years.
   No dollars change.
2. **The order of the Part I lines.** No text says which credit goes on line
   1a. The engine lists them in the order Schedule P (540) uses them (Section
   A2 first, row A153). No dollars change.
3. **Columns (e) and (f).** Column (e) is 0: "If you are not a corporation,
   enter 0" (`ca-3540-inst-2025::sec::column-a::b02`). Column (f) is 0 when
   Form 540 line 35 is $5,000,000 or less, as FTB 3547 line 7c: the limit
   disallows nothing. Above it every FTB 3540 credit is a gap. No dollars
   change.
4. **An expired carryover.** Some codes have a limit, for example "up to seven
   years" for code 224 (`ca-3540-inst-2025::sec::code-224::b01`), so a 2016
   credit ended in 2023. The limit is "extended by the number of taxable years
   the credit was not allowed" (`::part-i-credit-carryover::b02`). The engine
   cannot see those years, so it takes the stated carryover as it is. Dollars
   change only if the taxpayer states a carryover that has expired.
5. **Line 2b, the remaining term.** "The numerator is the remaining term of
   five years" (`ca-3540-inst-2025::sec::credit-218-2::b01`). The text does
   not say how to count a part year. The taxpayer states the years left (0 to
   5). The credit is for costs before 2018 (`::credit-218::b01`), so a 2025
   recapture needs a credit first claimed in 2021 or later. The engine does
   not check that.
6. **Line 2a, the months operated.** The form prints "360 months less number
   of months facility operated ÷ 360 months". The taxpayer states the months.
   Recapture applies only to housing that stops "within 360 months after
   completion" (`ca-3540-inst-2025::sec::b-credit-recapture-definition::b01`),
   and to a facility sold "within five years"
   (`::credit-218-2::b01`). At 360 months or more, or with no year of the term
   left, there is no recapture: Part II's line is blank (not a share of 0),
   and the fact alone does not file the form. The blind fill found this
   (its case 10: 400 months; the engine first printed $12,000 in column (a)
   with 0.0000 and $0).
7. **The solar energy credits (180, 181) in Section C.** They offset tax in
   Section B2 and can also reduce AMT in Section C
   (`ca-540-sched-p-inst-2025::sec::credit-table::b05`, `::b08`). With AMT
   owed and a carryover left after Section B2, column (d) is a gap. With no
   AMT the Section C rows of Schedule P (540) keep their reason ("no credit
   facts"), and the credit used is the Section B2 amount. No dollars change in
   that case.
8. **Code 185 twice.** A nonpassive orphan drug carryover on FTB 3540 and a
   passive one on FTB 3801-CR share a code. Schedule P takes one code on one
   line of a section (`ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01`).
   The engine makes both a gap.
9. **The $5,000,000 limit for credits that are not business credits.** The
   political contributions (184), young infant (161) and employee ridesharing
   (194) credits are personal credits. The engine makes every FTB 3540 credit a
   gap above $5,000,000 of tax. It is a gap, not a wrong number.
10. **Form 540NR.** As FTB 3547 does, the credits are a gap on a Form 540NR
    return, and Form 540NR lines 58 to 60 and 73 name FTB 3540 in their gap.
11. **A carryover under $1.** Column (c) rounds to whole dollars. A carryover
    that rounds to 0 is no row and files nothing.
12. **"FTB 3540" next to Form 540 line 63.** The instructions say to write it
    there (`ca-3540-inst-2025::sec::specific-column-instructions-2::b01`).
    The form has no field for it; the engine fills the amount only.
13. **The order of two Section B2 credits with no limit.** Schedule P (540)
    allows either order ("you may apply credits with no limitation on
    carryover first", `ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01`),
    and no text breaks a tie. The engine keeps the Credit Table's printed
    order (row A153), so code 196 comes before code 185. The blind fill used
    the order the taxpayer stated them. With $4,000 of tax, $3,000 of 185 and
    $2,500 of 196, the engine carries $1,500 of 185; the blind fill carries
    $1,500 of 196. The credit used this year is $4,000 either way; only which
    code carries forward changes.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header | stated rule (the FTB 3547 model) |
| Part I columns (a) to (c) | stated rule |
| Part I column (d), Schedule P (540) Sections A2 and B2 | stated rule; the order is own reading (A153) |
| Part I column (d) without Schedule P (540) | stated rule |
| Part I columns (e) and (f) | stated rule (e); own reading (f) |
| Part I column (g) | stated rule |
| Part II lines 2a and 2b | stated rule; the rounding is own reading (A154) |
| Form 540 line 63 | stated rule |
| Section C, more than five credits, a fourth Section A2 credit, line 35 over $5,000,000 | unsupported |

## Second opinions

- **PolicyEngine-US 2.154.3** (commit fa8c98f, 2026-11-28),
  `variables/gov/states/ca` and `parameters/gov/states/ca`: it does not
  model FTB 3540. It has no repealed credit carryover, no farmworker housing
  or environmental tax credit recapture, and no Schedule P (540) credit
  sections; its California nonrefundable credits are the renter's and
  dependent care credits. Nothing to compare.
- **IRS Direct File** has no California return. No other reference
  implementation of FTB 3540 was found.

## Proposals for a discussion

- **Schedule P (540) Section C.** Binding lines 23 and 24 would let the solar
  energy credits reduce AMT. Line 25 would then differ from line 26, and Form
  540 line 61 reads line 26 today. The change touches how Schedule P (540) and
  Form 540 line 61 work, so it waits.
- **More than five credits.** The form has five lines. A sixth needs a
  continuation statement, which the engine does not write for any form.
