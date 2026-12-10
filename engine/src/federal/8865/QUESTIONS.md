# Questions: Form 8865

Form 8865 is an information return. It sends no amount to another form. The filer's share of the partnership's income reaches Form 1040 only through a Schedule K-1 fact and the pass-through layers (`federal/passThrough/README.md`).

## What the engine reads

- `foreign_partnership.<slug>`: the partnership and the filer's answers (`facts/kinds/foreignPartnership.ts`).
- `foreign_partnership.<slug>.statements`: the partnership's Schedules B, K, L, M, M-1, M-2 and N, in its functional currency (`facts/kinds/foreignPartnershipStatements.ts`). A Category 1 or 2 filer needs it; without it the schedules wait. A Category 1 filer whose item H11 is No also needs its year-end balance sheet (Schedule L) and capital accounts (Schedule M-2): without either the schedule waits and the fact is asked again (8865-F36).
- The filer's own Schedule K-1, which the partnership fact names by its fact key (`k1Key`). Form 8865 reads no amount from it; it only waits for it (`ownK1.ts`).
- A later schedule (G, H, O or P) can attach to the same partnership with `makeForeignPartnershipPartKey(slug, part)`. The other partners' Schedules K-1 (Form 8865) are one such fact, `foreign_partnership.<slug>.partner_k1s` (`facts/kinds/foreignPartnershipPartnerK1s.ts`).

## Schedule K-1 (Form 8865)

