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
- A credit could still arise after 2012 for an employee hired by then: the
  booklet names credits "for wages paid or incurred within the 60-month period
  of the MEA hiring credit" (`::line-1a-hiring-credit-carryover::b01`). So a
  credit could arise until 2017, and none can arise in 2025.
- The carryover period: "The portion of any MEA hiring credit remaining for
  carryover to taxable years beginning on or after January 1, 2014, shall be
  carried over only to the succeeding 10 taxable years", and "Any hiring
  credits generated for employees hired on or before December 31, 2012, may be
  carried over to the succeeding 10 taxable years"
  (`::expired-mea-credits-carryover-period::b01`).
- So a credit of 2015 to 2017 can still be carried to 2025, and FTB still
  prints Schedule Z Part II for 2025. The form has a carryover only: line 1a,
  line 1b and Schedule Z. No other line can hold a 2025 amount.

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

## Should we do this now

3. **Carryover periods are guarded.** The carryover fact holds one total with no
   year of origin. A part from 2014 or earlier ran out by 2024 (unless
   extended by prior $5,000,000 limitation years), and a part from 2015
   expires after 2025; parts from 2016 or 2017 can still be carried to 2026
   (above). An optional boolean (`ca_mea.carryover_pre_2016`) flags a carryover
   that includes a credit generated before January 1, 2016, returning an
   unsupported gap in `hiringCarryoverOf` (`figures.ts`). The shared answer on
   earlier credit limitations (`prior_year.ca_business_credit_limitation_denied`)
   does not settle it: with no extension, a part from 2014 or earlier has run
   out and a part from 2015 is used in 2025 but not carried past it, and the
   carryover is one total, so the engine would need the amount from each of
   those years. Absent the flag, the engine takes the carryover as last year's
   line 6B column (g) states it.
4. **Line 1b is blank, not 0, below $5,000,000.** "If you make this election
   on form FTB 3870, enter the amount of credit that would have otherwise been
   available to reduce tax in this tax year but for the $5,000,000 credit
   limitation" (`::line-1b-credit-amount-to-be-elected-as-refundable-in-future-years::b01`).
   Done: with Form 540 line 35 at $5,000,000 or less, nothing is disallowed
   and no election is made, so the line is blank (FTB 3809 line 1d does the
   same; FTB 3807 line 1d prints 0). Above it line 1b and the credit offered
   are unsupported (pattern change 4). Dollars: none.
5. **Line 4a and the exemption credits.** "Compute the tax as if the former
   MEA taxable income represented all of your taxable income", with "the tax
   table or tax rate schedule in your tax booklet for your filing status"
   (`::part-i-computation-of-credit-limitations::b01`), and "The standard
   deduction and personal or dependency exemptions are not included in the
   computation of MEA business income" (`::part-i-computation-of-credit-limitations::b03`).
   Done: the engine takes the table or schedule on line 3, with no exemption
   credit off, as FTB 3807 line 6a. Dollars: yes, the exemption credit ($153
   single) when line 4a is the smaller line.
6. **Line 1 when Worksheet I line 14 is a loss.** "If ... line 14, column (c)
   is a negative amount, you do not have any business income attributable to
   the former MEA"; a positive amount goes on lines 1 and 3
   (`::section-a-income-apportionment-2::b06`). Done: lines 1, 3, 4a and 5
   are 0, and the whole carryover goes forward. Line 4b still prints Form 540
   line 35, and with line 5 at 0 Schedule P (540) has no code 211 line. The
   blind fill left Part I (lines 1 to 5) blank instead; the text does not say
   which. Dollars: none.
7. **Decimal places of line 2.** No text sets them. The combined report
   example prints 800,000 ÷ 1,200,000 as 66.66% and the average as 73.33%, and
   gets $183,325 from $250,000 (`::corporations-filing-a-combined-report::b03`).
   Done: each factor and the average are cut to four places (FTB 3807's
   function). The example rounds no average, so it does not settle the last
   step. The blind fill rounded the average to the nearest place: property
   1/3 and payroll 2/3 give 0.3333 + 0.6666 = 0.9999, then 0.4999 in the
   engine and 0.5000 in the blind fill; on $90,000 that is $44,991 against
   $45,000 on Schedule Z lines 1 and 3 (the same $1,235 of tax from the
   table). The engine keeps one rule with FTB 3807. Dollars: under $1 for each
   $10,000 of income, more tax only when the lines fall in different table
   rows.
