# FTB 3592 — open doubts

The form and its instructions are one PDF (`ca-3592-form-2025`). They publish
no example with numbers, and no other corpus document has one. Every rule
below is a stated rule or our own reading.

**Dates: what a 2025 return can claim.** The credit is "For taxable years
beginning on and after January 1, 2017, and before January 1, 2028"
(`ca-3592-form-2025::sec::b-description::b01`; R&TC 17053.87(a),
`ca-rtc-2025::sec::s17053.87::a`). So a 2025 return has a current credit
(lines 1a and 2) and a carryover (line 4), both on this form. FTB 3540 is for
credits whose program ended; it is not needed here.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in
`docs/rule-decisions.md`.

1. **Section B2 order (A151).** Schedule P (540) says to apply "credits with
   limited carryovers before credits with no limitation on carryover"
   (`ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01`) and does
   not order the limited ones among themselves. The engine puts this credit
   after the film, enterprise zone and TTA credits and before the passive
   credits. After the join with FTB 3503: before the natural heritage
   preservation credit (213), whose carryover runs 15 years, not six; the
   Credit Table prints College Access first too (A147). `creditUsed.ts`.
2. **Schedule CA line 11 column B (A152).** Schedule CA says to enter "the
   amount used to calculate the College Access Tax Credit"
   (`ca-540-sched-ca-inst-2025::sec::line-11-gifts-by-cash-or-check::b01`),
   the whole gift; Publication 526 cuts the federal deduction by the credit
   (`irs-pub-526-2025::sec::deductible-as::b04`, `::b05`). The engine takes
   off the stated part that federal line 11 holds, never more than line 11.
   `schedule-ca/collegeAccessGift.ts`. The blind fill's three doubts here
   (the contribution against the amount deducted, a stated part larger than
   line 11, a K-1 gift) all follow this decision (cases 9 to 12).

## Should we do this now

Each is done as a default, or not done for the reason given.

1. **Credit owner line. Done.** "Enter the name of the credit owner or the
   name of the entity that generated the tax credit ... If the name shown on
   the California return is the same name as the credit owner, enter 'same'"
   (`::specific-line-instructions::b01`). The text does not say which name to
   use with several sources. Default: the entity's name and number when one
   pass-through entity generated the whole credit (no certificate, no
   carryover, one K-1); otherwise "same". No dollars change.
2. **Lines 2, 4 and 6c at 0. Done.** The form says to skip lines 1a and 1b
   with only a pass-through credit, and says nothing about line 2 with none.
   Default: line 2, line 4 and line 6c print 0; line 1a is blank with no
   certificate. The blind fill left the three blank (28 lines over 13 cases);
   no text settles it and no dollars change.
3. **Line 4 carryover period. Done.** "The unused credit may be carried over
   for up to six years" (`::f-carryover::b01`). The form has no row that
   drops an expired part. Default: line 4 is the stated carryover still in
   its period, and line 7 follows the form's arithmetic. A part whose last
   year is 2025 stays in line 7. Changes 2026 dollars only for a carryover
   from 2019.
4. **Line 6c and the $5,000,000 limit. Not now.** Below the limit nothing is
   disallowed, so line 6c is 0. Above it (Form 540 line 35 over $5,000,000),
   the shared limit across every business credit is not figured: lines 6a,
   6c and 7 are unsupported. No 2025 return the engine covers reaches it (see
   the proposals below).
5. **Pass-through credit from a passive activity. Done.** FTB 3801-CR takes
   "credits from passive activities"
   (`ca-3801cr-inst-2025::sec::line-4a-through-line-4c::b01`). The CATC comes
   from a charitable gift, not from the activity's trade or business, and FTB
   3592 does not mention the passive rules. Default: the K-1 credit goes on
   line 2, not through FTB 3801-CR. Changes dollars only for a K-1 credit from
   a passive activity with no passive income.
6. **Federal deduction for the gift. Not now.** Publication 526 cuts the
   federal deduction by a state tax credit above 15% of the payment
   (`irs-pub-526-2025::sec::deductible-as::b04`, `::b05`). The engine takes
   `charitable.cash` as stated, so the federal cut is the taxpayer's answer;
   a check would need the gift itself as a fact, which no fact kind holds.
