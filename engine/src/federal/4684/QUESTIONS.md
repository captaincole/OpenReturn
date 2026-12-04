# Form 4684: open questions

Each item is a place where the form and its instructions do not settle a rule. Each says what the engine does and whether it changes dollars. The items are sorted under three headings: two texts that conflict (decided, with a row in DECISIONS.md), questions of whether to do something now, and changes to a pattern of the repository.

## Two texts conflict

1. **Lines 45 and 51 below zero (decision 4684-2).** Line 45 is "the excess, if any" of the investments over the withdrawals (Rev. Proc. 2009-20, section 4.06), and the form prints "Subtract line 44 from line 43" with no floor (`irs-4684-face-2025::sec::face-part-i-2::b01`). Line 51 has no such words. Decided: neither line is less than 0. The blind fill followed the printed arithmetic: $45,000 invested and $60,000 withdrawn gave −$15,000 on line 45 and −$14,250 on lines 47 and 51; the engine gives 0. Dollars: a negative line 51 would enter line 28 as a gain.
2. **Line 26 and salvage value (decision 4684-1).** The form's note under line 26 says to enter line 20 for property totally destroyed or stolen; Pub. 547 takes off any salvage value. Decided: the form's note. No fact holds a salvage value.

## Should we do this now

1. **A fraud loss without Section C: where line 19 names the conductor.** Text: "you must enter the name, taxpayer identification number (if known), and address (if known) of the individual or entity that conducted the fraudulent arrangement. Complete the rest of Section B, Part I" (`irs-4684-inst-2025::sec::line-19::b01`). The form has no box for them. Done: they follow Property A's description on line 19. No dollars.
2. **The holding period of a Section C loss.** Text: "you must allocate the amount between lines 29 and 34 according to how long you held each property" (`irs-4684-inst-2025::sec::line-28::b01`). Section C has no dates. Done: the scheme fact states `heldMoreThanOneYear`, and all of line 51 goes on line 34 or on line 29. Dollars only when Part II also has gains: a long-term loss nets against them on lines 36 and 37, a short-term one goes to Schedule A through line 32.
3. **Line 46's test.** The form: 0.95 "if you have no potential third-party recovery". Part II's declaration: "I have not pursued and do not intend to pursue any potential third-party recovery". Done: the fact states whether the taxpayer pursues one (`pursuesThirdPartyRecovery`). No dollars.
4. **A Section A net gain: the holding period of each property.** Text: "Combine your short-term gains with your short-term losses ... Schedule D (Form 1040), line 4", the long-term ones on line 11 (`irs-4684-inst-2025::sec::line-15::b01`). Done: each property states `heldMoreThanOneYear`, asked only for a net gain. An event's line 12 takes the holding period of its loss properties. When those differ, the instructions do not say how the $100 reduction splits: the Schedule D lines are a gap (`MIXED_PERIOD_GAP`). Not now: the case is rare, and a split would be a reading the text does not give. Dollars: the split between short-term and long-term.
5. **A Section A collectible.** The 28% Rate Gain Worksheet takes "the total of all collectibles gain or (loss) from Form 4684, line 4 (but only if Form 4684, line 15, is more than zero)" (`irs-1040sd-inst-2025::sec::line-18::b02`). Done: a property with a long-term gain in a net-gain year states `collectible`; a yes puts its line 4 gain in `collectibles` (`capitalGains.ts`), and Schedule D adds it to worksheet line 3 (`schedule-d/partIII.ts`), now that Schedule D figures the worksheet. Dollars: jewelry with a $5,000 long-term gain and a $400 net long-term gain moves $400 from 15% to 24%, $36 of tax (`tests/unit/federal/4684/form.test.ts`).
6. **Signs.** Lines 31 and 38a print a loss with a minus sign; the loss columns of lines 29, 30, 34 and 35, and lines 32, 37 and 38b, print a positive amount, since the form prints the parentheses. Form 4797 line 18a prints a positive amount, as line 11 does. Done. No dollars.
7. **Section D with more than one election.** Each of lines 52–54 has two printed lines. Done: the first event on the first line, the others on the second, joined by "; ". Line 52 adds the FEMA number in parentheses. No dollars.
8. **Line 22 when the amount received is less than line 20.** Done: 0, as line 4 ("don't enter less than zero", `irs-4684-inst-2025::sec::line-4::b01`). The column still has no loss: lines 23–27 are skipped because line 21 is more than line 20. No dollars on Form 4684; the later-year gain is not modeled.
9. **Property used as an employee.** Its loss "cannot be deducted or applied in the netting process" (`section-b-business-and-income-producing::b01`). Done: such property has no use value and is not recorded. Not now: a gain on it, which no scenario needs.
10. **More rows than the form has.** More than four properties in one Part I (`PART_I_SHEETS_GAP`), more than four in one Section A event, or more than two rows on line 29 or 34 (`PART_II_SHEETS_GAP`) are a gap. Not now: an additional sheet holds one event's columns, and its totals reach only the last sheet, which the copies mechanism (one copy per item) does not express.

## Pattern change

