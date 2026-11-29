# Form 3115: open questions

Form 3115 (Rev. December 2022) asks the IRS to change an accounting method. The instructions are `irs-3115-inst-2025`. Each item says what the texts leave open, the default the engine applies, and whether it changes dollars.

1. **Signs of Schedule A lines 2a to 2g.** The form says "Combine lines 2a–2g" and asks the sign only on line 2h (`irs-3115-face-2025::sec::face-part-i-2::b02`). The example shows each line by its effect on income: accrued income +$250,000, accrued expenses ($75,000) (`irs-3115-inst-2025::sec::line-2h::b01`). Default: each line is stated with its effect on income, and line 2h is their sum. No dollars change: line 2h is the same either way.
2. **Line 26 with no Schedule A.** "Attach a summary of the computation ... If it is based on more than one component, show the computation for each component" (`face-part-iv::b01`). Default: line 26 is the sum of the stated components, rounded once. A Schedule D Part II change with no statement takes line 4b proposed less present, as in Example 1 (`line-25::b06`). No dollars change.
3. **Equal parts over the period.** "The section 481(a) adjustment period is generally 1 tax year ... for a negative section 481(a) adjustment and 4 tax years ... for a positive" (`line-25::b01`). The instructions do not say "ratably" for this case; they do for an eligible terminated S corporation (`line-25::b03`). Default: equal parts, the 2025 part rounded to the dollar. It changes dollars only if another split were meant.
4. **Special periods of some DCNs.** "For some accounting method changes, there may be special rules relating to the section 481(a) adjustment period" (`line-25::b01`, naming section 16.10(4)(b)(iv)(D) of Rev. Proc. 2022-14). The engine does not hold those rules and applies the general periods. The 6-year period of an eligible terminated S corporation (`line-25::b03`) is for a corporation, never an individual. It changes dollars for such a change.
5. **Principal business activity code.** "If the filer is a business, enter the 6-digit principal business activity (PBA) code of the filer ... the activity generating the largest percentage of its total receipts" (`principal-business-activity-code::b01`). Default: the code of the business or farm whose method changes (Schedule C or F line B); blank for a rental, which has no code. No dollars change.
6. **Contact person.** "The contact person must be an individual authorized to sign Form 3115, or the filer's authorized representative" (`contact-person::b01`). Default: the taxpayer and the taxpayer's phone; a stated representative is the contact, and the Form 2848 box is checked. No dollars change.
7. **A joint return's identification number.** "If Form 3115 is for a couple who file a joint return, enter the identification numbers of both spouses" (`identification-number::b01`), and the box holds 11 characters. Default: a gap on a joint return. No dollars change.
8. **Line 5, the principal method,** is for an acquiring corporation under Regulations section 1.381(c)(4)-1 (`line-5::b01`). Default: No for an individual. Lines 10 and 23 and the CAP box ask a partnership, an S corporation or a consolidated group: blank. No dollars change.
9. **Line 7b boxes the engine derives.** "Not under exam" when line 6a is No and audit protection applies; "Audit protection at end of exam" when the applicant is under exam and states no other category (`line-7b::b01`, `::b04`: "this box should generally be checked"). The other categories are stated, and those that "only apply to applicants under examination" stay blank otherwise. It changes dollars: the categories decide the 2-year period of item 3.
10. **Line 27 next to line 26.** Schedule C takes "net positive section 481(a) adjustments" on line 6 and a negative one in Part V (`irs-1040sc-inst-2025::sec::line-f::b02`). Default: the first-year part of line 26 and the line 27 amount each go by their own sign, line 27 as its own Part V row when negative. No dollars change in the total.
11. **A change of an earlier year.** The fact kind holds only changes whose year of change is 2025. The 2025 part of an earlier change's positive adjustment is the activity's stated other income. A line 27 amount on a 2025 change takes the earlier change's rest, so the earlier change's 2025 part must not be stated too. Cade must keep the two apart; the engine does not check it.
12. **Lines 19a and 19b** print the month 12 and the years 2024 to 2021: an individual's tax year is the calendar year. No dollars change.
13. **Schedule E line 4b** asks only for residential rental property; it is blank when not stated. No dollars change.
14. **Schedule D, Part III cells** print "X" for a cost fully included and "N/A" for a cost not incurred; a blank cell is a cost not fully included (`section-b-direct-and-indirect-costs-required-to-be-allocated::b01`). Section C uses the same marks. No dollars change.
15. **Schedules B and C (LIFO)** have no fill-in fields: they ask for attachments. The engine prints no statements, as for every form. No dollars change.

## Proposals for a discussion

- **A false must-file decision next to a change fact.** The activity layer reads facts only (`facts/kinds/activitiesOnReturn.ts`), so a business, farm or rental still takes the adjustment when `decisions.scope.must_file_3115` is false. Form 7205 solves the same conflict by marking each activity's lines a gap from its resolvers (`federal/7205/declined.ts`), which touches the resolvers of Schedules C, E and F and Form 4562. The proposal: one shared "declined form" marker that those resolvers apply for every form that places an amount on an activity (Forms 7205, 3115, 8864), instead of one hook per form.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Schedule A line 2h, line 26 | published example with numbers (line 2h example; line 25 Examples 1 and 2) |
| The 2025 part (period, elections, examination) | stated rule (`line-25::b01`, `line-28::b01`), equal parts own reading (item 3) |
| Schedule C line 6 and Part V | stated rule (`irs-1040sc-inst-2025::sec::line-f::b02`) |
| Schedule F lines 8 and 32, Schedule E line 19 | own reading (decision 3115-1) |
| A positive adjustment of a rental | unsupported (gap on Schedule E) |
| Header, Parts I to III, Schedules D and E (stated answers) | stated rule |
| Line 7b derived boxes, line 5, line 13 | stated rule, own reading for the derived boxes (item 9) |
| Filer identification number, joint return | unsupported (item 7) |
