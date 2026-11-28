# FTB 3592 — open doubts

The form and its instructions are one PDF (`ca-3592-form-2025`). They publish
no example with numbers, and no other corpus document has one. Every rule
below is a stated rule or our own reading.

## Dates: what a 2025 return can claim

The credit is "For taxable years beginning on and after January 1, 2017, and
before January 1, 2028" (`ca-3592-form-2025::sec::b-description::b01`;
R&TC 17053.87(a), `ca-rtc-2025::sec::s17053.87::a`). So a 2025 return has a
current credit (lines 1a and 2) and a carryover (line 4), both on this form.
FTB 3540 is for credits whose program ended; it is not needed here.

## Doubts

1. **Credit owner line.** "Enter the name of the credit owner or the name of
   the entity that generated the tax credit ... If the name shown on the
   California return is the same name as the credit owner, enter 'same'"
   (`::specific-line-instructions::b01`). The text does not say which name
   to use with several sources. Default: the entity's name and number when
   one pass-through entity generated the whole credit (no certificate, no
   carryover, one K-1); otherwise "same". No dollars change.
2. **Line 2 with no K-1 credit.** The form says to skip lines 1a and 1b with
   only a pass-through credit, and says nothing about line 2 with none.
   Default: line 2 prints 0; line 1a is blank with no certificate. No dollars.
3. **Line 4 carryover period.** "The unused credit may be carried over for up
   to six years" (`::f-carryover::b01`). The form has no row that drops an
   expired part. Default: line 4 is the stated carryover still in its period,
   and line 7 follows the form's arithmetic. A part whose last year is 2025
   stays in line 7. Changes 2026 dollars only for a carryover from 2019.
4. **Line 6c and the $5,000,000 limit.** Below the limit nothing is disallowed,
   so line 6c is 0. Above it (Form 540 line 35 over $5,000,000), the shared
   limit across every business credit is not figured: lines 6a, 6c and 7 are
   unsupported. No 2025 return the engine covers reaches it.
5. **Pass-through credit from a passive activity.** FTB 3801-CR takes "credits
   from passive activities" (`ca-3801cr-inst-2025::sec::line-4a-through-line-4c::b01`).
   The CATC comes from a charitable gift, not from the activity's trade or
   business, and FTB 3592 does not mention the passive rules. Default: the
   K-1 credit goes on line 2, not through FTB 3801-CR. Changes dollars only
   for a K-1 credit from a passive activity with no passive income.
6. **Federal deduction for the gift.** Publication 526 cuts the federal
   deduction by a state tax credit above 15% of the payment
   (`irs-pub-526-2025::sec::deductible-as::b04`, `::b05`). The engine takes
   `charitable.cash` as stated, so the federal cut is the taxpayer's answer.
   Schedule CA line 11 column B then takes the stated College Access part out
   (the DECISION in `schedule-ca/collegeAccessGift.ts`).
7. **Schedule CA line 11 with the 50% limit.** California's 50%-of-AGI limit
   (`ca-540-sched-ca-inst-2025::sec::line-11-gifts-by-cash-or-check::b01`) is
   not modeled. Line 11 column B has a value only when the other gifts are at
   most 50% of federal AGI, where that limit cannot change the deduction.
   Above it the line keeps main's reason. Line 14 column B adds line 11's;
   lines 12 and 13 column B stay unsupported and read as blank, as line 17
   already reads them.
8. **Schedule CA (540NR).** It runs the same line 11 rule. The credit itself
   on Form 540NR is unsupported (Form 540NR and Schedule P (540NR) have no
   rules for it).

## Gaps (unsupported, with a reason)

- Form 540NR return: line 6a (and 6c, 7) — Form 540NR lines 58 to 60 and
  Schedule P (540NR) are not filled for this credit.
- A fiduciary or entity return (Form 541, 100, 100S, 565, 568).
- A credit through a disregarded single member LLC: the limit needs the tax
  figured with and without the LLC's income (`::d-limitations::b01`).
- Form 540 line 35 above $5,000,000 (doubt 4).
- More Section B2 credits than lines 16 to 18 (line 19 is not filled).

## Confidence

| Field group | Confidence |
| --- | --- |
| Header (taxpayer) | stated rule |
| Credit owner | own reading (doubt 1) |
| Lines 1a, 1b, 2, 3, 4, 5 | stated rule |
| Line 6a | stated rule (Schedule P column (b), or the tax left) |
| Line 6b | stated rule ("If you are not a corporation, enter -0-") |
| Line 6c | stated rule under the limit; unsupported above it |
| Line 7 | stated rule (the form's arithmetic) |
| Section B2 order | own reading (the DECISION in `creditUsed.ts`) |
| Schedule CA line 11 column B | own reading (the DECISION in `schedule-ca/collegeAccessGift.ts`) |