- A partner's Schedule K-1 (Form 8865) is its own K-1 fact: `form: "8865"`, key `k1.foreign_partnership.<id>` (`facts/kinds/scheduleK1.ts`). Its boxes are the Form 1065 K-1's ("Information concerning each of the boxes and codes is available in the Partner's Instructions for Schedule K-1 (Form 1065)", `irs-8865-inst-2025::sec::item-a2::b02`), so the pass-through layers read it with the Form 1065 table and routes, less six codes its own list leaves out (decision passThrough-2, `federal/passThrough/README.md`).
- The partnership fact names the filer's own K-1 (`k1Key`). "All Category 1 and 2 filers must complete Schedule K-1 (Form 8865) for any direct interest they hold in the partnership. A Category 1 or 2 filer that doesn't own a direct interest is not required to complete Schedule K-1 (Form 8865)" (`irs-8865-inst-2025::sec::schedule-k-1::b01`). So a filer with Category 1 or 2 among the categories filed and a direct interest (`interest.ownsDirectInterest`) waits: on the partnership fact while it names no K-1 of an accepted form, and on the named K-1 key while that fact is not recorded. Categories 3 and 4 alone, a filer with no direct interest, and a Category 1 filer excepted because another Category 1 filer files are not asked.
- The accepted form is Schedule K-1 (Form 8865). When the partnership files Form 1065 (item H2), the filer "may file with Form 8865 the Schedules K-1 and K-3 (Form 1065) that it receives from the partnership instead" (`relief-for-category-1-and-2-filers-when-the::b02`), so a Form 1065 K-1 fact with `foreignPartnership: true` is accepted too (bryne).
- There is no "no K-1" answer: the instructions excuse only the filer with no direct interest. A share with no amounts is a K-1 fact with no boxes (bryne, bruan).
- The engine completes the K-1 as a form: `federal/8865-schedule-k-1`, one copy for the filer's own K-1 and one for each other partner the filer completes one for (8865-F28: each U.S. person with a 10% direct interest, for a Category 1 filer; 8865-F29: each related foreign partner of a section 721(c) partnership that files no Form 1065). With the Form 1065 relief no copy prints: the filer attaches the partnership's Form 1065 K-1s. See that folder's `QUESTIONS.md`.
- Schedules K-2 and K-3 (Form 8865) stay named gaps (issue #1053, decision 2): box 16 checked is unsupported on the K-1.
- Not asked here: a Category 1 filer excepted by another Category 1 filer still reports his share on his own return; the filing filer attaches his K-1 (`exceptions-to-filing::b01`), and no form waits for it.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in `DECISIONS.md`.

1. **8865-1, the exchange rate of the balance sheets.** Item G8b says to use the method of sections 985 to 989 and to report one rate (`irs-8865-inst-2025::sec::item-g8b-exchange-rate::b01`). Schedule L asks for balance sheets "translated into U.S. dollars in accordance with U.S. generally accepted accounting principles" (`irs-8865-inst-2025::sec::schedule-k-3::b01`), which uses the rate of each balance-sheet date. Today every amount uses the IRS 2025 yearly average. **A person reviews it:** Text B is Schedule L's own text, and following it needs a rate for December 31, 2024 (the engine holds only the Treasury 2025 year-end table) and a translation adjustment in partners' capital (line 21 and Schedule M-2) so the balance sheet still balances. Dollars in bryne: Schedule L line 14(d) is $3,518,250 at 0.886; near $3.67 million at a year-end rate near 0.85. No tax changes.
2. **8865-2, who completes Schedules A-1 and A-2.** Each schedule's own section decides.
3. **8865-3, who completes Schedule M.** Category 1 filers only, from the relief example.

No statute text disagrees with the instructions here; nothing for `docs/law-findings.md`.

## Should we do this now

Each item has no conflicting text. "Done" means the engine applies the default; "Not now" says why not.

1. **Item H11, a loss on a line.** Done: a line that holds a loss adds 0 to total receipts (`irs-8865-inst-2025::sec::item-h11::b01` counts "income or net gain"). Dollars: only the Yes or No answer near $250,000 changes.
2. **Item H11, no balance sheet.** Done: with receipts under $250,000 and no end-of-year balance sheet, item H11 and Schedules L, M-1 and M-2 are unsupported, because the $1 million test has no answer (`irs-8865-face-2025::sec::face-page-2::b01`). With receipts of $250,000 or more, H11 is "No" and Schedule L is unsupported until the balance sheet is stated.
3. **Schedule M-2 line 3.** Done: one stated "net income (loss) per books" fills M-1 line 1 and M-2 line 3 (`irs-8865-face-2025::sec::face-page-5::b02`).
4. **"(itemize)" rows.** Done: the "$" box holds the first item's amount, the first row its description, and each later row "description amount"; the last row takes the rest, joined by "; ". The right column holds the total.
5. **Line A after a filing exception.** Done: the boxes show the categories this form is filed under. A Category 1 filer excepted by another filer, who files for Category 3, checks box 3 only (`exceptions-to-filing::b02`, ::b03).
6. **The filer on a joint return.** Done: the fact's `owner`; with no owner, the names on the return and the taxpayer's SSN.
7. **Category 4.** Done as a stated answer (`section6046AEvent`). Not now as a computed answer: the acquisitions and dispositions are Schedule P's facts, written after this form.
8. **The percentages of Categories 1 and 2.** Done as a stated largest percent, constructive ownership included (`when-and-where-to-file::b05`). Not now as a computed percent: the section 267(c) attribution would be a new layer.
9. **The $100,000 test of Category 3.** Done: the property's value is stated in U.S. dollars.
10. **G8b for a U.S. dollar partnership.** Done: blank; nothing is translated.
11. **Schedule L lines 14 and 22.** Done: each line is translated and rounded, and each total adds its printed lines, so the totals can differ by a few dollars.
12. **Schedule A list.** Done: the list prints for Categories 1, 2 and 3 (`schedule-a-constructive-ownership::b01`); box b is checked for any constructive interest.
13. **Schedule A-1 duplicates.** Done: a person with the same name and identification number as a Schedule A row is left off.
14. **Schedule K line 14a.** Not now as a computed line: its worksheet is in the Instructions for Form 1065, which the corpus does not hold. Stated.
15. **Schedules B, K, L, M-1 and M-2.** Done with the face's arithmetic; the instructions send the line rules to the Instructions for Form 1065 (`general-instructions::b01`), which the corpus does not hold.
16. **Typed Schedule K lines (11, 13c, 13d, 15d to 15f).** Done for one type each. Not now for more: they need an attached statement the engine does not write.
17. **A fiscal-year partnership.** Not now: with a functional currency other than the dollar every amount is unsupported, because its average rate needs a new rate source (decision 8865-1; see "Pattern change").
18. **Items D, H10, H12, the address and the signature.** Done: an individual is never in a consolidated group (item D); H10a is "Yes" only for a domestic corporation (`item-h10-separate-units::b01`); the section 250 deduction is a domestic corporation's (H12a "No"); the address and the signature are only for a form filed separately (`item-h12::b03`).
19. **The multiple Category 1 filers exception.** Done for item F. Not now for the attached Schedules N and the statement (`exceptions-to-filing::b01`): the engine writes no attachments.
20. **Schedule D (Form 1065).** Done: the engine has it as its own form, filed by its own decision (`schedule-d-form-1065-capital::b01`).
21. **Schedule B line 4 and Schedule A-3.** Not now: both are stated, and a check of one against the other (`schedule-a-3-affiliation-schedule::b01`) changes no printed value.
22. **Schedule L line 9b, the columns.** Done: the gross amount and the accumulated depreciation go in column (c), the net in column (d), which lines 14 and 22 add (`irs-8865-face-2025::sec::face-page-4::b02`). The blind fill read it the same way.
23. **Schedule L when item H11 is "Yes".** Done: the schedule stays blank, even when a balance sheet is stated (`irs-8865-face-2025::sec::face-page-4::b02`).
24. **Schedule N, which side a column reports.** Done: a stated row is the partnership's side, so a sale of inventory to the filer is line 1 and a distribution paid to the filer is line 16 (`irs-8865-inst-2025::sec::schedule-n-transactions-between::b01`). A distribution to another 10% owner is column (d), which a Category 2 filer does not complete.
25. **Rows beyond the face.** Done as a named gap: a table with more rows than the face (item F, Schedules A to A-3) is unsupported on its rows. A second copy of the form is not how the IRS takes extra rows, so the copies mechanism does not repeat them.

## Pattern change

### Done

- **Form 8865 waits for the filer's Schedule K-1.** The partnership fact names the K-1 fact (`k1Key`); no new key scheme. See "Schedule K-1 (Form 8865)".
- **A Schedule K-1 (Form 8865) form value.** Before: the Form 1065 value with `foreignPartnership: true` carried it. After: `"8865"` in `K1Form`, read with the Form 1065 box table and routes (`isPartnershipK1Form`).

### Proposals for a discussion

- **Attached statements.** Before: a table with more rows than the face is unsupported on its rows. After: a statement page prints the rest.
- **Balance sheets at the rate of their dates (decision 8865-1).** Before: Schedule L uses the yearly average. After: each column uses the rate of its date, with a 2024 year-end table and a translation adjustment in partners' capital.
- **A fiscal-year average rate.** Before: a fiscal-year partnership in a foreign currency is a gap. After: an average of the H.10 daily rates over the partnership's year translates it; it is a new rate source, so a person decides.

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 15 cases from the blank form and the instructions only. All 60 values match the engine: the categories of filers, the exceptions, item H11, Schedules B, K, L, M-1, M-2 and N, and the euro translation at 0.886.
- **PolicyEngine-US 2.155.1** (commit c44636b2). It does not model Form 8865, sections 6038, 6038B or 6046A, or foreign partnerships. Nothing compared.
- **IRS Direct File.** Not compared: it supports no foreign partnership.

## Confidence by field group

| Field group                                                  | Confidence                                                                     |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Line A, the categories of filers                             | Published example with numbers (the 55% example; the 15% contribution example) |
| The schedules each category completes                        | Stated rule (the chart), with decisions 8865-2 and 8865-3                      |
| Header, items B to H, lines 13 and 14                        | Stated rule                                                                    |
| Item H11                                                     | Stated rule; own reading for a loss (item 1)                                   |
| G8b and the translation                                      | Own reading (decision 8865-1), for a person to review                          |
| Schedule B, K, L, M-1, M-2, N totals                         | Stated rule (the face's arithmetic)                                            |
| Schedule K stated lines, Schedule L stated lines, Schedule M | Stated answers                                                                 |
| Items D, H10b, H12b to H12d, address, signature              | Stated rule: blank for an individual                                           |
| Rows beyond the face                                         | Unsupported (no attached statement)                                            |
