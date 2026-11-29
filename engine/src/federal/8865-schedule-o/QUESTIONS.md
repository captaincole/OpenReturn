# Questions: Schedule O (Form 8865)

Schedule O (Rev. October 2021) reports the property a U.S. person contributed to a foreign partnership, and the partnership's later dispositions of it. "Category 3 filers must complete Schedule O" (`irs-8865-inst-2025::sec::schedule-o-form-8865-transfer-of::b01`).

## What the engine reads

- `foreign_partnership.<slug>`: the partnership's own fact (Form 8865). It gives the header, the filer's category, line 1a (item H6) and line 1b (the gain deferral answers).
- `foreign_partnership.<slug>.schedule_o`: Parts I and II and the answers their rows call for (`facts/kinds/foreignPartnershipTransfer.ts`). No official document holds them.

## What it sends

Nothing. A gain recognized on a transfer (column (g)) is also reported where a sale is reported: Form 4797 or Form 8949, from that form's own fact. Schedule O is not a second source of it. The temaile scenario leaves that gain off her Form 4797 (README.md).

## Two texts conflict

1. **8865-schedule-o-1, the Part III statement.** Part III asks for an attached statement; the engine prints the row and the gain on the supplemental lines instead. See `DECISIONS.md`.

No statute text disagrees with the instructions here; nothing for `docs/law-findings.md`.

## Doubts with no conflicting text

1. **Line 1b source.** The form asks whether the gain deferral method was applied "upon the contribution of property" (`irs-8865-scho-face-2025::sec::face-header::b01`). The engine reads the partnership fact's `gainDeferral.contributionThisYear`, the answer Form 8865 uses for Schedule A-2 (`schedule-a-2-foreign-partners-of::b01`). With no answer, none occurred. Line 1b prints only with line 1a "Yes" and a Part I transfer. Dollars: yes, through column (g) (Example 1: $1,200,000 on the patent).
2. **Line 2 with no intangible.** "Was any intangible property transferred considered ... a platform contribution": "No" when no intangible was transferred; blank with no Part I transfer. Dollars: none.
3. **Part I in dollars, Part II in the functional currency.** "All amounts must be stated in U.S. dollars" (`specific-instructions::b01`). Part I holds the transferor's own value and basis (sections 1011 to 1016, `part-i-4::b02`), so the fact states them in dollars. Part II holds the partnership's gain, so the fact states it in the partnership's currency, translated at the rate of Form 8865 (decision 8865-1). Dollars: yes on Part II (temaile: 26,580 euros prints $30,000).
4. **Column (e), the recovery period.** The 2025 instructions give no rule for it. The fact states it as text ("7 years") for depreciable property; blank otherwise. Dollars: none.
5. **Section 904(f)(3), one balance.** The gain is "the lesser of the excess of the fair market value ... over the taxpayer's adjusted basis ... or the remaining amount of the overall foreign losses" (`usc-26-2025::sec::s904::f-3-A`). The fact states one balance of overall foreign loss and separate limitation loss. The rows use it in the order recorded. Property in different separate categories would need one balance each. Dollars: yes, in that rare case.
6. **Section 904(f)(3) and (f)(5)(F) are stated, not checked.** Whether property was "used predominantly without the United States in a trade or business" over 3 years, and is a material factor (`f-3-C`), is a stated yes or no for each appreciated row.
7. **Section 721(c) property, the de minimis exception and section 721(b) are stated.** Each turns on facts the engine does not hold: excluded property (Regulations section 1.721(c)-1(b)(6)), the built-in gain all partners contributed in the partnership's year (1.721(c)-2(c)), and whether the partnership would be an investment company. Dollars: yes, the whole column (g) gain.
8. **Aggregation under Regulations section 1.704-3(e).** The instructions allow appreciated property to be aggregated "to the extent you are allowed to aggregate the property under Regulations sections 1.704-3(e)(2), (3), and (4)" (`part-i-4::b01`). The engine gives each appreciated property its own row. Dollars: none.
9. **Line 3 percents.** The box is text; the percent prints with at most two decimal places. Profits, losses and deductions default to the capital interest. When one differs, the supplemental lines list all three (`line-3::b01`).
10. **The aggregate row.** The date is the last date of the kind ("the date the transfer was completed", `part-i-4::b01`). Column (b) joins the short descriptions; column (e) joins the distinct recovery periods; column (f) is blank, the property not being appreciated.
11. **Column (f) text.** It prints the method's name in full ("Traditional with curative allocations"). The column is narrow; the renderer shrinks the text.
12. **Remedial method with the gain deferral method.** "If the gain deferral method is applied, the remedial method must generally be used" (`part-i-4::b02`). Not checked: "generally" has an exception for effectively connected income property.
13. **Line 3(b) against Form 8865.** Form 8865's fact states the interest after the contribution "direct and constructive" for the Category 3 test; line 3 asks the capital interest. The two are stated apart and not compared.
14. **Bryne.** The bryne scenario is a Category 3 filer with no Schedule O fact. Its Schedule O now files and waits for `foreign_partnership.montebrisa.schedule_o`. No value of bryne changes.
15. **Form 8838-P.** Its fact (`facts/kinds/section721cContribution.ts`) names the same contribution again: the partnership's name, the date, and for each property whether the gain deferral method applies. Schedule O does not read it; see "Proposals for a discussion".
16. **Section 721(b) recognizes gain, never loss.** Column (g) says only "Enter the amount of gain, if any, recognized on the transfer" (`part-i-4::b02`). The statute settles it: "Subsection (a) shall not apply to gain realized on a transfer of property to a partnership which would be treated as an investment company" (`usc-26-2025::sec::s721::b`). A loss stays unrecognized under section 721(a), so column (g) is 0 on a property worth less than its basis. Dollars: yes (blind case 4: $0, not -$20,000). The blind fill agrees.
17. **Totals (d) and (g) with cash alone.** The cash row has boxes for columns (a) and (c) only (the blank PDF has no other widget on Part I row 1). With only cash, the engine leaves Totals (d) and (g) blank, as no row holds an amount; the blind fill wrote 0. Dollars: none.

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 14 cases from the blank form and the instructions only. Every dollar amount matches the engine. The only differences are Totals (d) and (g) with cash alone: blank in the engine, 0 in the blind fill (item 17).
- **PolicyEngine-US 2.155.1 (commit c44636b2b7).** It does not model Schedule O: no variable or parameter for a contribution to a partnership, section 721(b), section 721(c) or the section 904(f) recapture. Nothing to compare.
- **IRS Direct File.** No checkout is in the repository, and Direct File does not cover Form 8865. Nothing to compare.

