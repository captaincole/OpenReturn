# FTB 3503 — open questions

FTB 3503 gives a California credit of 55% of the value of property given with
the Wildlife Conservation Board's (WCB) approval. The form holds its own
instructions (`ca-3503-form-2025`). No published example with numbers exists:
the form, its instructions, the Form 540 and Schedule P (540) booklets have
none. The tests are limit tests and the made-up taxpayer `kari`.

## Two texts conflict

1. **Where the credit goes in Schedule P (540) Section B2.** Section B2 lets
   the taxpayer choose the order of the credits
   (`ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01`). Decided:
   after the motion picture, enterprise zone, TTA and College Access (FTB
   3592, a 6-year carryover) credits, before the passive credits. `DECISION`
   comment in `creditUsed.ts`; row A147 in
   `docs/rule-decisions.md`.
2. **Pass-through: credit or value (instructions against the statute).** The
   form's line 3 takes the "Pass-through Natural Heritage Preservation
   Credit(s) from Schedule K-1"
   (`ca-3503-form-2025::sec::face-part-ii::b01`), and the instructions say
   "The credit of any qualified contribution passes through"
   (`::c-qualifications::b01`). R&TC 17053.30(c) says "the fair market value
   of any qualified contribution ... shall be passed through"
   (`ca-rtc-2025::sec::s17053.30::c`). The form's instructions decide: line 3
   takes the credit the K-1 prints. Dollars: none, except rounding (55% of a
   share of the value is the share of the credit). For `docs/law-findings.md`.

## Should we do this now

3. **The federal deduction of the same property.** Done. "This credit is in
   lieu of any other state tax credit or deduction that the taxpayer would
   otherwise be allowed for the contributed property" (`::d-limitations::b03`;
   R&TC 17053.30(e)). The Schedule CA (540) instructions name no adjustment
   for it (`ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01`),
   so they do not conflict. Schedule CA line 12 column B takes out the
   federal deduction of the property the contribution fact names (and line
   14 column B totals it). The federal deduction itself is first reduced by
   the credit, as Pub. 526 says for any state tax credit above 15% of the
   value (`irs-pub-526-2025::sec::deductible-as::b04`, `::b05`). Dollars: in
   `kari` $67,500 off the California deduction.
4. **The credit the gift states.** Done. The gift fact states the credit
   that reduces the federal deduction (`stateTaxCredit`). Pub. 526 reduces
   the deduction by the whole credit "you receive or expect to receive ...
   even if you can't claim the state tax credit in the year" (`::b04`), so
   the stated credit must be this form's line 2 for the same property. When
   it is more than $1 away from line 2, FTB 3503 asks for the gift again and
   Schedule CA line 12 column B waits. Example: in `kari`, a stated $23,936
   (the part line 7a uses) would give Schedule A line 12 $126,064 instead of
   $67,500; the engine now asks for the gift. Federal Schedule A still reads
   the stated value: the federal form never reads a California fact.
5. **Acceptance date and the taxable year.** Done. The credit is for a
   contribution "made ... by the taxpayer during the taxable year"
   (`ca-rtc-2025::sec::s17053.30::a`); Part I asks for the "Date donation was
   accepted" (`::face-part-i::b01`). A contribution whose acceptance date is
   not in 2025 is a gap on lines 1 and 2 (its unused credit belongs in line
   5). Dollars: none for a 2025 gift accepted in 2025.
6. **The credit from a pass-through entity's gift.** Not now: the entity's
   own contribution reaches the owner's federal Schedule A through the K-1,
   which the engine does not route (a noncash K-1 contribution is a gap on
   Schedule A), so line 3's credit makes no Schedule CA adjustment. A K-1
   noncash contribution would need it.
7. **Line 7c below the limit.** Done. Line 7c is the credit disallowed by
   the $5,000,000 limit and elected refundable (`::line-7c::b01`). 0 when
   Form 540 line 35 is at or under $5,000,000 (nothing is disallowed); a gap
   above it, with line 7a (the engine does not share the limit among the
   business credits). Dollars: none under the limit.
8. **Lines 1 and 2 with no contribution.** Done. With only a pass-through
   credit or a carryover, Part I and lines 1 and 2 are blank, and line 4 is
   line 3. Dollars: none.
9. **Line 7b.** Done. "If you are not a corporation, enter 0" (the form):
   always 0 for a Form 540 filer.
10. **Expired carryover.** Guarded: a carryover lasts 8 years (gifts before 2015) or 15 years (`::f-carryover::b01`; R&TC 17053.30(d)). Post-2015
    credits cannot expire before 2030. An optional boolean
    (`ca_natural_heritage.carryover_pre_2015`) flags pre-2015 carryovers,
    which may also have been extended by prior $5,000,000 limitation years;
    when set, line 5 and lines 6–8 return an unsupported gap. Still a gap
    (2026-12-10): with no limitation, every credit before 2015 ended by 2022
    and must come off line 5, but its amount is not in any fact. A yes/no
    answer cannot settle it; the amount before 2015 (and, after a
    limitation, its extended last year) would.
11. **Line 3 with K-1 credits in cents.** Done. "add the amounts and enter
    the total on line 3" (`::part-ii-available-credit::b01`). No California
    text gives a rounding rule. The engine adds with the cents and rounds
    only the total, as the federal rule says ("include cents when adding the
    amounts and round off only the total",
    `irs-1040-inst-2025::sec::rounding-off-to-whole::b01`). Dollars: $1,200.40
    - $800.30 gives $2,001 (rounding each K-1 gives $2,000). The blind fill
      chose the same.
