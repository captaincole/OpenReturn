# Questions: Form 8865

Form 8865 is an information return. It sends no amount to another form. The filer's share of the partnership's income reaches Form 1040 only through a Schedule K-1 fact and the pass-through layers (`federal/passThrough/README.md`).

## What the engine reads

- `foreign_partnership.<slug>`: the partnership and the filer's answers (`facts/kinds/foreignPartnership.ts`).
- `foreign_partnership.<slug>.statements`: the partnership's Schedules B, K, L, M, M-1, M-2 and N, in its functional currency (`facts/kinds/foreignPartnershipStatements.ts`). A Category 1 or 2 filer needs it; without it the schedules wait.
- A later schedule (G, H, O or P) can attach to the same partnership with `makeForeignPartnershipPartKey(slug, part)`.

## Schedule K-1 (Form 8865) on main

- Main reads a Schedule K-1 only for Form 1065, 1120-S or 1041 (`K1Form` in `facts/kinds/scheduleK1.ts`). There is no `8865` value.
- A partner's Schedule K-1 (Form 8865) can be recorded today as a Form 1065 K-1 fact with `foreignPartnership: true`. The boxes match: "Information concerning each of the boxes and codes is available in the Partner's Instructions for Schedule K-1 (Form 1065)" (`irs-8865-inst-2025::sec::item-a2::b02`).
- This branch does not change the pass-through layers.

## Doubts

Each doubt has no conflicting text. The default is the engine's reading.

