# Form 8908: open questions

Block ids are in `irs-8908-inst-2025` unless they name another document. The two decisions (rows A133 and A134 in `docs/rule-decisions.md`) are in `resolveInfo.ts`.

## Defaults and readings

1. **A home that fails an item.** Decided (A134): it is not claimed, and the items show Yes for the homes that are. **Changes dollars**: the credit of the other homes.
2. **Items A and B hold two date tests and one place test.** A home outside the 50 states and DC, or acquired after June 30, 2026, answers No to item A ("qualified new energy efficient home", `qualified-new-energy-efficient-home::b01`, `what-s-new::b01`). A home acquired outside 2025 answers No to item B ("during the tax year", `specific-instructions::b01`). Own reading; it changes no dollars against a correct fact, because such a home has no 2025 credit.
3. **Item D counts names.** "Enter the total number of different certifiers shown in Part II ... column (a)" (`specific-instructions::b01`). Part II has one row for each name and state, so one certifier in two states is two rows and one certifier. No dollars.
4. **Part II column (d) prints 0** on a certifier's row with no modified certification. The column asks for a number on each row (`part-ii-certifier-information::b01`). No dollars.
5. **A line "a" with no homes is blank**, and so is its line "b". The printed-zero rule of the engine. No dollars.
6. **Part III.** "Fill out Part III for the first 20 qualified new energy efficient homes" (`part-iii-qualified-homes-addresses::b01`): homes after the 20th are not listed, in the order recorded. The ZIP code prints as stated; Cade records the nine digits. No dollars.
7. **More than 38 certifiers.** The instructions give no continuation. Every Part II field is unsupported then; items D and E still count them. No dollars.
8. **Line 7 after a STOP.** When no home is claimed, lines 7 and 8 stay blank on Form 8908, and Form 3800 takes the K-1 credit directly, as for a taxpayer whose only source is a K-1 (`line-7::b01`). No dollars.
9. **A K-1 alone does not file the form** (`purpose-of-form::b01`: "aren't required to complete or file this form"). The decision `decisions.scope.must_file_8908` true files it with line 7 only.
10. **The passive answer is stated on each home**, as for the other credit facts (nuclear facility, clean fuel facility). A leased home is a rental activity, passive unless the taxpayer is a real estate professional who materially participates. The engine does not derive it from the rental fact. **Changes dollars** when the answer is wrong: Form 8582-CR limits a passive credit.
11. **Substantially completed after August 8, 2005** (`qualified-new-energy-efficient-home::b01`): not asked. Every home built for a 2025 sale meets it.
12. **Section 45L(f), coordination with the investment credit** (`part-i-information-about-your::b01`): expenditures taken into account for the rehabilitation or energy credit are not taken into account here. The credit is a fixed amount for each home, so the engine has no expenditure to remove. Own reading; no dollars in the engine.
13. **Form 7220** for lines 3b and 4b (`part-iii::b01`, `line-3::b01`, `line-4::b01`): the engine has no Form 7220. The home fact states the prevailing wage answer, as Forms 7213 and 8911 do. **Changes dollars** when the answer is wrong: $2,500 or $5,000 a home in place of $500 or $1,000.

## The basis reduction

14. **Where the credit lowers the basis.** "You must reduce the expenses incurred in the construction of each new home by the amount of the credit when figuring your basis in the property" (`part-i-information-about-your::b01`; `usc-26-2025::sec::s45l::e`). The home fact names where its cost is:
    - a leased home held as a rental: the Schedule E property's 2025 asset, whose cost Form 4562 depreciates (`facts/kinds/activitiesOnReturn.ts`, `rentalsOnReturn`);
    - a leased home held by a Schedule C business: the business's 2025 asset (the same file, the list of business credit reductions);
    - a sold home: the cost of goods sold of the Schedule C business. Schedule C Part III is not modeled, so Form 3800 line 1p is a gap with the reason, and the credit never reaches the tax without the reduction.
    An asset that is not on the return, or whose cost is less than its homes' credits, is a gap on line 1p too. **Changes dollars**: the depreciation, or the gross profit of a sold home.
15. **The section 42 exception** ("do not reduce the expenses ... for purposes of the low-income housing credit"): Form 8609-A reads the building's eligible basis from its own fact, so the reduction does not reach it. No dollars.
16. **California** has no section 45L credit. The engine lowers the asset's cost for both federal and California (no California text names this credit, as for Form 8882 in `federal/8882/QUESTIONS.md`). An asset's `californiaBasis` states the California basis when it differs. **Changes dollars** on a California return: California depreciation on the credit.

## The statute

17. **Eligible contractor.** The statute: "the person who constructed the qualified new energy efficient home" (`usc-26-2025::sec::s45l::b`). The instructions: the person that "owned and had a basis in the home during its construction"; a hired third-party builder "isn't an eligible contractor" (`eligible-contractor::b01`, from Notice 2023-65). The instructions decide; the home fact's item A and B answers carry it. A reading of "constructed", not a conflict of amounts. For `docs/law-findings.md`.

## Second opinions

- **Blind fill (2026-11-28).** A preparer filled 15 cases from the blank form and the instructions only. Every item and line matched the engine, so there was no blank-against-0 difference and no dollar difference. Its doubts are rows 1, 2, 3, 8 and 9 above, and row A133 for line 7 rounding.
- **PolicyEngine-US 2.154.2 (commit c1fea42a38, 2026-11-27).** It does not model section 45L or Form 8908: it has the section 25C home improvement credit only. Nothing to compare.
- **IRS Direct File.** It covers no business credit, and the repo names no checkout of it. Not compared.
- **The statute, as a check of the constants.** `usc-26-2025::sec::s45l::a-2` gives $2,500 and $5,000 for a single-family or manufactured home and $500 and $1,000 for a multifamily unit. `usc-26-2025::sec::s45l::g-1` gives $2,500 and $5,000 for a multifamily unit that meets the prevailing wage requirements. `usc-26-2025::sec::s45l::h` ends the credit for a home acquired after June 30, 2026. The engine's amounts and end date are the same.

## Proposals for a discussion

- **Schedule C Part III (cost of goods sold).** A homebuilder that sells homes holds them as inventory. Modeling Part III (inventory at the start and end, purchases, labor, materials, other costs) would let the credit lower line 4 of the business that sold the home, in place of the gap on Form 3800 line 1p. It is a change to Schedule C and to the business fact, so it is not made here.

## Confidence

| Field group | Confidence |
| --- | --- |
| Lines 1a–6b (count times the printed amount) | stated rule (form face and instructions; no published example with numbers) |
| Line 7 (K-1 code AM) | stated rule; rounding decided (A133) |
| Line 8 and Form 3800 line 1p | stated rule |
| Items A–C | stated rule; a failing home decided (A134) |
| Items D and E | stated rule; D by name is own reading |
| Part II columns (a)–(d) | stated rule; column (d) 0 is own reading |
| Part III | stated rule |
| Part II beyond 38 certifiers | unsupported (no continuation in the instructions) |
| The basis reduction (rental and business assets) | stated rule; the cost of goods sold of a sold home is unsupported (gap on Form 3800 line 1p) |
