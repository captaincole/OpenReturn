# Form 8283: open doubts

Each item is a place where the form and its instructions do not settle a rule. The items keep their numbers; the tables below cite them.

## Two texts conflict

Decided by the author, with a row in `DECISIONS.md` and a `DECISION` comment.

16. **More rows than a part prints: one form or two.** The similar-items rule reads "you may attach a single Form 8283 with respect to all similar items of property contributed to the same donee" (`irs-8283-inst-2025::sec::similar-items-of-property::b01`), and the Section A header says "If you need more space, attach a statement" (`irs-8283-face-2025::sec::face-header::b01`). A blind preparer read these as one form with a statement for six rare books (Section B) and five bags of clothing (Section A). The engine prints a second form (decision 8283-1, `copies.ts`). Changes no dollars.
19. **The $500 test: of all gifts or of each gift.** The form's header tests the total; the instructions test each gift. The engine follows the form's header (decision 8283-2, `resolveInfo.ts`). Changes no dollars.

## Should we do this now

1. **Art box a or c: which amount meets $20,000?** The box reads "Art (contribution of $20,000 or more)"; the instructions say "If your deduction for art is $20,000 or more" (`irs-8283-inst-2025::sec::part-i-information-on-donated-property::b01`). Neither says whether a group of similar items counts together. Done: the item's or the group's deduction, all donees together, as the $5,000 test counts it (`::which-sections-to-complete::b01`). Changes no dollars.
2. **Part V date received.** The donee writes "the following date" (`::part-v-donee-acknowledgment::b01`). Done: the engine prints the date the donor states from the signed acknowledgment (`doneeAcknowledgment.dateReceived`), not the contribution date. Changes no dollars.
4. **Part V's unrelated use question for several items.** Done: Yes when any item goes to an unrelated use; the box waits while one item has no answer. Changes no dollars on the form; the answer itself reduces tangible personal property to basis (item 6).
5. **Part III entries.** Done: each gift fact is one item, so a row appraised at $500 or less prints "Property A" (`::part-iii-taxpayer-donor-statement::b02`). A fact that describes a whole set (a stereo system, "items in a set are considered one item") is one item too. Changes no dollars.
6. **Unrelated use: which property is tangible personal property.** Pub. 526 reduces tangible personal property put to an unrelated use to basis (`irs-pub-526-2025::sec::capital-gain-property::b02`, `::b04`). Done: every property type except real estate, conservation contributions, securities, digital assets and intellectual property counts as tangible personal property, "other" included. Changes dollars only for a gift whose `unrelatedUse` is true.
7. **A partial interest: whose basis.** For a partial interest, columns (d) to (f) describe the entire property (`irs-8283-inst-2025::sec::line-3::b02`), so `costBasis` is the entire property's. Done: a reduction to basis reads `partialInterest.contributedInterestBasis` and waits without it. Changes dollars only when a reduction applies to a partial interest.
8. **An additional fractional interest.** Pub. 526 values a later fractional gift at the smaller of the FMV at the first gift and now (`irs-pub-526-2025::sec::fractional-interest-in-tangible-personal::b01`). Done: the engine applies it to a partial interest in tangible personal property with a prior-year deduction (line 4b(2) above 0), from the stated `partialInterest.valueAtInitialContribution`, and waits without it (`deduction.ts` `contributionValue`). Column (c) stays the appraised FMV. Not now: a prior gift deducted at $0 does not mark the gift as additional, and a remainder or other non-fractional partial interest with a prior deduction is treated as fractional too; both need a fact that says which kind of partial interest it is. Example: 30% given in 2024 for $18,000, 30% more now appraised at $27,000: line 4b(1) and Schedule A line 12 are $18,000, not $27,000.
9. **Line 4e on two lines.** Done: the first widget is short, so the engine fills it with whole words up to 24 characters and puts the rest on the second line. Changes no dollars.
10. **A pass-through member's columns.** Done: column (c) is the entity's total appraised FMV (`::line-3::b02`); columns (d) to (f) come from the fact as stated, which describes the entity's acquisition (`::line-3::b02`: "both the entity and its members should enter information about the pass-through entity's acquisition"). Part V is blank on a member's form (`::part-v-donee-acknowledgment::b02`). Changes no dollars.
11. **The 170(h)(7) disallowance of a pass-through conservation contribution.** The test is at the entity, against the sum of every ultimate member's relevant basis (`::deduction-for-donation-of-inventory::b04`–`b05`). Not now: a member has only its own share and basis, so the engine takes the K-1 share as stated. Changes dollars only for an entity that fails the test, which its K-1 should already show.
13. **The other capital gain property reductions.** Done (law audit 8283-F10): a private nonoperating foundation (`privateNonoperatingFoundation`, asked when `fiftyPercentOrganization` is false), the 50% limit election (`decisions.charitable.capital_gain_fifty_percent_election`, for gifts to 50% limit organizations, as Pub. 526 and the regulation's "30-percent capital gain property" read section 170(b)(1)(C)(iii)), taxidermy (`preparedByDonor`), and a disposal in the year without certification (`disposedWithoutCertification`) each limit the gift to basis (`reductions.ts`). Not now: publicly traded stock counts as qualified appreciated stock with no test of the 10% rule (`usc-26-2025::sec::s170::e-5-C`): stock of a corporation of which the donor and family gave more than 10% to private foundations. Changes dollars only for such a donor.
14. **The COGS test of section 170(e)(3).** The inventory rule for the must-file test (`::fair-market-value-fmv::b04`–`b05`) is for C corporations. Not now, and not later: the filer here is an individual. Changes no dollars.
15. **A fractional interest after a gift to another donee.** Pub. 526: "You can't deduct a charitable contribution of a fractional interest in tangible personal property unless all interests in the property are held immediately before the contribution by: You, or You and the qualifying organization receiving the contribution" (`irs-pub-526-2025::sec::fractional-interest-in-tangible-personal::b01`). A gift with `partialInterest.priorYearDonee` (a prior donee that is not this gift's donee) may then deduct nothing. Not now: the fact does not say whether the interest is fractional or whether the other donee still holds its interest. Changes dollars when it applies.
17. **A member's art box.** A member checks "the same box as indicated on the Form 8283 received from the contributing entity" (`irs-8283-inst-2025::sec::line-2::b03`). Done: the fact holds the entity's total appraised FMV (column (c)), not the box, so the engine checks 2a when that value is $20,000 or more (`copies.ts` `lineTwoBox`). An entity that deducted art below its appraisal (reduced to basis) may have checked 2c. Changes no dollars.
18. **A member's must-file test.** A member files for any share when the entity's contribution is over $500 (`irs-8283-inst-2025::sec::business-entities::b02`). Done: the engine files the form for every gift fact with `passThrough`, since that fact copies the entity's Form 8283, which the entity files only for noncash gifts over $500 (`::business-entities::b01`). Changes no dollars: Schedule A line 12 counts the share either way.
20. **Other ordinary income property.** Done (law audit 8283-F8, F9): a work the donor created or received from its creator (`preparedByDonor`) is limited to basis, and business property is reduced by the ordinary income from depreciation (`depreciationRecapture`), each asked only of a gift that may have gained in value (`reductions.ts`). Example: a painting the donor made, worth $8,000 with $300 of materials, deducts $300, not $8,000.

## Pattern change

3. **One appraiser and one acknowledgment for a form of several items.** Before: a group of similar items to one donee shares one form, and the engine reads Part IV and Part V from the first item that holds them; items that name different appraisers make Part IV a gap, because "all the appraisers must sign the appraisal and Part IV" (`::part-iv-declaration-of-appraiser::b02`) and the form has one Part IV. After: the engine would print an attached statement with the second appraiser's Part IV (and a Part II statement for two partial interests on one form), which needs a way to print a statement, a pattern no form has yet.
12. **A K-1 noncash contribution and a gift fact.** Before: a K-1's noncash contribution code is unsupported on Schedule A (`federal/passThrough/routing.ts`, line 11), and a member records the share as a gift fact with `passThrough`, which reaches line 12; the two never both count, because line 11 is a gap with a noncash code. After: the K-1 code would route to Form 8283 and its gift fact, so one input carries the share; that changes the pass-through routing layer.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Section A line 1, every row and column | published example with numbers (vehicle, ordinary income stock), stated rule for the rest |
| The deduction: bargain sale | published example with numbers (Pub. 526 bargain-sales::b02) |
| The deduction: unrelated use | stated rule |
| Which section, and the forms (copies) | published examples (books to three colleges, six rare books), stated rule |
| Header: the donating entity and the family box | stated rule |
| Section B line 2 | stated rule; art $20,000 by own reading (doubts 1 and 17) |
| Section B line 3 columns (a)–(i) | stated rule; member columns by own reading (doubt 10) |
| Part II lines 4a–5c | stated rule; 4e split by own reading (doubt 9) |
| Part III | published example (books, one at $400) |
| Part IV | stated rule; one appraiser by own reading (doubt 3) |
| Part V | stated rule; date and several items by own reading (doubts 2 and 4) |
| Part II for two properties, Part IV for two appraisers | unsupported for that case: the instructions ask for a statement or a second signer |

## Proposals for a discussion

- Print an attached statement for a second Part II property or a second appraiser on one Form 8283 (doubt 3).
- Route a K-1 noncash contribution code to a gift fact with `passThrough` (doubt 12).

## Second opinions

- **PolicyEngine-US 2.155.7** (commit edf32cac4b, 2026-11-30): it does not model Form 8283. Its noncash gifts are input amounts (`charitable_non_cash_donations`, split by the 50% and capital gain buckets) that go straight to the Schedule A income limits (`charitable_deduction.py`). It has no $500, $5,000 or $20,000 test, no vehicle, bargain sale, unrelated use or fractional interest rule, and no constant of this form. Nothing to compare.
- **IRS Direct File**: it did not support itemized deductions, so it has no Form 8283 logic. Not compared.
- **Blind fill (15 cases)**: one dollar difference, a later fractional interest (doubt 8), where the blind fill was right and the engine now follows Pub. 526. The other differences change no dollars: the count of forms for more rows than a part prints (doubt 16), column (g) printed for a $300 item of a $1,500 group (the note says such an item does not have to complete it, so the stated basis may print), and a member's count of forms (the copy of the entity's Form 8283 that a member attaches is not a form the engine prints).

## Required attachments (2026-12-10)

- **Done:** the signed appraisal is a required attachment (`requiredAttachments.ts`) for art deducted at $20,000 or more, for clothing or a household item below good used condition deducted at over $500, and for an item or group deducted at more than $500,000.
- **Open: an easement on the exterior of a historic district building.** "You must include the qualified appraisal, photographs, and certain other information with your return" (`irs-8283-inst-2025::sec::part-i-information-on-donated-property::b02`). The gift fact does not say that a conservation gift is such an easement, so no attachment is declared.
- **Done: a gift through a pass-through entity.** The member attaches a copy of the entity's Form 8283 (`::business-entities::b02`), one for each entity, and no appraisal (decision 8283-3).
- **Open: an upper-tier entity.** The member also attaches "the Form 8283 from any other pass-through entities between you and the donating entity" (`::business-entities::b02`). The gift fact names only the donating entity, so no attachment is declared for the entities between.
- **Open: the photograph of art.** "For individual objects valued at $20,000 or more, a photograph must be provided upon request" (`::b01`). It is not attached to the return, so it is not declared.
