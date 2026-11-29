# Form 926 questions

Form 926 reports property a U.S. person gives to a foreign corporation in an exchange such as a section 351 contribution. The engine fills it from one stated fact per transferee corporation (`facts/kinds/foreignCorporationTransfer.ts`). The instructions have no example with numbers. Each doubt below names the text, the default the engine applies, and whether it changes dollars.

## Defaults

- **The stock exception.** Exception 3 lets a transferor of stock skip the form in several cases (`irs-926-inst-2025::sec::exceptions-to-filing::b02`, `b03`). The engine applies only the first: under 5% after the transfer, no gain recognized, no gain recognition agreement. A taxable transfer "properly reported", a tax-exempt transferor and the Regulations section 1.83-6(d)(1) case still file the form. Filing a form that was not required costs nothing; missing one costs 10% of the value. No dollars on the return.
  - The blind fill found the case: stock worth $60,000 with a basis of $20,000, 7% after the transfer, no agreement, the whole $40,000 gain recognized. Exception 3b reads: "The U.S. transferor owned 5% or more ... and: ... The transfer was taxable to the U.S. transferor and such person properly reported the income from the transfer on its timely filed return" (`exceptions-to-filing::b02`, `b03`). The blind fill skipped the form; the engine files it, with Section B totals of $60,000, $20,000 and $40,000. The engine keeps filing: "properly reported ... on its timely filed return" is a fact about the taxpayer's Form 8949 or Schedule D, which reads its own stated sale, and no fact links that sale to this transfer. When the sale is stated and the return is filed on time, Cade records `decisions.scope.must_file_926` = false and the form drops. A later change could add a stated answer ("the gain is reported on this return") to the transfer fact and apply exception 3b from it.
- **Column (e) and cents.** "Enter the gain recognized on the transfer of each property" (`section-b::b03`) gives no rule for cents. The engine figures the gain from the printed columns (c) and (d), each rounded to the dollar, as Schedule D and Form 4797 figure the gain from their own rounded price and basis, so the gain on Form 926 is the gain the return reports. The blind fill figured it from the unrounded amounts. Inventory worth $18,000.60 with a basis of $12,500.40 prints a gain of $5,501 in the engine ($18,001 − $12,500) and $5,500 in the blind fill ($5,500.20). The difference is at most $1 a row, on an information return.
- **Exceptions 1 and 2.** An exchange under section 354 or 356 in a recapitalization or an asset reorganization (exception 1) is not read from the facts: Cade records `decisions.scope.must_file_926` = false. Exception 2 is for a domestic corporation. No dollars.
- **The 10% test for cash.** The instructions count what the person holds "directly or indirectly" (`special-rules::b01`). The engine reads line 16(b), the stated interest after the transfer. A person who holds 10% only through others states it there. No dollars.
- **Line 10 with no cash.** "Was cash the only property transferred?" prints "No" when no cash was transferred. No dollars.
- **Line 12b.** It asks whether "the transferor [was] a domestic corporation". An individual answers "No" after a "Yes" on line 12a, and lines 12c and 12d stay blank (`line-12b::b01`, `line-12c::b01`). No dollars.
- **Lines 18c, 20a and 21.** Each asks about a domestic corporation (a dual consolidated loss, a liquidating distribution, a section 355 distribution). An individual answers "No"; lines 20b and 20c stay blank. No dollars.
- **Line 14a and an indefinite life.** Line 14a asks for a life "reasonably anticipated to exceed 20 years"; line 14b asks for an indefinite life. The line 14c instruction names them apart: "indefinite or reasonably anticipated to be more than 20 years" (`line-14c::b01`). An indefinite life checks line 14b only. A life of exactly 20 years is not over 20. No dollars.
- **Line 14c with no long-lived intangible.** The choice applies only to an intangible over 20 years or indefinite, so line 14c prints "No" when neither line 14a nor 14b is "Yes". No dollars.
- **The additional row of a category.** The last row of a full category prints "See Supplemental" and "the aggregated amounts" of the rows that go to the Supplemental section (`part-iii-information::b01`). Its date, column (a), is not an amount, so it stays blank. The last row's own property moves to the Supplemental section with the others. No dollars: the totals are the same.
- **The Supplemental order and labels.** The engine writes each entry on a new row, starting with its place on the form ("Section C, column (d), ..."), as `supplemental-part-iii::b01` asks. Text that needs more than nine rows makes each row a gap: the engine writes no additional sheets, and the instructions forbid "see attached" (`specific-instructions::b01`). No dollars.
- **A joint Form 926.** "Spouses may file Form 926 jointly, but only if they file a joint income tax return" (`special-rules::b01`). A joint form names both spouses and prints the first SSN of the return: the form has one box. A joint transfer on a return that is not joint makes every content line a gap. No dollars.
- **Line 16 as printed.** The percentages print as stated, with no rounding: the boxes are text. No dollars.
- **Amounts in dollars.** "All amounts must be stated in U.S. dollars" (`specific-instructions::b01`), and the values are as of the transfer date, so the fact holds dollars and no currency. The engine's currency tables are not used. No dollars change.
- **Section C, column (f).** The section 367(d) inclusion for the year is stated: the instructions give no rule to figure the arm's length charge (`section-c::b04`, `b05`). Column (e) of Section B for stock is stated too, because a gain recognition agreement or Regulations section 1.367(a)-3 can defer the gain.

