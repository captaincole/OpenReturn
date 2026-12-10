# FTB 3548: open points

The form and its instructions (`ca-3548-form-2025`) publish no example with numbers. The one number the texts state is the maximum: "the maximum credit is $125 (50% of eligible expenses up to $250)" (`ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b04`); it is a unit test. The made-up taxpayer `leya` covers every line; `flann` now files FTB 3548 too.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in `docs/rule-decisions.md`.

1. **The California deduction falls by line 4, not by lines 9a and 9b.**
   - Text A, FTB 3548: "Any deduction allowed for these same expenditures must be reduced by the amount of credit claimed and/or assigned to an affiliated corporation for the current taxable year (the amount shown on line 9a and 9b)" (`ca-3548-form-2025::sec::f-limitations::b03`).
   - Text B, FTB Pub 1001: "No deduction is permitted for any amount for which a disabled access credit is allowed. California law conforms to this provision, but the maximum credit is $125" (`ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b04`). R&TC 17053.42(a) allows the credit "in accordance with Section 44" (`ca-rtc-2025::sec::s17053.42::a`), and section 44(d)(7) denies a deduction for "the amount of the credit determined under this section" (`usc-26-2025::sec::s44::d-7`).
   - Done: text B. Line 9a also holds the K-1 credits and last year's carryover, which are not credits for this year's expenditures, and it depends on the tax, which depends on this deduction. Comment in `resolveInfo.ts` (`californiaDisabledAccessCredit`).
   - Dollars: only when the tax limits line 9a, or line 9a holds a K-1 credit or a carryover. In `leya`, column C is $125 (line 4), not $471 (line 9a).
   - A third reading, from the blind fill: the smaller of line 4 and lines 9a + 9b, with this year's own credit counted as claimed before the K-1 credit and the carryover. It keeps text A's "claimed" but drops the K-1 credit and the carryover. Neither text states it, and "Apply the carryover to the earliest taxable year" (`ca-3548-form-2025::sec::h-carryover::b01`) sets no order inside one year, so the order is a further choice (carryover first gives $10 in the case below, not $100). Dollars: own credit $125, carryover $90, tax over TMT $100: column C is $125 in the engine, $100 under this reading. The engine keeps text B: the statute names the credit determined, which does not depend on the tax.
   - For `docs/law-findings.md`: the instruction (line 9a and 9b) and the statute (the credit determined) disagree; both texts are above.
2. **Schedule P (540) Section A2 order.** Section A2 sets no order; Section B2 says to apply credits with limited carryovers first (`ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01`). The disabled access credit carries over "until exhausted" (`ca-3548-form-2025::sec::h-carryover::b01`), so it takes the line after FTB 3541's film credits and FTB 3807's LAMBRA credit. FTB 3547's credit (204) also carries over with no limit, so the rule does not order the two; the Credit Table prints 205 before 204 (`ca-540-sched-p-inst-2025::sec::credit-table::b01`), and code 205 takes the line before code 204. Comment in `creditUsed.ts`; row A150. Dollars: only when the tax over TMT cannot cover all of them.

## Should we do this now

3. **The expenditures are the federal facts.** Line 1 is "the total eligible access expenditures paid or incurred during the current taxable year" (`::line-1::b01`); the federal Form 8826 line 1 is the same total (`federal/8826`). The engine reads the federal disabled access facts once, so no cost is stated twice. The eligible small business test is the same text (`::e-definitions::b01`), with the same two prior-year answers. Done.
4. **Who files.** A taxpayer with own expenditures from an eligible business, a K-1 credit, or a carryover files with a California return. The election is "by filing form FTB 3548" (`::e-definitions::b01`); the decision `decisions.scope.must_file_3548` false is a taxpayer who does not claim it. Then Schedule CA column C stays blank. Done.
5. **The own credit counts first under the $125 cap.** Line 6 caps lines 4 and 5 together at $125. Schedule CA takes off line 4 whole, so a K-1 credit above the cap is the part lost. No text says which part is lost. Dollars: none on the tax; Schedule CA moves only when line 4 plus line 5 is above $125 (`leya`: $125 + $40, the $40 is lost).
6. **Schedule CA line 3: two entries, not one net amount.** Column B keeps the federal credit that came off Schedule C (Form 8826 line 6). Column C takes off the California credit (line 4). One net amount would give the same California AGI. Own reading; no dollar change.
7. **Line 9b is 0, line 9c is 0 up to $5,000,000 of tax.** "If you are not a corporation, enter 0" (the form). Business credits cannot reduce a net tax of $5,000,000 or less by more than $5,000,000, so line 9c is 0 then; above it the credit is a gap (FTB 3807 does the same). Done.
8. **Line 10 keeps the credit the tax could not use.** "the unused credit can be carried over to succeeding years until exhausted" (`::h-carryover::b01`); line 10's instruction: "Include any such amounts here" (`::line-9c::b02`). Unlike FTB 3507, the texts agree. Done.
9. **Rounding.** Line 1 is the federal line 1: the expenditures with cents, rounded once. Line 5 adds the K-1 credits with cents and rounds the total. Line 4 rounds half of line 3, so $201 gives $101. At most $1.
10. **The header.** The facility is the address of the business of the first expenditure fact (Schedule C line E). A business with no address of its own is run from the home (`irs-1040sc-inst-2025::sec::line-e::b01`), so the home address prints. Two businesses at two addresses print the first. With only K-1 credits the facility is the entity's, so it is blank. The Secretary of State file number is an LLC's or a corporation's: blank. No dollars.
11. **The credit name.** The Credit Table name, "Disabled Access for Eligible Small Businesses", does not fit the name box of Form 540 line 43 or Schedule P (540); the line prints "Disabled Access", and code 205 names the credit. No dollars.
12. **Basis.** "Taxpayers that claim this credit cannot increase the basis of the property ... by the amount of credit" (`::f-limitations::b04`). Capitalized expenditures are already a gap on Form 8826; FTB 3548 lines 1 to 8 and Schedule CA line 3 column C share that gap.
13. **Schedule S (540) line 2 with this credit.** Line 2 is "Form 540, line 48 (without other state tax credit and PTE elective tax credit)" (`ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01`), so it takes off line 9a. No scenario files both forms, so a unit test locks it: `flann` with another state's tax gives line 2 = $10,623 − $125 = $10,498 (`tests/unit/state/ca/3548/form.test.ts`). Done.

