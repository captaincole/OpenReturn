# FTB 3835 — open questions

No published example with numbers exists for this form: not in the
instructions, the Schedule P (540) instructions or the 540 booklets, and a
web search (ftb.ca.gov, ohp.parks.ca.gov, CTCAC) found only blank forms and
application forms. The California law file was not installed, so R&TC
sections 17053.91 and 23691 were not read.

## Decided by the author (docs/rule-decisions.md)

- **A153, the order in Schedule P (540) Section B2.** After FTB 3592 (6-year
  carryover), before FTB 3503 (15 years): this credit carries 8 years
  (`ca-3835-inst-2025::sec::e-carryover::b01`). See the DECISION in
  `creditUsed.ts`.

## Defaults with no conflicting text

1. **How much a qualified residence recaptures.** Text: "the credit can be
   recaptured if the taxpayer does not use the qualified residence as their
   principal residence within two years after the rehabilitation"
   (`ca-3835-inst-2025::sec::line-7-credit-recapture::b01`). No share is
   named. Default: the whole credit allowed. Changes dollars: yes, if the
   statute names a share.
2. **The section 50(a) share for a disposition.** Text: "refer to IRC Section
   50(a) for additional recapture rules" (`::line-7-credit-recapture::b01`).
   Default: the Form 4255 line 15 table of section 50(a) (100, 80, 60, 40,
   20, 0 by full years, `irs-4255-inst-2025::sec::line-15::b01`), from the
   date placed in service. The credit allowed is stated (the earlier returns'
   line 5a). Changes dollars: no, if section 50(a) is the whole rule.
3. **The carryover after a recapture.** Form 4255 also takes the recaptured
   share off an unused carryover. FTB 3835 says nothing. Default: the stated
   line 3 carryover is the one left after the recapture. Changes dollars:
   only when a recaptured credit still has a carryover.
4. **The $5,000 to $25,000 range of a residence credit.** Text: "for
   individual taxpayers the credit will be allowed: In the amount equal to or
   more than $5,000 but not exceeding $25,000"
   (`::important-information::b02`). CTCAC allocates inside it. Default: a
   stated 2025 residence allocation outside it is asked again, never capped.
   Changes dollars: no.
5. **The $200,000 MAGI limit and "once every ten taxable years".** Text:
   `::b-definitions::b01`, `::important-information::b02`. Neither MAGI nor
   the ten years is defined on the form, and CTCAC checks both before it
   allocates. Default: not checked by the engine. Changes dollars: no.
6. **The generating taxpayer on a joint return.** Text: "Enter the name of
   the taxpayer that generated the tax credit ... Do not enter the word
   'same'" (`::specific-line-instructions::b01`). Default: the spouse the
   allocation names (taxpayer or spouse), with that person's SSN. Changes
   dollars: no.
7. **The 20% / 25% rate.** Text: `::important-information::b01`. The form
   takes the CTCAC allocation (line 1), not the expenditures, so the engine
   applies no rate. The federal rehabilitation credit (Form 3468 Part VII)
   states its own expenditures; no cost is stated twice. Changes dollars: no.
8. **Refundable.** The form says "This credit is not refundable"
   (`::c-limitations::b02`). Line 5c is only the FTB 3870 election for the
   $5,000,000 limit, a gap above it. No Form 540 payment line changes.
9. **The basis and deduction effect.** Text: "An expense deduction will not
   be allowed when a credit for that expense is allowed"
   (`::important-information::b02`). The text does not say the California
   basis goes down. Defaults: a qualified residence has no 2025 deduction to
   reduce (its basis matters at a sale); a K-1 credit's effect is in the
   entity's own figures; an own building used in a business or rental is a
   named gap on line 5a (below).

## Gaps (unsupported, with a reason)

- Line 5a and the credit chain: a Form 540NR return; a return other than
  Form 540; a credit through a disregarded single member LLC (the tax figured
  twice, `::c-limitations::b01`); more than one confirmation number (one form
  each, `::specific-line-instructions::b02`); an own building used in a
  business or rental (California depreciation); Form 540 line 35 above
  $5,000,000; Schedule P (540) lines 16 to 18 full.
- Line 5c: the gap of line 5a's credit in the same cases.
- Form 540NR line 73 (the recapture on a nonresident return) is not filled.

## Proposals for a discussion

- **One FTB 3835 for each confirmation number.** The form needs copies, as
  Form 3468 has (`federal/3468/copies.ts`). The allocation fact would become
  a family (`ca_historic_rehab_allocation.<slug>`), with a carryover and a
  recapture inside each, and Schedule P (540) would take one line for the
  total (one code). That changes how this form is evaluated, so it waits.
- **The California basis of a credited building.** A depreciable asset fact
  could name the FTB 3835 allocation it belongs to, so FTB 3885A takes the
  California basis less the credit when the statute says so. That needs
  R&TC 17053.91 read first.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header | stated rule |
| Lines 1 to 4 | stated rule (the form's arithmetic) |
| Line 5a | stated rule (Schedule P (540) column (b)); order: own reading (A153) |
| Lines 5b, 5c | stated rule; 5c above $5,000,000 unsupported |
| Line 6 | stated rule |
| Line 7 | own reading (defaults 1 to 3) |
| Form 540 line 63 | stated rule (`::line-7-credit-recapture::b02`) |
