# Form 8606 — open questions

Each item is a place where the form and its instructions do not settle a rule. It gives the text, the block id, the default the engine applies, and whether the default can change a dollar amount. The items are sorted under three headings: two texts that conflict, work that could be done now, and changes to a pattern of the repository.

## Two texts conflict

### Line 14 and the earlier Line 15c Worksheet amount (decided: 8606-1)

- Line 14 instructions add line 6 of an earlier Line 15c Worksheet on line 14 (`irs-8606-inst-2025::sec::line-14::b01`); the Total Basis Chart adds it to line 2 (`irs-8606-inst-2025::sec::total-basis-chart-line-2::b01`).
- Decided by the author: line 14, the rule written for the amount; doing both counts it twice. The row is in `DECISIONS.md`, the comment above `partIFigures` in `lines.ts`.

## Should we do this now

### 1. Lines 15b and 25b with no qualified disaster distribution

- Text: "If you have no qualified disaster distributions in 2025 from a traditional IRA, enter -0- on line 15b" (`irs-8606-inst-2025::sec::line-15b::b01`); the same for line 25b (`irs-8606-inst-2025::sec::line-25b::b01`).
- Default: the engine leaves both lines blank. Lines 15c and 25c read them as 0.
- Not now: a printed 0 changes the locked PDF of a TaxCalcBench scenario (`tcb-us-003`), which a person must approve. The tax review of 2026-12-01 confirmed the text; a person decides.
- Changes dollars: no.

### 2. Line 14 and an earlier Line 15c Worksheet in a year with no distribution

- Text: include the worksheet's line 6 "on line 14 of Form 8606 in the next year after 2025 you report traditional IRA distributions on Part I" (`irs-8606-inst-2025::sec::line-14::b01`).
- Done: the amount (`earlierWorksheetBasis`) is added only when Part I takes the Yes branch (a distribution or a conversion). With No, line 14 is line 3, as the form says. A Roth conversion alone counts as Yes.
- Changes dollars: no tax this year; it moves basis between years.

### 3. Who must file: repaid in full in 2025

- Text: "you do not need to file 2025 Form 8606 if your only distributions made in 2025 were qualified birth or adoption distributions ... and you repaid them in full in 2025" (`irs-8606-inst-2025::sec::who-must-file::b01`).
- Not now: the engine still files the form. The Line 15c Worksheet then gives line 15c of 0, so the tax is the same.
- Changes dollars: no.

### 4. Line 15c Worksheet line 3b

- Text: "Enter line 3a divided by line 2" (`irs-8606-inst-2025::sec::2025-line-15c-worksheet-2::b02`). No rounding is stated.
- Done: line 3b keeps every place; line 3c rounds to the dollar. Line 3a is at most line 7.
- Changes dollars: up to $1 on line 15c.

### 5. The repayment answers are stated

- The kinds of repaid distributions (qualified birth or adoption, emergency personal expense, domestic abuse, terminal illness) have no box on Form 1099-R. The person states them on the traditional IRA answers (`repaymentsIn2025`, `repayableDistributions`, `repaymentsOfRepayableDistributions`) and the Roth IRA answers (`repaymentsOfRepayableDistributions`). An absent answer means none.
- Done: a repayment without the repaid distributions (worksheet line 3a) makes the form ask for the traditional IRA answers again.
- Changes dollars: yes, when a repayment is not stated.

### 6. Line 6 and repayments of qualified disaster distributions

- Text: line 6 is "reduced by the total amount of any repayment ... made in 2025 for a distribution made in 2025" (`irs-8606-inst-2025::sec::repayments-in-2025-of-certain-2025-retirement::b01`), which includes qualified disaster distributions.
- Not now: line 6 subtracts `repaymentsIn2025` as stated. The engine does not take it from the Form 8915-F answers, so the person states a disaster repayment there too. Reading it from Form 8915-F would join two forms' answers for a rare case.
- Changes dollars: yes, when a 2025 disaster repayment is not stated here.

### 7. Line 20 and the 1998–2020 contribution

- Text: line 20 takes the expenses "If you had a qualified first-time homebuyer distribution from your Roth IRA and you made a contribution ... to a Roth IRA for any year from 1998 through 2020" (`irs-8606-inst-2025::sec::line-20::b01`).
- Done: line 20 takes the stated `firstTimeHomebuyerExpenses`, at most $10,000 less `priorFirstTimeHomebuyerDistributions`, only when the person answered yes to `retirement.roth_ira.<owner>.contribution_for_2020_or_earlier` (Roth IRAs began in 1998, so it is the same question); with no answer the form asks and lines 20–25c wait (`partIII.ts` line20With).
- Changes dollars: no.

### 8. A conversion of the whole IRA with more basis than the amount converted

