# FTB 3835 — open questions

No published example with numbers exists for this form: not in the
instructions, the Schedule P (540) instructions or the 540 booklets, and a
web search (ftb.ca.gov, ohp.parks.ca.gov, CTCAC) found only blank forms and
application forms. The rules were written before the California law file
was installed. R&TC section 17053.91 was read at the blind-fill
reconciliation (2026-11-28); what it adds is under each item below.

## Two texts conflict

- **A174, the order in Schedule P (540) Section B2.** Section B2 orders only
  limited carryovers before unlimited ones
  (`ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01`). The
  engine puts this credit after FTB 3592 (6-year carryover) and before FTB
  3503 (15 years): this credit carries 8 years
  (`ca-3835-inst-2025::sec::e-carryover::b01`; R&TC 17053.91(f)(2),
  `ca-rtc-2025::sec::s17053.91::f`). See the DECISION in `creditUsed.ts` and
  row A174 of docs/rule-decisions.md.

## Should we do this now

Each item is a default with no conflicting text, a gap, or a check. It is
done, or one sentence says why not.

1. **How much a qualified residence recaptures.** Done: the whole credit
   allowed. Text: "the credit can be recaptured if the taxpayer does not use
   the qualified residence as their principal residence within two years
   after the rehabilitation"
   (`ca-3835-inst-2025::sec::line-7-credit-recapture::b01`). No share is
   named, and the statute names none either: CTCAC shall "Establish
   procedures for the recapture of amounts allocated ... if the taxpayer does
   not use the qualified residence as their principal residence within two
   years" (`ca-rtc-2025::sec::s17053.91::h-5`). A CTCAC notice with a smaller
   amount would change line 7.