1. **Item H11, a loss on a line.** "Total receipts" adds "all other income reported on Schedule B (lines 4 through 7)" and "income or net gain" on Schedule K (`irs-8865-inst-2025::sec::item-h11::b01`). Default: a line that holds a loss adds 0. Dollars: only the Yes or No answer near $250,000 changes.
2. **Item H11, no balance sheet.** Total assets come from Schedule L line 14, column (d). Default: a statements fact with no balance sheet has no assets. Dollars: none; a Category 1 filer states the balance sheet.
3. **Schedule M-2 line 3.** The face names it "Net income (loss) per books", as Schedule M-1 line 1 (`irs-8865-face-2025::sec::face-page-5::b02`). Default: one stated amount fills both lines. Dollars: none.
4. **"(itemize)" rows.** The face gives a "$" box and dotted rows. Default: a "$" box after "(itemize):" holds the first item's amount, the first row its description, and each later row "description amount"; the last row takes the rest, joined by "; ". The right column holds the total. Dollars: none.
5. **Line A after a filing exception.** Default: the boxes show the categories this form is filed under. A Category 1 filer excepted by another filer, who files for Category 3, checks box 3 only (`exceptions-to-filing::b02`, ::b03). Dollars: none.
6. **The filer on a joint return.** Default: the fact's `owner`; with no owner, the names on the return and the taxpayer's SSN. Dollars: none.
7. **Category 4.** Default: a stated answer (`section6046AEvent`). The acquisitions and dispositions that make it are Schedule P's facts. Dollars: none.
8. **The percentages of Categories 1 and 2.** Default: a stated largest percent, with constructive ownership included (`when-and-where-to-file::b05`). The engine does not apply section 267(c). Dollars: none.
9. **The $100,000 test of Category 3.** Default: the property's value is stated in U.S. dollars. Dollars: none.
10. **G8b for a U.S. dollar partnership.** Default: blank; nothing is translated. Dollars: none.
11. **Schedule L lines 14 and 22.** Each line is translated and rounded, so the two totals can differ by a few dollars. Default: each total adds its printed lines. Dollars: a few dollars on the totals.
12. **Schedule A list.** Default: the list prints for Categories 1, 2 and 3 (`schedule-a-constructive-ownership::b01`); box b is checked for any constructive interest. Dollars: none.
13. **Schedule A-1 duplicates.** Default: a person with the same name and identification number as a Schedule A row is left off. Dollars: none.
14. **Schedule K line 14a.** The worksheet for net earnings from self-employment is in the Instructions for Form 1065, which the corpus does not hold. Default: stated. Dollars: none on this return.
15. **Schedules B, K, L, M-1 and M-2.** The instructions send them to the Instructions for Form 1065 (`general-instructions::b01`). Default: the face's arithmetic. Dollars: none.
16. **Typed Schedule K lines (11, 13c, 13d, 15d to 15f).** Default: one type each. More types need an attached statement. Dollars: none.
17. **A fiscal-year partnership.** Default: with a functional currency other than the dollar, every amount is unsupported (decision 8865-1). Dollars: none printed.
18. **Items D, H10, H12, the address and the signature.** An individual is never in a consolidated group (item D); H10a is "Yes" only for a domestic corporation (`item-h10-separate-units::b01`); the section 250 deduction for FDII is a domestic corporation's (H12a "No"); the address and the signature are only for a form filed separately (`item-h12::b03`). Default: blank, or "No". Dollars: none.
19. **The multiple Category 1 filers exception.** The filer who files for others attaches a Schedule N for each and a statement (`exceptions-to-filing::b01`). Default: item F prints the other filers; the attachments are not modeled. Dollars: none.
20. **Schedule D (Form 1065).** A Category 1 filer attaches it (`schedule-d-form-1065-capital::b01`). The engine has it as its own form, filed by its own decision. Dollars: none.
21. **Schedule B line 4 and Schedule A-3.** "The total amount of ordinary income or loss from each partnership must also be included on Schedule B, line 4" (`schedule-a-3-affiliation-schedule::b01`). Default: both are stated; the engine does not check one against the other. Dollars: none.
22. **Schedule L line 9b, the columns.** The face prints columns (a) and (b) for the start of the year and (c) and (d) for the end (`irs-8865-face-2025::sec::face-page-4::b02`). The column rules are in the Instructions for Form 1065, which the corpus does not hold. Default: the gross amount and the accumulated depreciation go in column (c), and the net amount goes in column (d), which lines 14 and 22 add. Dollars: with the gross in column (d), a $1,000,000 building with $400,000 depreciation would add $400,000 more to line 14. The blind fill read it the same way.
23. **Schedule L when item H11 is "Yes".** The face says the schedule is "Not required if Item H11, page 1, is answered 'Yes'" (`irs-8865-face-2025::sec::face-page-4::b02`). Default: the schedule stays blank, even when a balance sheet is stated. Dollars: the balance sheet does not print. The blind fill read it the same way.
24. **Schedule N, which side a column reports.** Column (a) reports "transactions between the foreign partnership and the person filing the Form 8865" (`irs-8865-inst-2025::sec::schedule-n-transactions-between::b01`). Default: a stated row is the partnership's side, so a sale of inventory to the filer is line 1 and a distribution paid to the filer is line 16. A distribution to another 10% owner is column (d), which a Category 2 filer does not complete. Dollars: a row read from the filer's side would move its amount between lines 1 to 9 and lines 10 to 18. The blind fill read it the same way.

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 15 cases from the blank form and the instructions only. All 60 values match the engine: the categories of filers, the exceptions, item H11, Schedules B, K, L, M-1, M-2 and N, and the euro translation at 0.886.
- **PolicyEngine-US 2.155.1** (commit c44636b2). It does not model Form 8865, sections 6038, 6038B or 6046A, or foreign partnerships. Nothing compared.
- **IRS Direct File.** Not compared: it supports no foreign partnership.

## Proposals for a discussion

- **A Schedule K-1 (Form 8865) form value.** Add `"8865"` to `K1Form`, with the Form 1065 box table. Today the 1065 value with `foreignPartnership: true` carries it.
- **Attached statements.** A table with more rows than the face (Schedules A to A-3, item F) is unsupported on its rows. A statement page would print the rest.
- **A fiscal-year average rate.** An average of the H.10 daily rates over the partnership's year would translate a fiscal-year partnership. It would be a new rate source, so a person decides.

## Confidence by field group

| Field group                                                  | Confidence                                                                     |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Line A, the categories of filers                             | Published example with numbers (the 55% example; the 15% contribution example) |
| The schedules each category completes                        | Stated rule (the chart), with decisions 8865-2 and 8865-3                      |
| Header, items B to H, lines 13 and 14                        | Stated rule                                                                    |
| Item H11                                                     | Stated rule; own reading for a loss (doubt 1)                                  |
| G8b and the translation                                      | Own reading (decision 8865-1)                                                  |
| Schedule B, K, L, M-1, M-2, N totals                         | Stated rule (the face's arithmetic)                                            |
| Schedule K stated lines, Schedule L stated lines, Schedule M | Stated answers                                                                 |
| Items D, H10b, H12b to H12d, address, signature              | Stated rule: blank for an individual                                           |
| Rows beyond the face                                         | Unsupported (no attached statement)                                            |
