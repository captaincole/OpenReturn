# FTB 3808 — open points

FTB 3808 carries the hiring credit of the former Manufacturing Enhancement
Areas (Brawley and Calexico) forward. The engine fills it for an individual on
Form 540. Block ids below are in `ca-3808-booklet-2025` unless they name
another document. Each point says what the texts leave open, what the engine
does, and whether it changes dollars.

## What a 2025 return can put on this form

- The MEA "expired as of December 31, 2012". No credit arises for an employee
  hired after that, but "The taxpayer can claim the credit carryover from prior
  years" (`::expired-mea::b01`).
- A credit could still arise after 2012 for an employee hired by then: "for
  wages paid or incurred within the 60-month period of the MEA hiring credit"
  (`::line-1a-hiring-credit-carryover::b01`). So a credit could arise until 2017.
- The carryover period: "The portion of any MEA hiring credit remaining for
  carryover to taxable years beginning on or after January 1, 2014, shall be
  carried over only to the succeeding 10 taxable years", and "Any hiring
  credits generated for employees hired on or before December 31, 2012, may be
  carried over to the succeeding 10 taxable years"
  (`::expired-mea-credits-carryover-period::b01`).
- So a credit of 2015 to 2017 can still be carried to 2025. The form has a
  carryover only: line 1a, line 1b and Schedule Z. No other line can hold a
  2025 amount.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in this
folder's `DECISIONS.md`.

1. **The order inside Schedule P (540) Section A2 (3808-1, `creditUsed.ts`).**
   Section A2 sets no order (`ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01`).
   Section B2's rule, limited carryovers first (`::section-b2-instructions::b01`),
   puts this 10-year carryover before codes 205 and 204. Code 211 takes the
   line after codes 198, 234 and 238. Dollars: only when the tax over TMT
   cannot cover every Section A2 credit.
2. **Schedule P (540) column (a) (3808-2, `lines.ts`).** Column (a) holds the
   carryover limited by Schedule Z line 5, as for FTB 3807 and FTB 3809.
   Dollars: no tax changes; Schedule P columns (a) and (d) only. The blind
   fill of 2026-11-28 put the whole carryover in column (a). Its own case 10
   shows the problem: column (a) $4,000 and $3,100 of tax left give column (b)
   $3,100, but line 6A column (f), and so line 1a, is $2,897 (line 5). Column
   (b) must equal line 1a, so the engine keeps the limited amount.

## Doubts with no conflicting text

3. **Carryover periods are not checked.** The fact holds one total with no
   year of origin. A part from 2014 or earlier ran out by 2024, and a part
   from 2015 to 2017 is still good (above). The engine takes the carryover as
   last year's line 6B column (g) states it, as FTB 3807 and FTB 3809 do.
   Dollars: yes, for a part whose ten years are over, unless the taxpayer
   left it off last year's form.
4. **Line 1b is blank, not 0, below $5,000,000.** "If you make this election
   on form FTB 3870, enter the amount of credit that would have otherwise been
   available to reduce tax in this tax year but for the $5,000,000 credit
   limitation" (`::line-1b-credit-amount-to-be-elected-as-refundable-in-future-years::b01`).
   With Form 540 line 35 at $5,000,000 or less, nothing is disallowed and no
   election is made, so the line is blank (FTB 3809 line 1d does the same;
   FTB 3807 line 1d prints 0). Above it line 1b and the credit offered are
   unsupported. Dollars: none.
5. **Line 4a and the exemption credits.** "Compute the tax as if the former
   MEA taxable income represented all of your taxable income", with "the tax
   table or tax rate schedule in your tax booklet for your filing status"
   (`::part-i-computation-of-credit-limitations::b01`). The engine takes the
   table or schedule on line 3, with no exemption credit off, as FTB 3807
   line 6a. Dollars: yes, the exemption credit ($153 single) when line 4a is
   the smaller line.
6. **Line 1 when Worksheet I line 14 is a loss.** "If ... line 14, column (c)
   is a negative amount, you do not have any business income attributable to
   the former MEA"; a positive amount goes on lines 1 and 3
   (`::section-a-income-apportionment-2::b06`). Lines 1, 3, 4a and 5 are 0,
   and the whole carryover goes forward. Line 4b still prints Form 540 line
   35, and with line 5 at 0 Schedule P (540) has no code 211 line. The blind
   fill left Part I (lines 1 to 5) blank instead; the text does not say which.
   Dollars: none.