2. **The section 50(a) share for a disposition.** Done: the Form 4255 line
   15 table of section 50(a) (100, 80, 60, 40, 20, 0 by full years,
   `irs-4255-inst-2025::sec::line-15::b01`), counted from the first day of
   the month the building was placed in service, as Form 4255 line 10 says
   (`irs-4255-inst-2025::sec::line-10::b01`; Reg. 1.47-1(c)(1)(i),
   `cfr-26-2025::sec::s1.47-1::c-1`). The credit allowed is stated (the
   earlier returns' line 5a). The statute agrees: "the provisions of
   subsection (a) of Section 50 of the Internal Revenue Code shall apply"
   (`ca-rtc-2025::sec::s17053.91::k`). The first-of-month count was added at
   the tax review (2026-11-28): placed in service 2022-06-20 and sold
   2025-06-10 is 3 full years, 40%, not 60%.
3. **The carryover after a recapture.** Done (3835-F2): under IRC section
   50(a)(5) (via R&TC section 17053.91(k)), on a disposition recapture line 3
   reduces the stated prior-year carryover by the same IRC section 50(a)(1)(B)
   recapture percentage applied to line 7 (matching Form 4255), and waits while
   a recapture event is incomplete with carryover > 0.
4. **The $5,000 to $25,000 range of a residence credit.** Done: a stated
   2025 residence allocation outside it is asked again, never capped. Text:
   "for individual taxpayers the credit will be allowed: In the amount equal
   to or more than $5,000 but not exceeding $25,000"
   (`::important-information::b02`). CTCAC allocates inside it.
5. **The $200,000 MAGI limit and "once every ten taxable years".** Done
   (3835-F1, 3835-F4): R&TC section 17053.91(c)(3) disclaims any CTCAC
   eligibility determination. For an own qualified residence credit above 0,
   the engine checks IRC section 86(b)(2) MAGI <= $200,000 (R&TC section
   17053.91(b)(2)) and requires `priorResidenceCreditInLastNineYears` (R&TC
   section 17053.91(a)(3)(A)), disallowing line 1 when either fails while
   keeping prior-year line 3 carryover.
6. **The generating taxpayer on a joint return.** Done: the spouse the
   allocation names (taxpayer or spouse), with that person's SSN. Text:
   "Enter the name of the taxpayer that generated the tax credit ... Do not
   enter the word 'same'" (`::specific-line-instructions::b01`).
7. **The 20% / 25% rate.** Done: no rate applies. The form takes the CTCAC
   allocation (line 1), not the expenditures (`::important-information::b01`).
   The federal rehabilitation credit (Form 3468 Part VII) states its own
   expenditures; no cost is stated twice.
8. **Refundable.** Done: nothing is refundable. The form says "This credit
   is not refundable" (`::c-limitations::b02`). Line 5c is only the FTB 3870
   election for the $5,000,000 limit, a gap above it. No Form 540 payment
   line changes.
9. **The basis and deduction effect.** Done for a residence and a K-1
   credit; a gap for an own business or rental building. Text: "An expense
   deduction will not be allowed when a credit for that expense is allowed"
   (`::important-information::b02`). The instructions do not say the
   California basis goes down. The statute does: "If a credit is allowed
   under this section with respect to any property, the basis of that
   property shall be reduced by the amount of the credit allowed"
   (`ca-rtc-2025::sec::s17053.91::e`; the deduction rule is
   `::s17053.91::d`). This is a rule the instructions leave out, not a
   conflict; it is named for docs/law-findings.md. A qualified residence has
   no 2025 deduction to reduce (its basis matters at a sale); a K-1 credit's
   effect is in the entity's own figures.
10. **The end of a full year (blind case 10).** Done: the helper of Form 4255
    (`federal/4255/lines.ts`, `fullYearsBetween`), where a sale on the fifth
    anniversary of the month placed in service counts 5 full years, so 0%.
    Section 50(a)(1)(B) counts "within ... One full year after placed in
    service" (`usc-26-2025::sec::s50::a-1`), and Form 4255 says "Don't enter
    partial years" (`irs-4255-inst-2025::sec::line-12::b01`). Placed in
    service 2020-03-01 and sold 2025-03-01, a reading that puts the sale day
    inside year 5 gives 20% of a $50,000 credit, $10,000. The blind fill made
    the same choice.
11. **A credit that could not exist.** Not now: only an input that should
    not exist reaches it (a building placed in service before 2022 with a
    credit allowed). "A credit allowed under this section shall be claimed
    in the first taxable year in which the structure is placed in service"
    (`ca-rtc-2025::sec::s17053.91::f`); the credit runs "For each taxable
    year beginning on or after January 1, 2021"
    (`ca-rtc-2025::sec::s17053.91::text`), and it "was not funded, and
    cannot be claimed for tax year 2021"
    (`ca-3835-inst-2025::sec::important-information::b02`).
12. **The recapture of a partner or a shareholder.** Done: the partner
    states the credit allowed and the dates, and the engine figures the
    share. The partnership reports recapture on "Schedule K-1 (565), line
    20c" (`ca-3835-inst-2025::sec::line-7-credit-recapture::b02`). Changes
    dollars when the K-1 line 20c amount differs from the partner's own
    figure; a stated K-1 recapture amount would be a new field of the
    recapture fact.
13. **The recapture on Form 540NR.** Done at the tax review (2026-11-28):
    line 7 goes to Form 540NR line 73 ("Include the additional tax for
    credit recapture, if any, on line 73",
    `ca-540nr-booklet-2025::sec::line-73-other-taxes-and-credit-recapture::b02`),
    and line 74 waits while the recapture event is not complete.
14. **A golden with the credit on Schedule P (540).** Not now: the unit test
    `creditOrder.test.ts` locks code 243 on Section B2 lines 16 and 17, its
    amount and the tax FTB 3503 takes after it, and runs on every commit.
15. **The gaps (unsupported, with a reason).** Not now, each for the reason
    it prints: line 5a and the credit chain on a Form 540NR return or a
    return other than Form 540; a credit through a disregarded single member
    LLC (the tax figured twice, `::c-limitations::b01`); more than one
    confirmation number (one form each, `::specific-line-instructions::b02`;
    the first proposal below); an own building used in a business or rental
    (California depreciation; the second proposal below); Form 540 line 35
    above $5,000,000; Schedule P (540) lines 16 to 18 full. Line 5c takes
    the gap of line 5a in the same cases.

## Pattern change (Proposals for a discussion)

- **One FTB 3835 for each confirmation number.** Before: the engine fills
  one FTB 3835 and names a second confirmation number as a gap. After: the
  allocation fact becomes a family (`ca_historic_rehab_allocation.<slug>`)
  with a carryover and a recapture inside each, the form repeats with the
  copies mechanism of Form 3468 (`federal/3468/copies.ts`), and Schedule P
  (540) takes one line for the total (one code).
- **The California basis of a credited building.** Before: no fact joins a
  depreciable asset or a home sale to an FTB 3835 credit, so FTB 3885A and
  Schedule CA (540) do not take the basis less the credit
  (`ca-rtc-2025::sec::s17053.91::e`). After: an asset fact names the FTB
  3835 allocation it belongs to, and FTB 3885A and a 2025 sale on Schedule
  CA (540) take the California basis less the credit.

## Blind fill (2026-11-28)

A blind preparer filled 14 cases from the blank form and the instructions.
No line differs in dollars. 25 lines differ only as blank against 0, all
on lines that change no other line:

- Line 3 with no carryover: the engine prints 0, the blind fill blank.
- Line 5c with no FTB 3870 election: the engine prints 0, the blind fill
  blank ("If you make this election on form FTB 3870, enter the amount",
  `ca-3835-inst-2025::sec::line-5c-credit-amount-to-be-elected-as-refundable-in-future-years::b01`).
- Line 7 when a stated disposition recaptures 0%: the engine prints 0, the
  blind fill blank.

## Second opinions

- **PolicyEngine-US 2.154.3 (commit fa8c98f)** does not model this credit:
  its California tax variables and parameters
  (`variables/gov/states/ca/tax`, `parameters/gov/states/ca/tax`) have no
  historic rehabilitation credit. Nothing to compare.
- **IRS Direct File** is federal only and has no California credits.
- **R&TC 17053.91** (the statute, not another project) agrees with the
  constants: 20% and 25% (`::a-1`, `::a-2`), the $5,000 to $25,000
  residence range and once every 10 taxable years (`::a-3`), the $200,000
  MAGI limit (`::b-2`), the 7-year carryover after the first year, 8 in
  all (`::f`), section 50(a) recapture (`::k`) and the credit below the
  tentative minimum tax (`::l`).

## Confidence

| Field group                          | Confidence                                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------------------------- |
| Header                               | stated rule                                                                                 |
| Lines 1 to 4                         | stated rule (the form's arithmetic)                                                         |
| Line 5a                              | stated rule (Schedule P (540) column (b)); order: own reading (A174)                        |
| Lines 5b, 5c                         | stated rule; 5c above $5,000,000 unsupported                                                |
| Line 6                               | stated rule                                                                                 |
| Line 7                               | own reading (items 1 to 3, 10 to 12); first-of-month count: stated rule (Form 4255 line 10) |
| Form 540 line 63, Form 540NR line 73 | stated rule (`::line-7-credit-recapture::b02`)                                              |