12. **Line 1 with cents.** Done. Part I asks for the "Approved fair market
    value amount" (`::specific-line-instructions::b01`), and line 1 prints
    "00" for cents. Line 1 is the value rounded to the dollar, and line 2 is
    55% of that rounded line 1 (the form's arithmetic: "Multiply the amount
    on line 1", `::face-part-ii::b01`). Dollars: a $1,000.50 value gives line
    1 $1,001 and line 2 $551. The blind fill chose the same.
13. **The line 3 schedule.** Not now: with more than one entity, the
    instructions say "Attach a schedule showing the names and identification
    numbers of the entities" (`::part-ii-available-credit::b01`). The engine
    adds the credits on line 3 and keeps each entity's name and number in
    its fact, but prints no attached statement; the engine has no
    attached-statement output for a California form yet.
14. **More than one contribution.** Not now: "figure each contribution on a
    separate form FTB 3503" (`::specific-line-instructions::b01`). The copies
    mechanism could print one form per contribution, but no text says which
    copy carries line 3 and line 5 or how Schedule P (540) takes one code 213
    row from several copies. A named gap until a scenario needs it.
15. **Form 8283 Section B for the land.** Not now: the land is over $5,000,
    so it belongs in Form 8283 Section B (an appraised gift), which the
    engine does not fill (every Section B field is unsupported on main). The
    deduction itself (column (i)) reaches Schedule A line 12. Section B is
    Form 8283's own work, not this form's.

Gaps (unsupported, by design):

- Form 540NR: the credit goes on Form 540NR lines 58 to 60 with Schedule P
  (540NR) (`ca-540nr-booklet-2025::sec::natural-heritage-preservation::b01`),
  which the engine does not fill for this credit. Lines 7a, 7c and 8.
- Credits through more than one disregarded LLC (`::d-limitations::b02`;
  R&TC 17039(g)(2)): no credit fact names its LLC. Line 7a. Done since
  2026-12-10 for one LLC: a contribution, a K-1 credit or a carryover through
  it is limited to the stated tax on the LLC's income,
  `ca_disregarded_entity.tax_on_income` (decisions facts-5 and facts-6), and
  line 7a waits for it.
- A prior-year carryover that includes a pre-2015 credit (item 10). Lines 5–8.
- More than one contribution (item 14).
- Form 540 line 35 above $5,000,000: the business credit limit and FTB 3870.
- Schedule P (540) Section B2 past line 19 (with four other Section B2
  credits before FTB 3503; the engine writes no continuation statement).
- Schedule CA line 12 column B when Schedule A line 14 is above 50% of
  federal AGI, when conservation plus capital gain gifts exceed 30% of
  federal AGI, or when federal AGI limits reduced Schedule A line 12 while
  other noncash gifts exist (California's contribution limit worksheet is not
  modeled).
- A carryover with no current form goes on FTB 3540 for repealed credits;
  this credit is current, so FTB 3503 takes a carryover alone (line 5).

## Pattern change

None. The gift fact gained one optional field (`stateTaxCredit`), and the
contribution fact names its gift by key, as other facts name a related fact;
neither changes how facts or forms work.

## Confidence

| Field group                          | Confidence                                                                                     |
| ------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Header, Part I                       | stated rule (copied from the certificate)                                                      |
| Lines 1, 2, 4, 6                     | stated rule (the form's arithmetic)                                                            |
| Line 3                               | stated rule; item 2                                                                            |
| Line 5                               | stated rule (as stated)                                                                        |
| Line 7a                              | stated rule (Schedule P (540) column (b)); order of Section B2 is the author's decision (A147) |
| Line 7b                              | stated rule                                                                                    |
| Line 7c                              | own reading (item 7)                                                                           |
| Line 8                               | stated rule                                                                                    |
| Schedule CA line 12 and 14 column B  | stated rule (FTB 3503); own reading for where (item 3)                                         |
| Federal Schedule A line 12 reduction | stated rule (Pub. 526) with a published example                                                |

## Second opinions

- **Blind fill** (13 cases, from the blank form, its instructions and the
  Schedule P (540) instructions, 2026-11-28): no dollar difference. The 29
  differences are all blank against 0: the blind fill leaves lines 3, 5 and
  7c blank when there is nothing to enter, where the comparison script wrote
  the pure functions' 0. Its dollar doubts are items 11 and 12 above; its
  other doubts are items 7 and 10.
- **PolicyEngine-US 2.154.2** (commit `c1fea42`, sparse checkout of
  `variables/gov/states/ca` and `parameters/gov/states/ca`, 2026-11-28): no
  variable or parameter for the Natural Heritage Preservation Credit or
  FTB 3503. Its California nonrefundable credits are the exemptions, the
  dependent care credit and the renter's credit. Nothing to compare.
- **IRS Direct File**: federal only; it has no California form. Nothing to
  compare.
- **Second review pass** (2026-11-28): Schedule S line 2, FTB 3801-CR and
  FTB 3804-CR with this credit are checked by hand in
  `tests/unit/state/ca/3503/otherCredits.test.ts` (domon and leonin with a
  carryover added).
