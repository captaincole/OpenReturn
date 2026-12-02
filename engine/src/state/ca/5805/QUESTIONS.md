# FTB 5805 (2025): open questions

The engine fills every field of FTB 5805 for a calendar-year Form 540 filer.
The only numeric examples are in the instructions: the payment-application
example, the maximum days in each rate period, and the short method's two
factors. Each is a unit test (`tests/unit/state/ca/5805/lines.test.ts`).
Each item below names its source text, what the engine does, and whether it
changes dollars. The items are sorted in three groups: two texts conflict,
should we do this now, and pattern change.

## How it differs from federal Form 2210

- Installments are 30%, 40%, 0% and 30% of the required annual payment, not
  25% each (R&TC 19136.1(a), `ca-rtc-2025::sec::s19136.1::a`). Withholding
  counts as paid in the same shares (`part-i-figure-your-underpayment::b01`).
- Part III's applicable percentages are 27%, 63%, 63% and 90%, and line 19
  takes 30%, 40%, 0% and 30% of Part II line 6.
- At a 2025 California AGI of $1,000,000 ($500,000 separate) or more, the
  prior-year rule does not apply (R&TC 19136.3).
- Two rate periods: 8% to June 30, 2025, 7% to April 15, 2026. Form 2210 has
  four periods at 7%.
- The short method is on the form with fixed factors (.05028767 and .00019).
  Part III line 10 uses California's tax table or rate schedule (no capital
  gain worksheet); exemption credits come off on line 11; line 14b is the
  AMT and the behavioral health services tax.
- Worksheet II is in the instructions, with no fields: its line 14 goes on Part II line 13.

## Two texts conflict

Each is decided by the author, with a row in `DECISIONS.md` and a
`DECISION` comment above the code.

1. **Line 5 at a California AGI of $1,000,000 or more** (5805-1, `partII.ts`).
   The form says line 5 is the 2024 tax; the instructions say line 5 is 90%
   of the 2025 tax. The engine follows the instructions. Dollars: none.
2. **Which method figures the penalty** (5805-2, `form.ts`). The short method
   is allowed with payments on the due dates; Worksheet II is always
   allowed. The engine uses the short method only when no payment is between
   due dates and no installment is paid late ("You may not use the short
   method if ... You made any estimated tax payment late", `short-method::b01`;
   "The penalty is figured separately for each due date",
   `h-due-dates-for-estimated-tax-installments::b01`). A later payment that
   makes up an earlier installment pays it late: four $5,000 payments on the
   due dates against $20,000 owe $86 on Worksheet II, not the short method's
   $0. A balance paid on or before January 15, 2026 is also an estimated
   payment, so the engine uses Worksheet II then and line 12 never exceeds
   line 11.
3. **Part III line 13's credits in columns (a) to (c)** (5805-3, `outcome.ts`).
   The form says Form 540 line 47; the instructions say the credits from
   events in each period. The engine takes the period's stated credits.

## Should we do this now

1. **Line 1, IRC 453A interest.** Not now. "add line 48, line 61, line 62, and
   any IRC Section 453A interest from line 63" (`part-ii-computing-the-required-annual-payment::b01`).
   The engine's Form 540 line 63 holds no 453A interest, so that part is 0.
   It comes when the engine figures 453A interest.
2. **Question 3's "N/A" box.** Done. The form prints it with no text. The
   engine checks it when Part II line 3 is 0 (no withholding at all).
3. **The explanation rows.** Done. The fields say "approximately 120
   characters"; at the field's font 117 characters run past the row. The
   engine breaks rows at 110 characters. More than two rows is a gap (see
   the pattern change on statements).
4. **The waived amount in parentheses.** Done. "Write the amount you want
   waived in parentheses on the dotted line next to Part II, line 13" (same
   block). The form has no field there. Line 13 is the penalty less the
   amount, as the text says; the amount itself does not print.
5. **Rounding in Worksheet II.** Done. Lines 11 and 13 keep cents and line
   14 is rounded once, as Form 2210's worksheet. Installments and
   withholding shares are whole dollars. Dollars: $1 at most. No FTB text
   says to round each cell (`part-ii-figure-the-penalty-complete-line-10-through-line-13-of-each-column-before-going-to-the-next-column::b01`).
   A blind fill that rounded each part got $1,221 where the engine gets
   $1,222 (exact $1,221.56: withholding of $2,000, $3,000, $5,000 and $30,000
   against installments of $13,500, $18,000, $0 and $13,500).
6. **The day the balance was paid.** Done. Line 12 and Worksheet II count to
   "the date the amount ... was paid or 4/15/26, whichever is earlier". The
   taxpayer states the day (`ca_estimated_tax_penalty.underpayment_paid_on`);
   absent, April 15, 2026, which can only overstate.
7. **A return filed and paid before February 1, 2026.** Done. "enter the
   amount of tax paid with your tax return in column (d)" (`part-i-figure-your-underpayment::b02`).
   The engine takes Form 540 line 100 on the stated day, in column (d), and
   uses Worksheet II.
8. **Line 14b in columns (a) to (c).** Done. "Figure the alternative minimum
   tax and behavioral health services tax you owe based on income earned
   during the periods" (`federal-annualized-income-worksheet::b05`). The
   engine reads the amounts as annualized: the behavioral health tax is 1% of
   line 9 over $1,000,000, and the AMT is the period's stated amount (absent,
   none).