- Text: the form completes Part I for a conversion only when "You converted part, but not all, of your traditional IRAs to Roth IRAs" (`irs-8606-face-2025::sec::face-part-i::b01`). Without line 11, line 17 is "the amount from line 2 ... plus any contributions included on line 1 that you made before the conversion" (`irs-8606-inst-2025::sec::line-17::b01`). "If your entry on line 18 is zero or less, don't include the result on ... line 4b" (`irs-8606-inst-2025::sec::line-18::b01`).
- Done, the form face's way: Part I is blank; line 17 is the whole basis and line 18 can be below 0. Example: basis $8,000, the whole $5,000 IRA converted: line 16 $5,000, line 17 $8,000, line 18 −$3,000, Form 1040 line 4b $0. The blind fill completed Part I instead (lines 2–14, line 17 $5,000, line 18 $0, line 14 $3,000 carried); the tax is the same.
- Changes dollars: no tax. The $3,000 of basis left over is on no line.

### 9. Line 24 and this year's conversion (fixed 2026-12-01)

- Text: "enter on line 24 the total of all your conversions to Roth IRAs. These amounts are shown on ... line 16 of your 2001 through 2025 Forms 8606" (`irs-8606-inst-2025::sec::line-24::b01`); the chart adds "line 16 of your 2025 Form 8606" in each row (`irs-8606-inst-2025::sec::table-2-for-line-3-above::b02`).
- Done: `conversionAndRolloverBasis` is the basis from before 2025 (plus 2025 rollovers from a qualified plan), and `partIIIFigures` adds this year's line 16. Example: contribution basis $4,500, earlier conversions $6,000, a 2025 conversion of $7,050 and a $15,000 code T distribution: line 24 is $13,050, line 25c is $0 (it was $4,500 with the stated amount alone).
- Done in the callers too: Form 1040 line 4b and FTB 3805P (`rothEarlyAmount`, which takes line 25c only when line 24 is 0) pass `line16Of(...)`. Form 5329 calls `partIIIFigures` without it; it reads lines 20 and 23 only, so it is not affected.
- Changes dollars: yes, on Form 1040 line 4b in that case.

## Pattern change

- **Contributions and distributions in the same year (Pub. 590-B Worksheet 1-1).** Before: when the IRA Deduction Worksheet decides line 1 and the person also has a distribution or a conversion, line 1 is unsupported (`WORKSHEET_WITH_DISTRIBUTION_GAP` in `resolveInfo.ts`), because line 1 and Schedule 1 line 20 depend on each other. After: a Worksheet 1-1 step runs before Schedule 1's IRA deduction and gives Form 8606 lines 13 and 17 (`irs-pub-590b-2025::sec::figuring-the-nontaxable-and-taxable::b02`); it changes how Schedule 1 reads modified AGI, another form's structure.
- **The spouse's IRA Deduction Worksheet.** Before: Schedule 1 figures the worksheet for the taxpayer only, so a spouse's line 1 needs the stated nondeductible contributions (`SPOUSE_WORKSHEET_GAP`). After: Schedule 1 figures it for each spouse.
- **Inherited IRAs and divorce transfers.** Before: a separate Form 8606 for each decedent's IRA (`irs-8606-inst-2025::sec::specific-instructions::b01`) and a change of basis incident to divorce have no facts. An inherited IRA's distribution (code 4) is kept off the person's own line 7 and is taxable as box 2a shows, which is right when the decedent had no basis; with the decedent's basis no fact says so. After: a new fact kind and a copy of the form for each inherited IRA with basis.
- **Form 5329 and code T.** Before: with a Roth IRA distribution of code T (age 59½ or older), Form 5329 Part I is a gap whenever Form 8606 line 23 or line 20 is above 0 (`federal/5329/partI.ts`, `ROTH_IRA_GAP`), although no early distribution tax applies. After: Form 5329 takes nothing on line 1 for code T; that is Form 5329's rule, not changed here.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Name, SSN, one form for each spouse | stated rule |
| Address and the signature and preparer block (blank with Form 1040) | stated rule |
| Lines 1–5, 7–13 | published example with numbers (TaxCalcBench tcb-us-003) |
| Line 6 with a 2025 repayment | published example with numbers |
| Line 14 with an earlier worksheet amount | own reading (8606-1) |
| Line 15b | published example with numbers |
| Line 15c and the Line 15c Worksheet | published example with numbers (Examples 1–4) |
| Lines 16–18 | published example with numbers (TaxCalcBench tcb-us-003) |
| Lines 19–24, line 20 limit | stated rule |
| Line 25b | stated rule (the line 15b method) |
| Line 25c and the Line 25c Worksheet | published example with numbers (Examples 1–4) |
| Form 1040 line 4b with two Forms 8606 | stated rule |

## Second opinions

- **Blind fill (14 cases, 2026-11-29).** 20 lines differ only as blank against 0 (lines 15b and 25b with no disaster distribution, item 1; line 20 with no homebuyer expenses; the Part I lines of case 9). One case differs in dollars: the whole conversion of item 8. The engine follows the form face; the 1040 line 4b amount is the same. The blind preparer's doubt on an earlier worksheet's line 6 (line 2 or line 14) is decision 8606-1; both fills put it on line 14.
- **PolicyEngine-US 2.155.7 (commit edf32cac4b).** It does not model Form 8606: taxable pension and IRA income is an input, and its IRA code is the traditional IRA deduction only. Nothing to compare.
- **IRS Direct File (IRS-Public/direct-file).** A code search finds no Form 8606 and no nondeductible IRA logic. Nothing to compare.
