# FTB 3503 — open questions

FTB 3503 gives a California credit of 55% of the value of property given with
the Wildlife Conservation Board's (WCB) approval. The form holds its own
instructions (`ca-3503-form-2025`). No published example with numbers exists:
the form, its instructions, the Form 540 and Schedule P (540) booklets have
none. The tests are limit tests and the made-up taxpayer `kari`.

## Doubts

1. **Pass-through: credit or value.** The form's line 3 takes the
   "Pass-through Natural Heritage Preservation Credit(s) from Schedule K-1"
   (`ca-3503-form-2025::sec::face-part-ii::b01`), and the instructions say "The
   credit of any qualified contribution passes through"
   (`::c-qualifications::b01`). R&TC 17053.30(c) says "the fair market value
   of any qualified contribution ... shall be passed through"
   (`ca-rtc-2025::sec::s17053.30::c`). Default: the form; line 3 takes the
   credit the K-1 prints. Dollars: none, except rounding (55% of a share of
   the value is the share of the credit). For `docs/law-findings.md`.
2. **Acceptance date and the taxable year.** The credit is for a contribution
   "made ... by the taxpayer during the taxable year"
   (`ca-rtc-2025::sec::s17053.30::a`); Part I asks for the "Date donation was
   accepted" (`::face-part-i::b01`). Default: a contribution whose acceptance
   date is not in 2025 is a gap on lines 1 and 2 (its unused credit belongs in
   line 5). Dollars: none for a 2025 gift accepted in 2025.
3. **The federal deduction of the same property.** "This credit is in lieu of
   any other state tax credit or deduction that the taxpayer would otherwise
   be allowed for the contributed property" (`::d-limitations::b03`; R&TC
   17053.30(e)). The Schedule CA (540) instructions name no adjustment for it
   (`ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01`).
   Default: the form's text decides; Schedule CA line 12 column B takes out
   the federal deduction of the property the contribution fact names (and
   line 14 column B totals it). The federal deduction itself is first reduced
   by the credit, as Pub. 526 says for any state tax credit above 15% of the
   value (`irs-pub-526-2025::sec::deductible-as::b04`, `::b05`). Dollars: yes,
   in `kari` $67,500 off the California deduction.
4. **The credit from a pass-through entity's gift.** The entity's own
   contribution reaches the owner's federal Schedule A through the K-1, which
   the engine does not route (a noncash K-1 contribution is a gap on Schedule
   A). So California's line 12 column B for that gift has nothing to take
   out. Default: line 3's credit makes no Schedule CA adjustment. Dollars:
   none today; a K-1 noncash contribution would need it.
5. **Line 7c below the limit.** Line 7c is the credit disallowed by the
   $5,000,000 limit and elected refundable (`::line-7c::b01`). Default: 0 when
   Form 540 line 35 is at or under $5,000,000 (nothing is disallowed); a gap
   above it, with line 7a (the engine does not share the limit among the
   business credits). Dollars: none under the limit.
6. **Lines 1 and 2 with no contribution.** With only a pass-through credit or
   a carryover, Part I and lines 1 and 2 are blank, and line 4 is line 3.
   Dollars: none.
7. **Line 7b.** "If you are not a corporation, enter 0" (the form): always 0
   for a Form 540 filer.
8. **Expired carryover.** A carryover lasts 8 years (gifts before 2015) or 15
   years (`::f-carryover::b01`). The engine takes line 5 as stated and does
   not track the year of each part. Dollars: none when the stated amount is
   still within its period.
9. **Line 3 with K-1 credits in cents.** "add the amounts and enter the
   total on line 3" (`::part-ii-available-credit::b01`). No California text
   gives a rounding rule. Default: add with the cents, round only the total,
   as the federal rule says ("include cents when adding the amounts and round
   off only the total", `irs-1040-inst-2025::sec::rounding-off-to-whole::b01`).
   Dollars: $1,200.40 + $800.30 gives $2,001 (rounding each K-1 gives
   $2,000); $0.49 + $0.49 gives $1 (each rounded gives $0). The blind fill
   chose the same.
10. **Line 1 with cents.** Part I asks for the "Approved fair market value
    amount" (`::specific-line-instructions::b01`), and line 1 prints "00" for
    cents. Default: line 1 is the value rounded to the dollar, and line 2 is
    55% of that rounded line 1 (the form's arithmetic: "Multiply the amount
    on line 1", `::face-part-ii::b01`). Dollars: a $1,000.50 value gives line
    1 $1,001 and line 2 $551; 55% of the value with its cents ($550.275)
    would give $550. The blind fill chose the same.

## Gaps (unsupported, by design)

- Form 540NR: the credit goes on Form 540NR lines 58 to 60 with Schedule P
  (540NR) (`ca-540nr-booklet-2025::sec::natural-heritage-preservation::b01`),
  which the engine does not fill for this credit. Lines 7a, 7c and 8.
- A contribution or a K-1 credit through a disregarded entity
  (`::d-limitations::b02`, `::b03`): the tax figured twice. Lines 7a, 7c, 8.
- More than one contribution: "figure each contribution on a separate form"
  (`::specific-line-instructions::b01`); the engine fills one copy.
- Form 540 line 35 above $5,000,000: the business credit limit and FTB 3870.
- Schedule P (540) Section B2 past line 18 (with three other Section B2
  credits).
- Schedule CA line 12 column B when Schedule A line 14 is above 50% of
  federal AGI (California's contribution limit worksheet is not modeled).
- A carryover with no current form goes on FTB 3540 for repealed credits;
  this credit is current, so FTB 3503 takes a carryover alone (line 5).

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, Part I | stated rule (copied from the certificate) |
| Lines 1, 2, 4, 6 | stated rule (the form's arithmetic) |
| Line 3 | stated rule; doubt 1 |
| Line 5 | stated rule (as stated) |
| Line 7a | stated rule (Schedule P (540) column (b)); order of Section B2 is the author's decision (A135) |
| Line 7b | stated rule |
| Line 7c | own reading (doubt 5) |
| Line 8 | stated rule |
| Schedule CA line 12 and 14 column B | stated rule (FTB 3503); own reading for where (doubt 3) |
| Federal Schedule A line 12 reduction | stated rule (Pub. 526) with a published example |

## Second opinions

- **Blind fill** (13 cases, from the blank form, its instructions and the
  Schedule P (540) instructions, 2026-11-28): no dollar difference. The 29
  differences are all blank against 0: the blind fill leaves lines 3, 5 and
  7c blank when there is nothing to enter, where the comparison script wrote
  the pure functions' 0. Its dollar doubts are items 9 and 10 above; its
  other doubts are items 5 and 8.
- **PolicyEngine-US 2.154.2** (commit `c1fea42`, sparse checkout of
  `variables/gov/states/ca` and `parameters/gov/states/ca`, 2026-11-28): no
  variable or parameter for the Natural Heritage Preservation Credit or
  FTB 3503. Its California nonrefundable credits are the exemptions, the
  dependent care credit and the renter's credit. Nothing to compare.
- **IRS Direct File**: federal only; it has no California form. Nothing to
  compare.
