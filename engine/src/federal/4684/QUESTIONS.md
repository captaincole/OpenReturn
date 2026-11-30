# Form 4684: open questions

Each item is a place where the form and its instructions do not settle a rule. Each says what the engine does and whether it changes dollars.

## Questions

1. **A fraud loss without Section C: where line 19 names the conductor.** Text: "you must enter the name, taxpayer identification number (if known), and address (if known) of the individual or entity that conducted the fraudulent arrangement. Complete the rest of Section B, Part I" (`irs-4684-inst-2025::sec::line-19::b01`). The form has no box for them. Default: they follow Property A's description on line 19. No dollars.
2. **The holding period of a Section C loss.** Text: "you must allocate the amount between lines 29 and 34 according to how long you held each property" (`irs-4684-inst-2025::sec::line-28::b01`). Section C has no dates. Default: the scheme fact states `heldMoreThanOneYear`, and all of line 51 goes on line 34 or on line 29. Dollars only when Part II also has gains: a long-term loss nets against them on lines 36 and 37, a short-term one goes to Schedule A through line 32.
3. **Lines 45 and 51 below zero.** Line 45 is "the excess, if any" of the investments over the withdrawals (Rev. Proc. 2009-20, section 4.06(1)). Line 51 has no such words. Default: neither line is less than 0. No dollars: a negative amount is no deduction.
4. **Line 46's test.** The form: 0.95 "if you have no potential third-party recovery". Part II's declaration: "I have not pursued and do not intend to pursue any potential third-party recovery". Default: the fact states whether the taxpayer pursues one (`pursuesThirdPartyRecovery`). No dollars.
5. **A Section A net gain: the holding period of each property.** Text: "Combine your short-term gains with your short-term losses ... Schedule D (Form 1040), line 4", the long-term ones on line 11 (`irs-4684-inst-2025::sec::line-15::b01`). Default: each property states `heldMoreThanOneYear`, asked only for a net gain. An event's line 12 takes the holding period of its loss properties. When those differ, the instructions do not say how the $100 reduction splits: the Schedule D lines are a gap (`MIXED_PERIOD_GAP`). Dollars: the split between short-term and long-term.
6. **Signs.** Lines 31 and 38a print a loss with a minus sign; the loss columns of lines 29, 30, 34 and 35, and lines 32, 37 and 38b, print a positive amount, since the form prints the parentheses. Form 4797 line 18a prints a positive amount, as line 11 does. No dollars.
7. **Section D with more than one election.** Each of lines 52–54 has two printed lines. Default: the first event on the first line, the others on the second, joined by "; ". Line 52 adds the FEMA number in parentheses. No dollars.
8. **Line 22 when the amount received is less than line 20.** Default: 0, as line 4 ("don't enter less than zero", `irs-4684-inst-2025::sec::line-4::b01`). The column still has no loss: lines 23–27 are skipped because line 21 is more than line 20. No dollars on Form 4684; the later-year gain is not modeled.
9. **Property used as an employee.** Its loss "cannot be deducted or applied in the netting process" (`section-b-business-and-income-producing::b01`). Default: such property has no use value and is not recorded. A gain on it is not modeled.

## Blank by rule

- Page 2's header: "Do not enter name and identifying number if shown on other side." Page 1 always shows them.
- Section D Part II (lines 55–57): attached "to your amended return" (`part-ii-revocation-of-prior-election::b01`); the engine prepares the original return.
- Line 33 with Part II figured: a gain that recapture reaches is a gap (below), so the line has no amount.

## Proposals for a discussion

- **Form 4797 Part III for a casualty gain (line 33).** A gain on property held more than 1 year that is subject to recapture goes through Form 4797 Part III, and line 32's casualty part comes back to line 33 (`line-33::b01`). The engine's Part III takes sales only. Today: the Part I is a gap (`RECAPTURE_GAP`). Proposal: let a business casualty property carry the Part III answers a sale has (kind, depreciation) and place it in Part III as an involuntary conversion.
- **A home used for business or rented out (line 27).** Line 27 is Form 8829 line 35, or a section 280A(c)(5) statement (`home-used-for-business-or-rented-out::b01`). Form 8829's casualty lines are not modeled. Today: line 27 and Part II are a gap (`HOME_GAP`). Proposal: link the casualty to Form 8829 lines 9, 29 and 35.
- **QBI and Form 8960.** The casualty fact names no Schedule C business or rental. When Form 4797 takes a line 3 or line 14 amount, its activities carry a gap (`4797/casualty.ts`), so QBI and Form 8960 line 5b are a gap. With no Form 4797, Schedule 1 line 4 takes the amount and no activity sees it. Proposal: a `businessId` or `rentalId` on the business casualty fact, as a business property sale has.
- **Form 172.** Form 172 files on a Section A casualty fact (`federal/172/resolveInfo.ts`). A Section B or Section C loss can also make a net operating loss; it does not trigger the form. Proposal for Form 172's rules.
- **Passive activities.** A casualty of property used in a passive activity is not counted for Form 8582 unless such losses recur (`property-used-in-a-passive-activity::b01`). The engine does not link a casualty to an activity (above).
- **Additional sheets.** More than four properties in one Part I (`PART_I_SHEETS_GAP`), or more than two rows on line 29 or 34 (`PART_II_SHEETS_GAP`), are a gap, as in Section A.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Section A lines 1–18 | published example with numbers (tcb-us-002, Pub. 547 Business Part / Personal Part) |
| Section A net gain to Schedule D lines 4 and 11 | stated rule; split by holding period is own reading (question 5) |
| Section B Part I, lines 19–28 | published example with numbers (Pub. 547 Business Part); line 26 note is decision 4684-1 |
| Section B Part II, lines 29–39 | stated rule (the form's text); row layout from the Ishmael example |
| Form 4797 lines 3, 14, 18a, 18b | stated rule (`irs-4797-inst-2025::sec::line-18a::b01`) |
| Schedule A line 16 (lines 32, 38b, 4797 line 18a) | stated rule (`irs-1040sa-inst-2025::sec::other-itemized-deductions-2::b01`) |
| Schedule 1 line 4 with the "4684" box | stated rule (`line-31::b01`, `line-38a::b01`) |
| Section C, lines 40–51 | stated rule (the form's text, Rev. Proc. 2009-20 section 5.02); no numeric example published |
| Section C Part II | stated rule; holding period is own reading (question 2) |
| Section D Part I | stated rule; layout of several elections is own reading (question 7) |
| Section D Part II, page 2 header | blank by rule |
| Line 33, recapture gains, a home's line 27 | unsupported for that case (proposals) |