8. **A non-qualifying 1987 SIC code takes no credit.** "Only taxpayers with
   establishments in these industry codes qualify for the MEA hiring credit"
   (SIC 0211 to 0291, 0723, 2011 to 3999,
   `::standard-industrial-classification-manual-1987-edition-partial-listing::b03`).
   Done (decision 3808-3, 2026-12-10): with a stated code outside those
   ranges the credit offered is 0 (`qualifiesForMeaCredit`, `figures.ts`), so
   line 1a is 0, the whole carryover goes to line 6B column (g), and the
   stated code still prints on the header. The doubt: repealed R&TC 17053.47
   is not in the library, so no text confirms whether the test applied only
   in the year the credit arose.
9. **Items E to H for an operator only.** "Investors of pass-through entities,
   complete items A through D" (`::form-ftb-3808-instructions-for-items-a-through-h::b01`).
   Done: the SIC code sits above item A and is printed for both. Items E to H
   are printed as stated in the business fact, not taken from Schedule C.
   Dollars: none.
10. **Without Schedule P (540).** The credit "cannot reduce alternative minimum
    tax" (`::other-limitations::b01`), which only Schedule P Section A2
    figures. Done: with an explicit decision that Schedule P does not file,
    line 1a, Schedule Z Part II and Form 540 lines 43 to 48 are unsupported.
    Dollars: only with that contrary decision.
11. **A disregarded entity.** Its credit is limited to the regular tax with the
    entity's income less the regular tax without it (`::other-limitations::b01`).
    Not now: the engine does not figure the tax twice. With the business
    fact's `throughDisregardedEntity`, Schedule Z and the credit are
    unsupported.
12. **The AMTI exclusion of a small business owner.** A taxpayer who owns a
    trade or business with "aggregate gross receipts ... of less than
    $1,000,000" excludes its income from AMTI on Schedule P (540) line 17
    (`ca-540-sched-p-inst-2025::sec::g-alternative-minimum-taxable-income-amti-exclusion::b01`).
    A lower tentative minimum tax leaves more room in Section A2, so it can
    raise the MEA credit used. Schedule P line 17 is an engine gap on main
    (its `unsupported` list: "no gross receipts fact"), and the second pass
    found that `jarid` first had $540,000 of receipts, so his Section A2 limit
    was too low. Done for the scenario: his receipts are $1,200,000, so line 17
    is blank by the rule. Not now for the engine: line 17 belongs to Schedule
    P (540), and a fix there can change other scenarios. Dollars: yes, for an
    MEA business with receipts under $1,000,000 whose credit the TMT limits.

## Pattern change

Proposals for a discussion.

1. **More than one MEA business.** Before: "Attach a separate form FTB 3808
   for each business you operate or invest in"
   (`::how-to-claim-the-credit-carryover::b01`), but the facts are single
   keys, so the engine holds one business. After: repeating copies of the
   form (issue #174), each with its own Schedule Z, and the credits added on
   one Schedule P line (code 211).
2. **Form 540NR.** Before: line 4b is Form 540NR line 42 and the credit goes
   on Form 540NR lines 58 to 60 (`::how-to-claim-the-credit-carryover::b02`),
   which have no rules for this path, so the credit lines are a gap. After:
   the 540NR credit lines read this form as Form 540 does.
3. **The year a carryover arose (item 3).** Before: the carryover fact is one
   total, so the engine cannot drop a part past its ten years. After: the
   fact holds each part with its year, after a person reads R&TC 17053.47 as
   it stood (repealed; not in the law library) for the year the ten years
   start.
4. **The $5,000,000 business credit limit.** Before: the MEA credit and line
   1b are a gap when Form 540 line 35 is above $5,000,000, as each credit form
   checks its own credits. After: one function applies the shared limit, in
   Schedule P's order, for every business credit, and fills line 1b.

## Rows past the form's limit

- One business per form; a second business is pattern change 1. The facts
  cannot hold a second one, so nothing is dropped.
- Worksheet I, Section B takes any number of income rows; the form prints only
  the total on Schedule Z lines 1 and 3.
- Schedule P (540) Section A2: the engine fills lines 6 to 9. When four credits
  before code 211 fill lines 6 to 9, code 211 needs a continuation statement,
  which the engine does not write (`NO_SECTION_A2_LINE`, `creditUsed.ts`).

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