9. **Line 11, one computation.** Done as the form prints. "If you choose, you
   may complete the exemption credit worksheet ... for each period" (`b04`).
   The engine uses Form 540 line 32 in every column. Dollars: only for a
   filer whose exemption credits are limited by AGI.
10. **Line 7.** Done. The form says "your standard deduction from ... line 18.
    ... See instructions"; the instructions say "the total standard deduction
    allowed for your filing status ... even if you itemized" (`b04`). The
    engine takes the filing-status amount for an itemizer and Form 540 line
    18 otherwise (a dependent's limited amount).
11. **Who itemizes.** Done. Line 4 is 0 "If you do not itemize". The engine
    itemizes when Schedule CA (540) line 29 is more than the standard
    deduction. Column (d) line 4 is Schedule CA line 28 and line 6 is line 29.
12. **Line 10's FTB 3803 tax.** Done. "Also, include any tax from form FTB
    3803." The engine adds the whole FTB 3803 line 9 in each column, not
    annualized. Dollars: small, for parents who elect FTB 3803.
13. **Who files.** Done. "Generally, you do not have to complete this form.
    If you owe a penalty, the [FTB] figures the penalty" (`b-who-must-file::b01`).
    The form files when the 2024 tax is known, or with no 12-month 2024
    return, or with a Part I answer of Yes; a farmer files FTB 5805F instead.
    The 2024 exceptions of the face's box file no form.
14. **Stops.** Done. Line 4 under $500 ($250) leaves lines 5 to 13 and Part
    III blank; line 10 of 0 leaves lines 11 to 13 blank; Worksheet II with no
    underpayment leaves line 13 blank. Form 540 line 113 is then blank and
    its box unchecked.
15. **Uneven withholding that does not add up.** Done. "The total of the four
    amounts must equal the total withholding reported on Form 540, line 71
    and line 73" (the face). Otherwise the penalty is a gap.
16. **Line 10 for a child who files FTB 3800.** Not now: Part III line 10
    uses the tax table, not FTB 3800's tax, and the case is rare.
17. **Amended returns and fiscal years.** Not now: the engine has one
    calendar-year return, so General Information J and the fiscal dates do
    not arise.
18. **A waiver larger than the penalty.** Done. "Subtract the amount you want
    waived from the total penalty you figured" (`c-waiver-of-the-penalty::b02`)
    sets no floor. The engine stops line 13 at 0: no refund comes from a waiver.
19. **jordan's Part III.** Done. Part III is blank unless question 2 is Yes
    ("Use this schedule ONLY if you earned taxable income at an UNEVEN RATE").

## Pattern change: proposals for a discussion

1. **The form leaves the return when it stops.** Before: the form stays on
   the return when the face says "Do not file form FTB 5805" (line 4, line
   10), because `filesOnlyWithAmountOn` counts only an amount above 0 or a
   checked box, and Part I's answers are single-select "yes" values. After:
   the gate counts a single-select "yes", and the spec names line 13 and the
   three Part I questions (a Yes files "even if you do not owe a penalty",
   `ca-540-inst-2025::sec::line-113-underpayment-of-estimated-tax::b03`); this
   changes `engine.ts`.
2. **Form 540NR.** Before: every line is a gap on a return with no Form 540.
   After: Part II reads Form 540NR lines 63, 71, 72, 81 and 83, and Part III
   prorates the tax with Worksheet I (`worksheet-i-prorated-tax-for-form-540nr-filers::b01`).
3. **A statement for a long waiver explanation.** Before: more than two rows
   is a gap, because "attach a statement" (`c-waiver-of-the-penalty::b02`)
   needs a statement and the engine writes none. After: the engine writes
   attached statements, a new output for every form.

## Second opinions

- **PolicyEngine-US** (version 2.162.1, commit 50af7fba69): it does not
  model FTB 5805 or California's estimated tax penalty; no variable or
  parameter under `gov/states/ca` names an underpayment, an installment or
  an estimated payment. Its behavioral health (mental health services) tax
  is 1% of taxable income over $1,000,000, the same as Part III line 14b's
  constants. No disagreement.
- **IRS Direct File** fills federal returns only, so it has no FTB 5805 logic.
- **A blind fill** of 14 cases from the blank form and instructions agreed
  on every dollar but one: the rounding of Worksheet II (item 5). The other
  differences were Part II line 8 printed as 0 where the engine leaves it
  blank with no estimated payments.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header | stated rule |
| Part I questions 1 to 3 and the amounts | stated rule |
| Part I explanation rows | own reading (row width) |
| Part I question 4 | stated rule (blank for an individual) |
| Part II lines 1 to 6 | stated rule; line 5 at $1,000,000 by decision 5805-1 |
| Part II lines 7 to 13 (short method) | published factors (.05028767, .00019); when it applies by decision 5805-2 |
| Line 13 by Worksheet II | published example and maximum days; own reading on rounding |
| Part III lines 1 to 12, 14a, 14c to 23 | stated rule (the face's arithmetic) |
| Part III line 6 limit | stated rule (the worksheet) |
| Part III line 13 | decision 5805-3 |
| Part III line 14b, columns (a) to (c) | own reading (annualized) |