## Line 11 and Form 8838

Line 11 asks whether a gain recognition agreement was filed for the stock. The engine reads Form 8838's fact (`gain_recognition_agreement.<slug>`) when it names the same transfer: the same transferee name (case and extra spaces do not count) and the date of a stock row, with an owner that fits. With no such fact, line 11 is "No". Form 8838's behavior does not change. A name typed two ways on the two facts gives "No": a reviewer compares line 11 with Form 8838. A gain recognition agreement alone, with no transfer fact, does not file Form 926, although `special-rules::b02` says the form must be filed "in all cases in which a GRA is filed": the transfer's rows are not on the 8838 fact, and turning the form on there would change the paitar scenario. A later change could file Form 926 from the agreement and list the missing transfer fact.

## The effect on the return

Form 926 is an information return: no line of it feeds another form.

- **The gain in Section B column (e)** is income of the individual where a sale of that property is reported: Form 4797 for business property, Form 8949 and Schedule D for a capital asset, Schedule C for inventory. The taxpayer states that sale there (couladin states two Form 4797 sales), so the engine adds no second source and no gap.
- **Section C column (f)**, the section 367(d) inclusion, is ordinary income. The couladin scenario states it on Schedule 1 line 8z. The instructions name no line for an individual. Form 8960 does not count line 8z as investment income; whether a section 367(d) deemed payment is a royalty for the net investment income tax is a question for a person.

## Links to join

- **Form 5471.** A transferee that a Form 5471 on the return also describes (a transferor with 10% or more after the transfer) has its name, number, country and CFC answer here, in this form's own fact. When Form 5471's fact kind for the corporation lands, the two facts can share the corporation.
- **Form 8838.** Line 11 matches by name and date (above). A shared key from the transfer fact to the agreement would make the link exact.

## The law

The regulation for cash is broader than the instructions on two points. The instructions decide; a person may read both.

- Instructions: the person holds "directly or indirectly, at least 10%"; and "the amount of cash transferred by the person to the foreign corporation during the 12-month period" (`irs-926-inst-2025::sec::special-rules::b01`).
- Regulations section 1.6038B-1(b)(3): "directly, indirectly, or by attribution (determined under the rules of section 318(a), as modified by section 6038(e)(2))", and cash transferred "by such person or any related person (determined under section 267(b)(1) through (3) and (10) through (12))" (`cfr-26-2025::sec::s1.6038b-1::b-3`).

The fact's `twelveMonthTotal` is the stated total; a taxpayer whose related persons also gave cash can state their part in it.

## Second opinions

- **PolicyEngine-US** (GitHub code search of `PolicyEngine/policyengine-us`, 2026-11-29, main branch): no variable or parameter names Form 926, section 6038B or section 367(d). It models no transfer to a foreign corporation, so it has no constant or formula to compare.
- **IRS Direct File** (`IRS-Public/direct-file`, code search the same day): no rule names a foreign corporation or Form 926. Its scope leaves out foreign entities.
- **The blind fill** (14 cases from the blank form and instructions) agreed on every line but two: the cents of column (e) and the stock exception 3b, both above under "Defaults".

## Proposals for a discussion

None.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, Part II lines 4 to 9 | stated rule (the stated answers print) |
| Line 1 (from the CFC answer and a domestic corporate U.S. shareholder) | stated rule |
| Lines 2a to 2d, 12c, 12d, 20b, 20c (blank for an individual) | stated rule |
| Line 3 (a transferring partnership) | stated rule |
| Section A, line 10 | stated rule |
| Section B rows, column (e) for property other than stock, totals | stated rule; own reading for the built-in loss category (926-1) and for cents in column (e) |
| Section B column (e) for stock | stated answer |
| Lines 11, 12a, 12b, 13 | stated rule; own reading for the match with Form 8838 |
| Section C rows and totals, lines 14a to 15 | stated rule; own reading for 14a and an indefinite life |
| Supplemental rows | own reading (order and labels) |
| Part IV | stated rule |
| Who files | stated rule (cash, the GRA rule, the first stock exception); other exceptions, 3b among them, by decision |