- **Form 4797 Part III for a casualty gain (line 33).** Before: a gain on property held more than 1 year that is subject to recapture makes its Part I a gap (`RECAPTURE_GAP`), because Form 4797 Part III takes sales only (`line-33::b01`). After: a business casualty property carries the Part III answers a sale has (kind, depreciation), Part III places it as an involuntary conversion, and line 32's casualty part comes back to line 33.
- **A home used for business or rented out (line 27).** Before: line 27 and Part II are a gap (`HOME_GAP`), because line 27 is Form 8829 line 35 or a section 280A(c)(5) statement (`home-used-for-business-or-rented-out::b01`) and Form 8829's casualty lines are not modeled. After: the casualty links to Form 8829 lines 9, 29 and 35.
- **QBI and Form 8960.** Before: the casualty fact names no Schedule C business or rental, so a Form 4797 line 3 or line 14 amount makes its activities a gap (`4797/casualty.ts`), and with no Form 4797 no activity sees Schedule 1 line 4. After: a `businessId` or `rentalId` on the business casualty fact, as a business property sale has.
- **Form 172.** Before: Form 172 files on a Section A casualty fact only (`federal/172/resolveInfo.ts`), though a Section B or Section C loss can also make a net operating loss. After: Form 172's own rules decide when such a loss files it.
- **Passive activities.** Before: a casualty of property used in a passive activity is not counted for Form 8582 unless such losses recur (`property-used-in-a-passive-activity::b01`), and the engine does not link a casualty to an activity. After: the same activity link as for QBI above.

## Blank by rule

- Page 2's header: "Do not enter name and identifying number if shown on other side." Page 1 always shows them.
- Section D Part II (lines 55–57): attached "to your amended return" (`part-ii-revocation-of-prior-election::b01`); the engine prepares the original return.
- Line 33 with Part II figured: a gain that recapture reaches is a gap (pattern change above), so the line has no amount.

## Second opinions

- **Blind fill (2026-11-29), 14 cases.** Two differences, both checked. Case 4, line 31: the blind fill added column (b)(ii); the form says "Combine line 30, columns (b)(i) and (c)" (`irs-4684-face-2025::sec::face-part-ii::b01`), and (b)(ii) goes to line 32 and Schedule A, so the engine is right (−$6,000, not −$12,500). Case 10, lines 45, 47, 51: decision 4684-2.
- **PolicyEngine-US 2.155.7 (commit edf32cac4b).** It models only Section A's deduction (`casualty_loss_deduction`): the 10% of AGI floor (0.1) matches `AGI_FLOOR_RATE`, and its $100 per-casualty parameter matches `CASUALTY_FLOOR`. It turns the deduction off from 2018 and has no federally declared disaster, no $500 qualified disaster floor, no Sections B, C or D. Scope difference, no change.
- **IRS Direct File.** Not reachable here, and its scope has no Form 4684.
- **Tax review (2026-12-01).** A Section A gain on a collectible was sent to Schedule D at the 15% rate: fixed (question 5). Schedule 1 line 4 with the "4684" box has no scenario: anaiya files Form 4797, so the whole-return unit test (`tests/unit/federal/4684/form.test.ts`) locks it.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Section A lines 1–18 | published example with numbers (tcb-us-002, Pub. 547 Business Part / Personal Part) |
| Section A net gain to Schedule D lines 4 and 11 | stated rule; split by holding period is own reading (question 4) |
| Section B Part I, lines 19–28 | published example with numbers (Pub. 547 Business Part); line 26 note is decision 4684-1 |
| Section B Part II, lines 29–39 | stated rule (the form's text); row layout from the Ishmael example |
| Form 4797 lines 3, 14, 18a, 18b | stated rule (`irs-4797-inst-2025::sec::line-18a::b01`) |
| Schedule A line 16 (lines 32, 38b, 4797 line 18a) | stated rule (`irs-1040sa-inst-2025::sec::other-itemized-deductions-2::b01`) |
| Schedule 1 line 4 with the "4684" box | stated rule (`line-31::b01`, `line-38a::b01`) |
| Section C, lines 40–51 | stated rule (the form's text, Rev. Proc. 2009-20 section 5.02); no numeric example published |
| Section C Part II | stated rule; holding period is own reading (question 2) |
| Section D Part I | stated rule; layout of several elections is own reading (question 7) |
| Section D Part II, page 2 header | blank by rule |
| Line 33, recapture gains, a home's line 27 | unsupported for that case (pattern changes) |
11. **A Section A gain that is not taxed this year (law audit 4684-F3).** Texts: a main-home gain is excluded and "reduce the insurance or other reimbursement by the amount of the exclusion and enter the result on line 3" (`irs-4684-inst-2025::sec::line-3::b03`); "No gain is recognized" on insurance for unscheduled contents of a main home in a federally declared disaster (`::gains-realized-on-homes-in-disaster::b01`); a gain postponed with replacement property is not reported (`::gain-on-reimbursement::b01`). Done: each gain property states `gainNotRecognized` (0 for none), asked with the amount received, and line 4 takes it off. Default: line 3 prints the full reimbursement, not the reimbursement less a main-home exclusion, and a property whose whole gain is excluded still prints its column ("If you exclude the gain and the entire gain is excludable, don't report the casualty on Form 4684"). No dollar change: line 4 and everything after it are the same. Not now: the same answer for a Section B gain (line 22), a sibling the audit did not name.