### Not now: the gaps (unsupported, with a reason)

Each case below is unsupported with a reason. None is reached by a common return of the target user, and each needs a part of the engine that does not exist yet.

- **Form 540NR.** Line 9a needs Form 540NR and Schedule P (540NR) limits for this credit; Schedule CA (540NR) gets no column C entry. The model forms (FTB 3807, FTB 3507) do the same.
- **A disregarded single member LLC.** Its credit and any prior-year carryover are limited to the regular tax with its income less the tax without it (`::f-limitations::b02`, `ca-rtc-2025::sec::s17039::g-2`); the facts `ca_disabled_access.own_business_disregarded_smllc` (own business), `ca_disabled_access.carryover_disregarded_smllc` (prior-year carryover) and `throughDisregardedSmllc` (a K-1 row) mark it. Done 2026-12-10: line 9a takes the LLC's part up to the stated tax on the LLC's income, `ca_disregarded_entity.tax_on_income` (decisions facts-5 and facts-6, `state/ca/disregardedEntityCredit.ts`), and waits for it. Still a gap: credits through more than one LLC, and a year's credit from both the LLC and elsewhere that line 6 cuts to $125 (no text says which part the cut takes). Lines 1 to 8 still print.
- **A tax over $5,000,000.** The business credit limit and the FTB 3870 election can apply.
- **More than four Section A2 credits.** Schedule P (540) Section A2 holds four coded lines (lines 6 to 9). When four preceding Section A2 credits fill lines 6 to 9, code 205 needs a continuation statement, which the engine does not write.
- **No Schedule P (540).** The decision says it does not file, though a Section A2 credit attaches it.
- **Federal Form 8826 gaps** (capitalized expenditures, a controlled group, a business that is not on Schedule C): lines 1 to 8 share them.
- **A carryover with no current credit** is still on FTB 3548 (line 7), so it needs no FTB 3540.
- **Entities** (S corporation 1/3 rule, assigned credits, Form 100S, 541, 565, 568): the entity's own return is not in the engine.

## Pattern change

None. Before: California credits on Form 540 lines 43 to 45 came from the list in `540/credits.ts`, each read from its own `creditUsed.ts`. After: the same; FTB 3548 is one more entry, and its facts reuse the federal Form 8826 expenditure facts with one new California fact kind (carryover, K-1 rows) of the existing shape.

## Second opinions

- **Blind fill** (14 cases, from the blank form and instructions only): every form line matches; one difference in dollars, on the Schedule CA reduction.
  - Cases 9 and 13, the Schedule CA (540) line 3 column C reduction: the engine $125 (line 4), the blind fill $100 and $60 (the smaller of line 4 and line 9a, the tax limiting line 9a). Kept for the engine: decision item 1 (row A149), with the blind fill's reading recorded there.
  - Line 9c: 0 in the engine, blank in the blind fill (no FTB 3870 election). No dollar change (item 7).
  - Line 6 with lines 4 and 5 both blank (a carryover alone, case 8): 0 in the engine, blank in the blind fill. No dollar change.
  - Blind doubts that match the engine: the K-1 credit above the $125 cap is lost (item 5), a business that is not an eligible small business gets no own credit but keeps its K-1 credit, and the rounding of lines 1, 4 and 5 (item 9).
- **PolicyEngine-US 2.154.2** (commit c1fea42a38): it does not model FTB 3548 or federal Form 8826. No California variable or parameter names the disabled access credit, R&TC 17053.42 or section 44; its California credits are the dependent care, renter, earned income, young child and foster youth credits. Nothing to compare.
- **Other projects:** the repository names no other reference implementation of California business credits.

## Proposals for a discussion

None.

## Confidence by field group

| Field group                                | Confidence                                                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------ |
| Header (name, number, facility)            | Stated rule; the facility of a home business is own reading (item 10)          |
| Lines 1, 3, 4 (with the printed line 2)    | Published number ($250 gives $125) and the form's arithmetic                   |
| Line 5                                     | Stated rule                                                                    |
| Line 6 and its $125 cap                    | Stated rule                                                                    |
| Lines 7, 8                                 | Stated rule                                                                    |
| Line 9a                                    | Stated rule (Schedule P (540) column (b)); Section A2 order is decision item 2 |
| Lines 9b, 9c                               | Stated rule; 9c above $5,000,000 is unsupported                                |
| Line 10                                    | Stated rule                                                                    |
| Who files                                  | Stated rule                                                                    |
| Form 540 lines 43 to 45, Schedule S line 2 | Stated rule (the FTB 3807 model)                                               |
| Schedule CA (540) line 3 column C          | Decision item 1; two entries is own reading (item 6)                           |