7. **Schedule CA line 11 with the 50% limit. Not now.** California's
   50%-of-AGI limit
   (`ca-540-sched-ca-inst-2025::sec::line-11-gifts-by-cash-or-check::b01`) is
   not modeled. Line 11 column B has a value only when the other gifts are at
   most 50% of federal AGI, where that limit cannot change the deduction.
   Above it the line keeps main's reason. Line 14 column B adds line 11's;
   lines 12 and 13 column B stay unsupported and read as blank, as line 17
   already reads them.
8. **Schedule CA (540NR) and Form 540NR. Not now.** Schedule CA (540NR) runs
   the same line 11 rule. The credit itself on Form 540NR is unsupported:
   Form 540NR lines 58 to 60 and Schedule P (540NR) have no rules for it.
9. **Rounding. Done.** FTB 3592 states no rounding rule; the face prints "00"
   cents. Default: the IRS rule of AGENTS.md (nearest dollar). Line 2 adds
   the K-1 credits with cents and rounds the total ("add the amounts and
   enter the total on line 2",
   `::line-2-pass-through-college-access-tax-credit::b01`). Two K-1 credits
   of $0.50 give line 2 of $1, not $2; a certificate of $15,000.50 gives line
   1a of $15,001. The blind fill used the same rule.
10. **Line 6a with no Schedule P (540). Done.** The limit is "your tax
    liability" (`::line-6a::b01`), and the credit "can reduce regular tax
    below the tentative minimum tax" (`::d-limitations::b02`). Line 6a is the
    smaller of line 5 and the tax left after the Section B2 credits before
    it, with no tentative minimum tax floor. One Section B2 credit does not
    attach Schedule P (540): it attaches for more than two credits or a
    Section A1, A2 or C credit (`ca-540-sched-p-inst-2025::sec::b-who-must-file::b01`).
11. **Other gaps. Not now.** Each is unsupported with a reason: a fiduciary
    or entity return (Form 541, 100, 100S, 565, 568), which the engine does
    not figure; a credit through a disregarded single member LLC or a
    prior-year carryover from one (the limit needs the tax figured with and
    without the LLC's income, `::d-limitations::b01` and R&TC 17039(g)(2);
    see the proposals below); more Section B2 credits than lines 16 to 19
    (no continuation statement is written).

## Pattern change

1. **The line 2 schedule.** Before: with more than one K-1 credit, line 2
   prints the total, and the facts hold each entity's name, number and
   credit, but nothing prints the schedule the line asks for, "listing the
   entity name, entity identification number, and credit amount"
   (`::line-2-pass-through-college-access-tax-credit::b01`). After: the
   engine would write attached statements as their own printed pages, for
   this line and for the other forms that ask for one (Form 8697 item C,
   Form 8824); no dollars change.

## Proposals for a discussion

- **The $5,000,000 business credit limit.** The limit is shared by every
  business credit on the return, so it needs one place that adds them and
  splits the disallowed part, with the FTB 3870 election; today every credit
  form makes the case above $5,000,000 unsupported.
- **A credit through a disregarded entity.** The limit is the regular tax
  with the entity's income less the tax without it, which needs the return's
  tax figured a second time without that income; the engine figures it once.

## Blind fill (2026-11-28)

A preparer filled 13 cases by hand from the form and its instructions only.
No dollar amount differs from the engine. The only differences are blank
against 0 (item 2 above).

## Second opinions

- PolicyEngine-US 2.154.2 (commit c1fea42a38),
  `variables/gov/states/ca` and `parameters/gov/states/ca`. Compared on
  2026-11-28. It does not model the College Access Tax Credit (no variable
  or parameter for it, CEFA or FTB 3592), so nothing was compared.
- IRS Direct File: federal only, no FTB 3592. Not compared. The repo names no
  other reference implementation for this form.

## Confidence

| Field group                  | Confidence                                                       |
| ---------------------------- | ---------------------------------------------------------------- |
| Header (taxpayer)            | stated rule                                                      |
| Credit owner                 | own reading (item 1)                                             |
| Lines 1a, 1b, 2, 3, 4, 5     | stated rule                                                      |
| Line 6a                      | stated rule (Schedule P column (b), or the tax left)             |
| Line 6b                      | stated rule ("If you are not a corporation, enter -0-")          |
| Line 6c                      | stated rule under the limit; unsupported above it                |
| Line 7                       | stated rule (the form's arithmetic)                              |
| Section B2 order             | own reading (the DECISION in `creditUsed.ts`)                    |
| Schedule CA line 11 column B | own reading (the DECISION in `schedule-ca/collegeAccessGift.ts`) |
