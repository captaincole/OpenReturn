# Schedule O (Form 5471): open questions

Schedule O reports the organization or reorganization of a foreign corporation and the acquisitions and dispositions of its stock. A Category 2 filer completes Part I; a Category 3 filer completes Part II (`irs-5471-inst-2025::sec::schedule-o::b01`). The engine prints one copy for each Form 5471 copy whose categories complete a part. Every entry is the filer's stated answer, in one fact per corporation: `foreign_corporation.<slug>.schedule_o`. The schedule sends no amount to Form 1040.

## Two texts conflict

1. **5471-schedule-o-1: the rate for a foreign-currency price.** The instructions name no method for Schedule O. The engine takes the H.10 rate of the row's date (`lines.ts`), as `docs/rule-decisions.md` row 10 does for any dated amount. The row is in `DECISIONS.md`.

## Should we do this now

Each item is a doubt with no conflicting text, or a gap. Each says whether it is done, or why not now.

1. **Dates print as MM/DD/YYYY.** Done. The Section D example enters "July 1, 2025" (`::section-d-disposition-of-stock::b02`). The date boxes of Sections C and D hold 10 characters, so the engine prints "07/01/2025", as Form 5471 line 1d does. No dollars.
2. **Column (f) is in U.S. dollars.** Done. Neither the form nor the instructions name the currency. Form 5471 reports in U.S. dollars elsewhere ("Report all information in U.S. dollars", `::schedule-f::b01`). Own reading. No dollars on the return.
3. **A zero in column (f) prints "-0-".** Done. The example: "Enters '-0-' in column (f) because the disposition was by gift" (`::section-d-disposition-of-stock::b02`). The engine prints a zero the same way in Section C (a gift or bequest received). No dollars.
4. **Section E column (d)(3) is always U.S. dollars.** Done. It is asked only "if transferor was U.S. person", and a U.S. person's basis is in dollars. A row's currency converts column (d)(2) only. No dollars.
5. **The 4 years of Section F item (b) end with the corporation's annual accounting period.** Done. "During the last 4 years" names no end date (`::section-f-additional-information::b01`). The engine counts back 4 years from the period end on page 1 of Form 5471: for a period ending 2025-12-31, dates from 2022-01-01 through 2025-12-31. No dollars.
6. **"A date for which information was reported in Section E" is a Section E date of transfer.** Done. The engine drops a reorganization date equal to any column (c) date and lists the most recent date left. A later reorganization not in Section E prints, because it is the most recent. No dollars.
7. **Part II needs every section stated.** Done. Sections A to E are each a stated list; an empty list says that nothing applies. Until all five are stated, the part fact stays a missing input; a section already stated prints its rows, and a section not stated stays blank. Section F item (b) defaults to none when no dates are stated, and stays blank while Section E is not stated. No dollars.
8. **A person named "filer" takes the return's identity.** Done. The name and SSN are those Form 5471 prints (the spouse's on a joint return when the spouse owns the stock), and the address is the home address. No dollars.
9. **Rows past the form's space.** Done as a named gap. Part I prints 4 rows, each Part II section 3. With more, the last row of the table is a gap: the instructions want every row filled and the rest on an attached sheet (`::specific-instructions::b01`), and the engine writes no sheets. The copies mechanism does not fit: a second Schedule O for the same corporation would repeat the header and the other sections. The same rule as Form 5471 (its question 13). No dollars.
10. **The Section B identifying number may print without dashes.** Not now: the PDF box for the SSN is narrower than "400-00-6046", so the renderer drops the separators, and the number is still complete. No dollars.
11. **A sale of the stock is also on the filer's own return.** Not now, and no second source. Section D only reports the disposition. When the filer sells, the gain or loss is on Form 8949 and Schedule D from the filer's own trade facts. Schedule O adds no second source of the sale, and nothing on it reaches the return; no check compares the two statements.
12. **Shares held through a U.S. corporation are constructive, not indirect.** Done. Column (e)(2) is for shares held through a foreign entity under section 958(a)(2); column (e)(3) is for constructive ownership under section 958(b) (`::section-c-acquisition-of-stock::b01`). The engine prints the column the filer states, so a stated answer decides it. Form 5471 item C counts the same constructive shares ("directly, indirectly, or constructively", `::item-c-percentage-of-voting-stock-owned::b01`), and the tallanvor scenario states it so. No dollars.
13. **Four attachments with no entry space.** Not now: the engine writes no attachments, and no field can carry the gap (see "Pattern change"). The four:
    - Part II note: a list of the shareholders who became U.S. persons, with the date of each (`irs-5471-scho-face-2025::sec::face-part-ii::b01`).
    - Section F item (a): a statement of a U.S. income tax return the corporation filed for any of the last 3 years.
    - Section F item (c): a chart of the chain of ownership; the Lyons example (`::section-f-additional-information::b01`, `::b02`).
    - The Category 3 statement of the corporation's debts with related persons and its subscribers (`::additional-information-for-category-3-filers::b01`); this one belongs to Form 5471.

## Pattern change

1. **Required attachments.** Before: a form lists only the answers it waits for (`missingInputs`), so an attachment the filer must add (a chart, a statement, a list) is in no list. After: a form also lists the statements and charts its filer must attach, each with a reason, and the return is not ready until each is in.

## Proposals for a discussion

1. **Required attachments as a list on the evaluated form.** A form could list the statements and charts its filer must attach, each with a reason, the way `missingInputs` lists answers. Cade would ask for them and the return would not be ready without them. This changes how forms are evaluated, so it is not done here.

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 14 cases from the blank form and the instructions only. All 51 values match the engine: no dollar difference and no blank-against-0 difference. The preparer's one doubt that changes dollars is the rate of column (f) (decision 5471-schedule-o-1): the 2025 yearly average gives $94,808 for 84,000 euros, where the H.10 rate of the date gives $91,325.
- **PolicyEngine-US 2.155.1 (commit c44636b2b7).** It does not model Form 5471 or any of its schedules: no variable or parameter names Form 5471, a controlled foreign corporation or Subpart F. Nothing to compare.
- **IRS Direct File.** The repository names no checkout of it, and Direct File does not cover Form 5471. Nothing to compare.

## Links to join

| Schedule O line | Comes from |
| --- | --- |
| Header, reference ID number | Form 5471 item 1b(2), from the same fact (done) |
| Section A column (b) | The filer's prior-year return (not in the engine; stated) |
| Section D, a sale | The filer's own Form 8949 trade fact (stated twice today; no check that they agree) |

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header | Stated rule (`::schedule-o::b01`) |
| Which part prints, by category | Stated rule (`::schedule-o::b01`, the chart on page 8) |
| Part I | Stated rule (`::part-i-2::b01`); stated answers |
| Section A | Stated rule (`::part-ii-2::b01`, "e-filed"); stated answers |
| Section B | Stated answers (the form's columns) |
| Section C | Stated rule (`::section-c-acquisition-of-stock::b01`); column (f) decision 5471-schedule-o-1 |
| Section D | Published example with entries (`::section-d-disposition-of-stock::b02`) |
| Section E | Stated answers; column (d)(2) decision 5471-schedule-o-1 |
| Section F item (b) | Stated rule (`::section-f-additional-information::b01`); the 4-year window own reading |
| Unsupported | None: only rows past the form's space are a gap |