7. **Decimal places of line 2.** No text sets them. The combined report
   example prints 800,000 ÷ 1,200,000 as 66.66% and the average as 73.33%, and
   gets $183,325 from $250,000 (`::corporations-filing-a-combined-report::b03`).
   Each factor and the average are cut to four places (FTB 3807's function).
   The example rounds no average, so it does not settle the last step. The
   blind fill rounded the average to the nearest place: property 1/3 and
   payroll 2/3 give 0.3333 + 0.6666 = 0.9999, then 0.4999 in the engine and
   0.5000 in the blind fill; on $90,000 that is $44,991 against $45,000 on
   Schedule Z lines 1 and 3 (the same $1,235 of tax from the table). The
   engine keeps one rule with FTB 3807. Dollars: under $1 for each $10,000 of
   income, more tax only when the lines fall in different table rows.
8. **The SIC code is printed, not checked.** "Only taxpayers with
   establishments in these industry codes qualify for the MEA hiring credit"
   (SIC 0211 to 0291, 0723, 2011 to 3999,
   `::standard-industrial-classification-manual-1987-edition-partial-listing::b03`).
   The credit qualified in the year it arose; the engine prints the stated
   code and does not test it. Dollars: none for a carryover that was allowed.
9. **Items E to H for an operator only.** "Investors of pass-through entities,
   complete items A through D" (`::form-ftb-3808-instructions-for-items-a-through-h::b01`).
   The SIC code sits above item A and is printed for both. Items E to H are
   printed as stated in the business fact, not taken from Schedule C.
   Dollars: none.
10. **Without Schedule P (540).** The credit "cannot reduce alternative minimum
    tax" (`::other-limitations::b01`), which only Schedule P Section A2
    figures. With an explicit decision that Schedule P does not file, line 1a,
    Schedule Z Part II and Form 540 lines 43 to 48 are unsupported. Dollars:
    only with that contrary decision.
11. **A disregarded entity.** Its credit is limited to the regular tax with the
    entity's income less the regular tax without it (`::other-limitations::b01`).
    The engine does not figure the tax twice: with the business fact's
    `throughDisregardedEntity`, Schedule Z and the credit are unsupported.

## Proposals for a discussion

- **More than one MEA business.** "Attach a separate form FTB 3808 for each
  business you operate or invest in" (`::how-to-claim-the-credit-carryover::b01`).
  The facts hold one business. A repeating form (issue #174) would give each
  business its own form and Schedule Z; the credits would add on one Schedule
  P line (code 211).
- **Form 540NR.** Line 4b is Form 540NR line 42 and the credit goes on Form
  540NR lines 58 to 60 (`::how-to-claim-the-credit-carryover::b02`). Form
  540NR has no rules for this path yet; the credit lines are a gap.
- **The year a carryover arose (item 3).** The carryover fact could hold each
  part with its year, so the engine drops a part past its ten years. That
  needs a person to read R&TC 17053.47 as it stood (repealed; not in the law
  library) for the year the ten years start.

## Second opinions

- **PolicyEngine-US**: no California enterprise zone, LAMBRA, TTA or MEA
  credit is modeled (FTB 3807's check of 2026-11-26). Checked again on
  2026-11-28 at commit 8769cc75: `policyengine_us/variables/gov/states/ca/tax/income/credits`
  has only the dependent care, earned income, foster youth, renter and young
  child credits. Nothing to compare.
- **IRS Direct File**: federal only. Nothing to compare.

## Confidence by field group

| Field group                                             | Confidence                                                |
| ------------------------------------------------------- | --------------------------------------------------------- |
| Header, SIC code, items A to D                          | stated rule                                               |
| Items E to H                                            | stated rule (operators only, item 9)                      |
| Line 2 (Worksheet I, Section A)                         | published example with numbers                            |
| Schedule Z lines 1 and 3 (Worksheet I, Section B)       | published example with numbers                            |
| Schedule Z lines 4a, 4b, 5                              | stated rule; line 4a own reading (item 5)                 |
| Schedule Z Part II, line 1a                             | published example with numbers (`::example-part-ii::b01`) |
| Line 1b                                                 | own reading (item 4); unsupported above $5,000,000        |
| Schedule Z line 2, line 6B column (c), Parts III and IV | stated rule (blank for an individual)                     |
| Schedule P (540) code 211 row, Form 540 lines 43 to 45  | own reading (decisions 3808-1, 3808-2)                    |