## Proposals for a discussion

- **Join Form 8838-P to the partnership.** Before: a section 721(c) contribution is stated twice, once on Form 8838-P's fact and once as Schedule O rows with line 1b from Form 8865. After: the Form 8838-P fact carries the partnership's slug, and Schedule O line 1b and the section 721(c) rows read it.
- **Attached statements.** Before: a fifth row of one kind, a fifth disposition, or a fifth supplemental line is unsupported. After: a statement page prints the rest.
- **The Form 4797 link.** Before: the column (g) gain is reported on Form 4797 or Form 8949 from a fact of its own. After: a Schedule O row could name the sale fact, so a check finds a gain that is missing there.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header | Stated rule (the parent's fact, `schedule-o-form-8865-transfer-of::b02`) |
| Line 1a, 1b | Stated rule; line 1b's source is own reading (item 1) |
| Line 2 | Stated answer; "No" without an intangible is own reading (item 2) |
| Part I rows (a) to (f) | Stated rule for the layout (`part-i-4::b01`); stated answers |
| Part I column (g) | Published example with numbers (Regulations section 1.721(c)-7, Example 1); stated rule from the statute for section 904(f)(3) |
| Totals | Stated rule (the form's arithmetic) |
| Line 3 | Stated answers |
| Supplemental lines | Stated rule; layout is own reading, with decision 8865-schedule-o-1 |
| Part II | Stated answers; translation is own reading (item 3) |
| Part III | Stated rule from the rows (`part-iii-3::b01`) |
