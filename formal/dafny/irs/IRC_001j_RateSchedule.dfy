/*
 * Sections 1(j) and 3: the tax on an amount of taxable income of an individual, for tax year 2025.
 *
 * Section 1(j)(2) prints the rate tables of 2018, and section 1(j)(3) indexes them each year. Under
 * $100,000 the tax of section 3 stands "in lieu of" section 1: the Tax Table of the Secretary, which has
 * one amount for each row. Form 1040 line 16 and its worksheets ask for the tax on an amount many times.
 * `TaxCents` answers all of them, and the modules of sections 1(h) and 911 call it.
 *
 * What the module does not cover:
 *   - The tax on gains at the lower rates: IRC_001h_CapitalGains.
 *   - The tax of a child with unearned income, section 1(g), and income averaging, section 1301. Both take
 *     the tax on other amounts, which this module gives, and compare or add them by rules of their own.
 *   - The other taxes that Form 1040 line 16 adds: Form 8814 (section 1(g)(7)), Form 4972 (a lump-sum
 *     distribution), Form 8621 (section 1291), Form 8978 (section 6226), section 962, section 965(i), and the
 *     recapture of an education credit. The check is for the tax on taxable income without them.
 *   - A return for less than 12 months after a change of the accounting period, section 3(b)(1). The
 *     engine has no fact for one.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_001j_RateSchedule {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // § 1(j)(2): the seven rates. The tables of all four filing statuses print the same ones.
  const RATE_1 := StatuteNumber(10, "10% of taxable income", IrsSourceIds.USC_s1__j_2_A)
  const RATE_2 := StatuteNumber(12, "plus 12% of the excess over $19,050", IrsSourceIds.USC_s1__j_2_A)
  const RATE_3 := StatuteNumber(22, "plus 22% of the excess over $77,400", IrsSourceIds.USC_s1__j_2_A)
  const RATE_4 := StatuteNumber(24, "plus 24% of the excess over $165,000", IrsSourceIds.USC_s1__j_2_A)
  const RATE_5 := StatuteNumber(32, "plus 32% of the excess over $315,000", IrsSourceIds.USC_s1__j_2_A)
  const RATE_6 := StatuteNumber(35, "plus 35% of the excess over $400,000", IrsSourceIds.USC_s1__j_2_A)
  const RATE_7 := StatuteNumber(37, "plus 37% of the excess over $600,000", IrsSourceIds.USC_s1__j_2_A)

  // § 1(j)(2)(A) to (D): where each rate ends in 2018.
  const JOINT_END_1 := StatuteNumber(19050, "Not over $19,050 | 10% of taxable income", IrsSourceIds.USC_s1__j_2_A)
  const JOINT_END_2 := StatuteNumber(77400, "Over $19,050 but not over $77,400", IrsSourceIds.USC_s1__j_2_A)
  const JOINT_END_3 := StatuteNumber(165000, "Over $77,400 but not over $165,000", IrsSourceIds.USC_s1__j_2_A)
  const JOINT_END_4 := StatuteNumber(315000, "Over $165,000 but not over $315,000", IrsSourceIds.USC_s1__j_2_A)
  const JOINT_END_5 := StatuteNumber(400000, "Over $315,000 but not over $400,000", IrsSourceIds.USC_s1__j_2_A)
  const JOINT_END_6 := StatuteNumber(600000, "Over $400,000 but not over $600,000", IrsSourceIds.USC_s1__j_2_A)

  const HEAD_END_1 := StatuteNumber(13600, "Not over $13,600 | 10% of taxable income", IrsSourceIds.USC_s1__j_2_B)
  const HEAD_END_2 := StatuteNumber(51800, "Over $13,600 but not over $51,800", IrsSourceIds.USC_s1__j_2_B)
  const HEAD_END_3 := StatuteNumber(82500, "Over $51,800 but not over $82,500", IrsSourceIds.USC_s1__j_2_B)
  const HEAD_END_4 := StatuteNumber(157500, "Over $82,500 but not over $157,500", IrsSourceIds.USC_s1__j_2_B)
  const HEAD_END_5 := StatuteNumber(200000, "Over $157,500 but not over $200,000", IrsSourceIds.USC_s1__j_2_B)
  const HEAD_END_6 := StatuteNumber(500000, "Over $200,000 but not over $500,000", IrsSourceIds.USC_s1__j_2_B)

  const SINGLE_END_1 := StatuteNumber(9525, "Not over $9,525 | 10% of taxable income", IrsSourceIds.USC_s1__j_2_C)
  const SINGLE_END_2 := StatuteNumber(38700, "Over $9,525 but not over $38,700", IrsSourceIds.USC_s1__j_2_C)
  const SINGLE_END_3 := StatuteNumber(82500, "Over $38,700 but not over $82,500", IrsSourceIds.USC_s1__j_2_C)
  const SINGLE_END_4 := StatuteNumber(157500, "Over $82,500 but not over $157,500", IrsSourceIds.USC_s1__j_2_C)
  const SINGLE_END_5 := StatuteNumber(200000, "Over $157,500 but not over $200,000", IrsSourceIds.USC_s1__j_2_C)
  const SINGLE_END_6 := StatuteNumber(500000, "Over $200,000 but not over $500,000", IrsSourceIds.USC_s1__j_2_C)

  const SEPARATE_END_1 := StatuteNumber(9525, "Not over $9,525 | 10% of taxable income", IrsSourceIds.USC_s1__j_2_D)
  const SEPARATE_END_2 := StatuteNumber(38700, "Over $9,525 but not over $38,700", IrsSourceIds.USC_s1__j_2_D)
  const SEPARATE_END_3 := StatuteNumber(82500, "Over $38,700 but not over $82,500", IrsSourceIds.USC_s1__j_2_D)
  const SEPARATE_END_4 := StatuteNumber(157500, "Over $82,500 but not over $157,500", IrsSourceIds.USC_s1__j_2_D)
  const SEPARATE_END_5 := StatuteNumber(200000, "Over $157,500 but not over $200,000", IrsSourceIds.USC_s1__j_2_D)
  const SEPARATE_END_6 := StatuteNumber(300000, "Over $200,000 but not over $300,000", IrsSourceIds.USC_s1__j_2_D)

  // § 1(j)(3)(B): the tables that the Secretary prescribed for 2025 (Rev. Proc. 2024-40, section 2.01).
  // Schedule Y-1: joint returns and surviving spouses.
  const JOINT_END_1_2025 := StatuteNumber(23850, "23,850 96,950 $2,385.00 + 12% 23,850", IrsSourceIds.CORPUS_irs_pub_17_2025__2025_tax_computation_worksheet_line_16__b05)
  const JOINT_END_2_2025 := StatuteNumber(96950, "96,950 206,700 11,157.00 + 22% 96,950", IrsSourceIds.CORPUS_irs_pub_17_2025__2025_tax_computation_worksheet_line_16__b05)
  const JOINT_END_3_2025 := StatuteNumber(206700, "Over $206,700 but not over $394,600 $ × 24%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02)
  const JOINT_END_4_2025 := StatuteNumber(394600, "Over $394,600 but not over $501,050 $ × 32%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02)
  const JOINT_END_5_2025 := StatuteNumber(501050, "Over $501,050 but not over $751,600 $ × 35%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02)
  const JOINT_END_6_2025 := StatuteNumber(751600, "Over $751,600 $ × 37%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02)

  // Schedule Z: heads of household.
  const HEAD_END_1_2025 := StatuteNumber(17000, "17,000 64,850 $1,700.00 + 12% 17,000", IrsSourceIds.CORPUS_irs_pub_17_2025__2025_tax_computation_worksheet_line_16__b06)
  const HEAD_END_2_2025 := StatuteNumber(64850, "64,850 103,350 7,442.00 + 22% 64,850", IrsSourceIds.CORPUS_irs_pub_17_2025__2025_tax_computation_worksheet_line_16__b06)
  const HEAD_END_3_2025 := StatuteNumber(103350, "Over $103,350 but not over $197,300 $ × 24% (0.24) $ $ 8,892.00", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03)
  const HEAD_END_4_2025 := StatuteNumber(197300, "Over $197,300 but not over $250,500 $ × 32%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03)
  const HEAD_END_5_2025 := StatuteNumber(250500, "Over $250,500 but not over $626,350 $ × 35%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03)
  const HEAD_END_6_2025 := StatuteNumber(626350, "Over $626,350 $ × 37%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03)

  // Schedule X: single. Schedule Y-2: married filing separately, with the same first five.
  const SINGLE_END_1_2025 := StatuteNumber(11925, "11,925 48,475 $1,192.50 + 12% 11,925", IrsSourceIds.CORPUS_irs_pub_17_2025__2025_tax_computation_worksheet_line_16__b05)
  const SINGLE_END_2_2025 := StatuteNumber(48475, "48,475 103,350 5,578.50 + 22% 48,475", IrsSourceIds.CORPUS_irs_pub_17_2025__2025_tax_computation_worksheet_line_16__b05)
  const SINGLE_END_3_2025 := StatuteNumber(103350, "Over $103,350 but not over $197,300 $ × 24% (0.24) $ $ 7,153.00", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02)
  const SINGLE_END_4_2025 := StatuteNumber(197300, "Over $197,300 but not over $250,525 $ × 32%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02)
  const SINGLE_END_5_2025 := StatuteNumber(250525, "Over $250,525 but not over $626,350 $ × 35%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02)
  const SINGLE_END_6_2025 := StatuteNumber(626350, "Over $626,350 $ × 37%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02)

  const SEPARATE_END_1_2025 := StatuteNumber(11925, "11,925 48,475 $1,192.50 + 12% 11,925", IrsSourceIds.CORPUS_irs_pub_17_2025__2025_tax_computation_worksheet_line_16__b06)
  const SEPARATE_END_2_2025 := StatuteNumber(48475, "48,475 103,350 5,578.50 + 22% 48,475", IrsSourceIds.CORPUS_irs_pub_17_2025__2025_tax_computation_worksheet_line_16__b06)
  const SEPARATE_END_3_2025 := StatuteNumber(103350, "Over $103,350 but not over $197,300 $ × 24% (0.24) $ $ 7,153.00", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03)
  const SEPARATE_END_4_2025 := StatuteNumber(197300, "Over $197,300 but not over $250,525 $ × 32%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03)
  const SEPARATE_END_5_2025 := StatuteNumber(250525, "Over $250,525 but not over $375,800 $ × 35%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03)
  const SEPARATE_END_6_2025 := StatuteNumber(375800, "Over $375,800 $ × 37%", IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03)

  // § 1(j)(1) and (3): the years.
  const LAST_YEAR_BEFORE_j1 := StatuteNumber(2017, "beginning after December 31, 2017", IrsSourceIds.USC_s1__j_1)
  const FIRST_INDEXED_YEAR_j3A := StatuteNumber(2019, "before January 1, 2019", IrsSourceIds.USC_s1__j_3)

  // § 1(f)(7): how far down an increase is rounded. Only the lemma at the end uses these.
  const ROUNDING_f7A := StatuteNumber(50, "rounded to the next lowest multiple of $50", IrsSourceIds.USC_s1__f_7)
  const ROUNDING_f7B := StatuteNumber(25, "applied by substituting “$25” for “$50”", IrsSourceIds.USC_s1__f_7)

  // § 3(a): the ceiling amount that the Secretary set, and the least that it may be.
  const CEILING_3a2 := StatuteNumber(100000, "If your taxable income is less than $100,000, you must use the Tax Ta- ble", IrsSourceIds.CORPUS_irs_1040_inst_2025__tax_table_or_tax_computation_work__b01)
  const LEAST_CEILING_3a2 := StatuteNumber(20000, "the amount (not less than $20,000) determined by the Secretary", IrsSourceIds.USC_s3__a)

  // The rows of the 2025 Tax Table, by the first row of each width.
  const ROW_5 := StatuteNumber(5, "5 15 1 1 1 1", IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b03)
  const ROW_15 := StatuteNumber(15, "15 25 2 2 2 2", IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b03)
  const ROW_25 := StatuteNumber(25, "25 50 4 4 4 4", IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b03)
  const ROW_50 := StatuteNumber(50, "50 75 6 6 6 6", IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b03)
  const ROW_3000 := StatuteNumber(3000, "3,000 3,050 303 303 303 303", IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b07)
  const ROW_3050 := StatuteNumber(3050, "3,050 3,100 308 308 308 308", IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b07)

  // The example under the Tax Table.
  const EXAMPLE_INCOME := StatuteNumber(25300, "income on Form 1040, line 15, is $25,300", IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b02)
  const EXAMPLE_TAX := StatuteNumber(2562, "where the taxable income line and filing status column meet is $2,562", IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b02)

  // The middle of a row can end in 50 cents, so the table is figured in half dollars.
  const HALVES: int := 1 + 1
  const CENTS_PER_DOLLAR: int := PERCENT

  // ---------------------------------------------------------------------------
  // § 1(j)(2) and (3): the rate tables
  // ---------------------------------------------------------------------------

  // Where each of the first six rates ends. The seventh has no end.
  datatype RateTable = RateTable(end1: Dollars, end2: Dollars, end3: Dollars, end4: Dollars, end5: Dollars, end6: Dollars)

  predicate Rises(t: RateTable) {
    0 <= t.end1 <= t.end2 <= t.end3 <= t.end4 <= t.end5 <= t.end6
  }

  // § 1(j)(2)(A) to (D). A surviving spouse uses the table of a joint return.
  function Clause_1_j_2_Tables(status: FilingStatus): RateTable
    ensures Rises(Clause_1_j_2_Tables(status))
  {
    match status
    case MFJ => RateTable(JOINT_END_1.value, JOINT_END_2.value, JOINT_END_3.value, JOINT_END_4.value, JOINT_END_5.value, JOINT_END_6.value)
    case QSS => RateTable(JOINT_END_1.value, JOINT_END_2.value, JOINT_END_3.value, JOINT_END_4.value, JOINT_END_5.value, JOINT_END_6.value)
    case HOH => RateTable(HEAD_END_1.value, HEAD_END_2.value, HEAD_END_3.value, HEAD_END_4.value, HEAD_END_5.value, HEAD_END_6.value)
    case Single => RateTable(SINGLE_END_1.value, SINGLE_END_2.value, SINGLE_END_3.value, SINGLE_END_4.value, SINGLE_END_5.value, SINGLE_END_6.value)
    case MFS => RateTable(SEPARATE_END_1.value, SEPARATE_END_2.value, SEPARATE_END_3.value, SEPARATE_END_4.value, SEPARATE_END_5.value, SEPARATE_END_6.value)
  }

  // § 1(j)(3)(B): "the Secretary shall prescribe tables which shall apply in lieu of the tables contained
  // in paragraph (2)". The library prints those of TAX_YEAR.
  function Clause_1_j_3_B_PrescribedTables(status: FilingStatus): RateTable
    ensures Rises(Clause_1_j_3_B_PrescribedTables(status))
  {
    match status
    case MFJ => RateTable(JOINT_END_1_2025.value, JOINT_END_2_2025.value, JOINT_END_3_2025.value, JOINT_END_4_2025.value, JOINT_END_5_2025.value, JOINT_END_6_2025.value)
    case QSS => RateTable(JOINT_END_1_2025.value, JOINT_END_2_2025.value, JOINT_END_3_2025.value, JOINT_END_4_2025.value, JOINT_END_5_2025.value, JOINT_END_6_2025.value)
    case HOH => RateTable(HEAD_END_1_2025.value, HEAD_END_2_2025.value, HEAD_END_3_2025.value, HEAD_END_4_2025.value, HEAD_END_5_2025.value, HEAD_END_6_2025.value)
    case Single => RateTable(SINGLE_END_1_2025.value, SINGLE_END_2_2025.value, SINGLE_END_3_2025.value, SINGLE_END_4_2025.value, SINGLE_END_5_2025.value, SINGLE_END_6_2025.value)
    case MFS => RateTable(SEPARATE_END_1_2025.value, SEPARATE_END_2_2025.value, SEPARATE_END_3_2025.value, SEPARATE_END_4_2025.value, SEPARATE_END_5_2025.value, SEPARATE_END_6_2025.value)
  }

  // The years whose table the library prints: 2018, which § 1(j)(3)(A) leaves without adjustment, and 2025.
  predicate HasTable(taxYear: int) {
    LAST_YEAR_BEFORE_j1.value < taxYear < FIRST_INDEXED_YEAR_j3A.value || taxYear == TAX_YEAR
  }

  // § 1(j)(1) and (3)(A): the printed tables apply "after December 31, 2017, and before January 1, 2019".
  function Clause_1_j_3_TableFor(status: FilingStatus, taxYear: int): RateTable
    requires HasTable(taxYear)
    ensures Rises(Clause_1_j_3_TableFor(status, taxYear))
  {
    if taxYear < FIRST_INDEXED_YEAR_j3A.value then Clause_1_j_2_Tables(status) else Clause_1_j_3_B_PrescribedTables(status)
  }

  // The part of `amount` that is over `from` and not over `to`.
  function PartBetween(amount: int, from: int, to: int): int {
    Pos(Min(amount, to) - from)
  }

  // § 1(j)(2): each rate on the income in its bracket. The tables print the tax on the lower brackets as
  // a sum ("$1,905, plus 12% of the excess over $19,050"), which is the same. `amount` counts parts of a
  // dollar, `parts` to the dollar, and the result counts the same parts of a cent.
  function Clause_1_j_2_TaxByTable(t: RateTable, amount: int, parts: int): int
    requires Rises(t) && parts > 0
  {
    RATE_1.value * PartBetween(amount, 0, parts * t.end1)
    + RATE_2.value * PartBetween(amount, parts * t.end1, parts * t.end2)
    + RATE_3.value * PartBetween(amount, parts * t.end2, parts * t.end3)
    + RATE_4.value * PartBetween(amount, parts * t.end3, parts * t.end4)
    + RATE_5.value * PartBetween(amount, parts * t.end4, parts * t.end5)
    + RATE_6.value * PartBetween(amount, parts * t.end5, parts * t.end6)
    + RATE_7.value * Pos(amount - parts * t.end6)
  }

  // The tax of § 1 in cents, for a year whose table the library prints.
  function Clause_1_j_1_ScheduleCents(amount: Dollars, status: FilingStatus, taxYear: int): Cents
    requires HasTable(taxYear)
  {
    Clause_1_j_2_TaxByTable(Clause_1_j_3_TableFor(status, taxYear), amount, 1)
  }

  // ---------------------------------------------------------------------------
  // § 3: the Tax Table
  // ---------------------------------------------------------------------------

  // One row: "At least" `low`, "But less than" `high`.
  datatype Row = Row(low: Dollars, high: Dollars)

  // The row of an amount in the 2025 Tax Table. Its first rows are $5, $10 and $10 wide. Then a row is $25
  // wide up to $3,000, and $50 wide from there. The statute leaves the form of the table to the Secretary.
  function Clause_3_a_TableRow(amount: Dollars): Row
    requires 0 <= amount
    ensures Clause_3_a_TableRow(amount).low <= amount < Clause_3_a_TableRow(amount).high
  {
    if amount < ROW_5.value then Row(0, ROW_5.value)
    else if amount < ROW_15.value then Row(ROW_5.value, ROW_15.value)
    else if amount < ROW_25.value then Row(ROW_15.value, ROW_25.value)
    else
      var width := if amount < ROW_3000.value then ROW_50.value - ROW_25.value else ROW_3050.value - ROW_3000.value;
      var low := amount / width * width;
      Row(low, low + width)
  }

  // § 3(a)(1): "the amounts of the tax shall be computed on the basis of the rates prescribed by section
  // 1". No text of 2025 says how. The rule here is the tax on the middle of the row, rounded to the nearest
  // dollar, as the IRS described the table of 1985. The sweep compares it with all 2,062 printed rows.
  function Clause_3_a_TableTax(amount: Dollars, status: FilingStatus): Dollars
    requires 0 <= amount
  {
    var row := Clause_3_a_TableRow(amount);
    var twiceTheMiddle := row.low + row.high;
    RoundRatio(Clause_1_j_2_TaxByTable(Clause_1_j_3_TableFor(status, TAX_YEAR), twiceTheMiddle, HALVES), HALVES * CENTS_PER_DOLLAR)
  }

  // § 3(a)(1)(B) and (2): "whose taxable income for such taxable year does not exceed the ceiling amount".
  // The Secretary's table stops under $100,000. By § 3(a)(3) it applies to those who itemize too.
  predicate Clause_3_a_2_TableApplies(amount: Dollars) {
    amount < CEILING_3a2.value
  }

  // The tax on an amount of taxable income, in cents: § 3, and § 1 from $100,000. § 3(c): the tax of § 3
  // "shall be treated as tax imposed by section 1".
  function Clause_3_c_TaxCents(amount: Dollars, status: FilingStatus): Cents
    requires 0 <= amount
  {
    if Clause_3_a_2_TableApplies(amount) then CENTS_PER_DOLLAR * Clause_3_a_TableTax(amount, status)
    else Clause_1_j_1_ScheduleCents(amount, status, TAX_YEAR)
  }

  // The same in whole dollars, as a line of a form prints it.
  function TaxOn(amount: Dollars, status: FilingStatus): Dollars
    requires 0 <= amount
  {
    RoundRatio(Clause_3_c_TaxCents(amount, status), CENTS_PER_DOLLAR)
  }

  // ---------------------------------------------------------------------------
  // Facts and the return
  // ---------------------------------------------------------------------------

  // A line that asks for the tax on an amount, with no gain at the lower rates: Form 1040 line 16, or
  // Form 8615 line 17.
  datatype Facts = Facts(
    taxYear: int,
    filingStatus: FilingStatus,
    taxableIncome: Dollars          // § 63, Form 1040 line 15. Nothing checks the line as a whole
  )

  predicate ValidFacts(f: Facts) {
    f.taxYear == TAX_YEAR && f.taxableIncome >= 0
  }

  predicate ReturnObeys_IRC_001j(f: Facts, tax: Dollars) {
    ValidFacts(f) && tax == TaxOn(f.taxableIncome, f.filingStatus)
  }

  function Check_IRC_001j(f: Facts, tax: Dollars): seq<ClauseViolation>
    ensures |Check_IRC_001j(f, tax)| == 0 <==> ReturnObeys_IRC_001j(f, tax)
  {
    if !ValidFacts(f) then
      [ClauseViolation("IRC § 1(j)", "001j facts", "Not a return for 2025, or a taxable income below 0", TAX_YEAR, f.taxYear)]
    else if tax != TaxOn(f.taxableIncome, f.filingStatus) then
      [ClauseViolation(
        if Clause_3_a_2_TableApplies(f.taxableIncome) then "IRC § 3(a)" else "IRC § 1(j)(2)",
        if Clause_3_a_2_TableApplies(f.taxableIncome) then "3(a)" else "1(j)(2)",
        "Tax on taxable income", TaxOn(f.taxableIncome, f.filingStatus), tax)]
    else []
  }

  // ---------------------------------------------------------------------------
  // What the text means
  // ---------------------------------------------------------------------------

  lemma TaxByTableRises(t: RateTable, a: int, b: int, parts: int)
    requires Rises(t) && parts > 0 && a <= b
    ensures Clause_1_j_2_TaxByTable(t, a, parts) <= Clause_1_j_2_TaxByTable(t, b, parts)
  {
    Ordered(t, parts);
  }

  lemma Ordered(t: RateTable, parts: int)
    requires Rises(t) && parts > 0
    ensures 0 <= parts * t.end1 <= parts * t.end2 <= parts * t.end3 <= parts * t.end4 <= parts * t.end5 <= parts * t.end6
  {}

  // No bracket taxes more than the 37 percent, so the tax is never more than 37 percent of the income.
  lemma NeverMoreThanTheHighestRate(t: RateTable, amount: int, parts: int)
    requires Rises(t) && parts > 0 && 0 <= amount
    ensures 0 <= Clause_1_j_2_TaxByTable(t, amount, parts) <= RATE_7.value * amount
  {
    Ordered(t, parts);
  }

  // Counting in half dollars changes nothing.
  lemma HalfDollarsAreExact(t: RateTable, amount: Dollars)
    requires Rises(t)
    ensures Clause_1_j_2_TaxByTable(t, HALVES * amount, HALVES) == HALVES * Clause_1_j_2_TaxByTable(t, amount, 1)
  {}

  lemma RowsRise(a: Dollars, b: Dollars)
    requires 0 <= a <= b
    ensures Clause_3_a_TableRow(a).low <= Clause_3_a_TableRow(b).low
    ensures Clause_3_a_TableRow(a).high <= Clause_3_a_TableRow(b).high
  {}

  // The rows of the table stop where the Tax Computation Worksheet starts.
  lemma TheTableEndsAtTheCeiling(amount: Dollars)
    requires 0 <= amount && Clause_3_a_2_TableApplies(amount)
    ensures Clause_3_a_TableRow(amount).high <= CEILING_3a2.value
    ensures LEAST_CEILING_3a2.value <= CEILING_3a2.value
  {}

  // The table's tax lies between the rounded tax of § 1 on the two ends of the row.
  lemma TheTableStaysWithinItsRow(amount: Dollars, status: FilingStatus)
    requires 0 <= amount
    ensures var row := Clause_3_a_TableRow(amount);
            RoundRatio(Clause_1_j_1_ScheduleCents(row.low, status, TAX_YEAR), CENTS_PER_DOLLAR)
            <= Clause_3_a_TableTax(amount, status)
            <= RoundRatio(Clause_1_j_1_ScheduleCents(row.high, status, TAX_YEAR), CENTS_PER_DOLLAR)
  {
    var row := Clause_3_a_TableRow(amount);
    var t := Clause_1_j_3_TableFor(status, TAX_YEAR);
    var middle := row.low + row.high;
    HalfDollarsAreExact(t, row.low);
    HalfDollarsAreExact(t, row.high);
    TaxByTableRises(t, HALVES * row.low, middle, HALVES);
    TaxByTableRises(t, middle, HALVES * row.high, HALVES);
    RoundRatioMonotone(Clause_1_j_2_TaxByTable(t, HALVES * row.low, HALVES), Clause_1_j_2_TaxByTable(t, middle, HALVES), HALVES * CENTS_PER_DOLLAR);
    RoundRatioMonotone(Clause_1_j_2_TaxByTable(t, middle, HALVES), Clause_1_j_2_TaxByTable(t, HALVES * row.high, HALVES), HALVES * CENTS_PER_DOLLAR);
  }

  lemma TheTableRises(a: Dollars, b: Dollars, status: FilingStatus)
    requires 0 <= a <= b
    ensures Clause_3_a_TableTax(a, status) <= Clause_3_a_TableTax(b, status)
  {
    hide *;
    reveal Clause_3_a_TableTax(), HasTable(), HALVES, CENTS_PER_DOLLAR, PERCENT, TAX_YEAR;
    var t := Clause_1_j_3_TableFor(status, TAX_YEAR);
    RowsRise(a, b);
    var ra := Clause_3_a_TableRow(a);
    var rb := Clause_3_a_TableRow(b);
    TaxByTableRises(t, ra.low + ra.high, rb.low + rb.high, HALVES);
    RoundRatioMonotone(Clause_1_j_2_TaxByTable(t, ra.low + ra.high, HALVES), Clause_1_j_2_TaxByTable(t, rb.low + rb.high, HALVES), HALVES * CENTS_PER_DOLLAR);
  }

  lemma TheScheduleRises(a: Dollars, b: Dollars, status: FilingStatus)
    requires 0 <= a <= b
    ensures RoundRatio(Clause_1_j_1_ScheduleCents(a, status, TAX_YEAR), CENTS_PER_DOLLAR)
            <= RoundRatio(Clause_1_j_1_ScheduleCents(b, status, TAX_YEAR), CENTS_PER_DOLLAR)
  {
    TaxByTableRises(Clause_1_j_3_TableFor(status, TAX_YEAR), a, b, 1);
    RoundRatioMonotone(Clause_1_j_1_ScheduleCents(a, status, TAX_YEAR), Clause_1_j_1_ScheduleCents(b, status, TAX_YEAR), CENTS_PER_DOLLAR);
  }

  lemma WholeDollarsStay(dollars: Dollars)
    ensures RoundRatio(CENTS_PER_DOLLAR * dollars, CENTS_PER_DOLLAR) == dollars
  {}

  lemma TaxOnIsTheTable(amount: Dollars, status: FilingStatus)
    requires 0 <= amount && Clause_3_a_2_TableApplies(amount)
    ensures TaxOn(amount, status) == Clause_3_a_TableTax(amount, status)
  {
    WholeDollarsStay(Clause_3_a_TableTax(amount, status));
  }

  // More taxable income never means less tax, also from the table to the worksheet at $100,000.
  lemma MoreIncomeNeverLessTax(a: Dollars, b: Dollars, status: FilingStatus)
    requires 0 <= a <= b
    ensures TaxOn(a, status) <= TaxOn(b, status)
  {
    hide *;
    reveal Clause_3_a_2_TableApplies(), TaxOn(), Clause_3_c_TaxCents();
    if Clause_3_a_2_TableApplies(a) { TaxOnIsTheTable(a, status); }
    if Clause_3_a_2_TableApplies(b) {
      TaxOnIsTheTable(b, status);
      TheTableRises(a, b, status);
    } else if Clause_3_a_2_TableApplies(a) {
      TheTableStaysWithinItsRow(a, status);
      TheTableEndsAtTheCeiling(a);
      TheScheduleRises(Clause_3_a_TableRow(a).high, b, status);
    } else {
      TheScheduleRises(a, b, status);
    }
  }

  lemma TaxIsNeverBelowZero(amount: Dollars, status: FilingStatus)
    requires 0 <= amount
    ensures 0 <= Clause_3_c_TaxCents(amount, status)
    ensures 0 <= TaxOn(amount, status)
  {
    var t := Clause_1_j_3_TableFor(status, TAX_YEAR);
    var row := Clause_3_a_TableRow(amount);
    NeverMoreThanTheHighestRate(t, amount, 1);
    NeverMoreThanTheHighestRate(t, row.low + row.high, HALVES);
    RoundRatioNonNeg(Clause_1_j_2_TaxByTable(t, row.low + row.high, HALVES), HALVES * CENTS_PER_DOLLAR);
    RoundRatioNonNeg(Clause_3_c_TaxCents(amount, status), CENTS_PER_DOLLAR);
  }

  // The example under the Tax Table: a married couple with $25,300.
  lemma ExampleOfTheTaxTable()
    ensures TaxOn(EXAMPLE_INCOME.value, MFJ) == EXAMPLE_TAX.value
  {}

  // One dollar amount of the statute with its amount for 2025, and what its increase is rounded down to.
  datatype Indexed = Indexed(base: Dollars, now: Dollars, rounding: Dollars)

  // One cost-of-living adjustment c gives both increases: each is base × c, rounded down. The increase is
  // at most base × c and less than one step under it. So for every pair, the least c that the first
  // allows is under the most that the second allows.
  predicate FromOneAdjustment(a: Indexed, b: Indexed)
    requires a.rounding > 0
  {
    && (a.now - a.base) % a.rounding == 0
    && (a.now - a.base) * b.base < (b.now - b.base + b.rounding) * a.base
  }

  predicate AllFromOneAdjustment(amounts: seq<Indexed>)
    requires forall i :: 0 <= i < |amounts| ==> amounts[i].rounding > 0
  {
    forall i, j :: 0 <= i < |amounts| && 0 <= j < |amounts| ==> FromOneAdjustment(amounts[i], amounts[j])
  }

  // § 1(j)(3)(B)(ii) and (f)(7)(B): steps of $25 for a single person and a separate return, else of $50.
  function IndexedEnd(base: Dollars, now: Dollars, status: FilingStatus): Indexed {
    Indexed(base, now, if status == Single || status == MFS then ROUNDING_f7B.value else ROUNDING_f7A.value)
  }

  // Where the six rates end, with the amounts of 2018 and of 2025.
  function IndexedEnds(status: FilingStatus): seq<Indexed> {
    var printed := Clause_1_j_2_Tables(status);
    var now := Clause_1_j_3_B_PrescribedTables(status);
    [IndexedEnd(printed.end1, now.end1, status), IndexedEnd(printed.end2, now.end2, status),
     IndexedEnd(printed.end3, now.end3, status), IndexedEnd(printed.end4, now.end4, status),
     IndexedEnd(printed.end5, now.end5, status), IndexedEnd(printed.end6, now.end6, status)]
  }

  // The amounts of 2018 and of 2025 fit § 1(j)(3)(B): one adjustment, from 2017, gives all 24 ends of the four
  // tables. A wrong digit in most of them would break this. The library prints (B)(i) with the words "solely
  // for purposes of ... any rate bracket higher than 12 percent", which leave the lower brackets to another
  // base year. Pub. L. 119-21, § 70101(b) and (c), put them in for taxable years after 2025.
  lemma TheTablesOf2025AreTheIndexedOnes()
    ensures AllFromOneAdjustment(IndexedEnds(MFJ) + IndexedEnds(HOH) + IndexedEnds(Single) + IndexedEnds(MFS))
  {}

  // ---------------------------------------------------------------------------
  // Sources of each clause, and the subdivisions that are not here
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1_j_2_Tables", [
        IrsSourceIds.USC_s1__j_2_A,
        IrsSourceIds.USC_s1__j_2_B,
        IrsSourceIds.USC_s1__j_2_C,
        IrsSourceIds.USC_s1__j_2_D
      ]),
      ClauseCitation("Clause_1_j_3_B_PrescribedTables", [
        IrsSourceIds.USC_s1__j_3,
        IrsSourceIds.USC_s1__f_1,
        IrsSourceIds.USC_s1__f_2,
        IrsSourceIds.USC_s1__f_7,
        IrsSourceIds.CORPUS_irs_pub_17_2025__2025_tax_computation_worksheet_line_16__b05,
        IrsSourceIds.CORPUS_irs_pub_17_2025__2025_tax_computation_worksheet_line_16__b06,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03
      ]),
      ClauseCitation("Clause_1_j_3_TableFor", [
        IrsSourceIds.USC_s1__j_1,
        IrsSourceIds.USC_s1__j_3
      ]),
      ClauseCitation("Clause_1_j_2_TaxByTable", [
        IrsSourceIds.USC_s1__j_2_A,
        IrsSourceIds.USC_s1__j_2_B,
        IrsSourceIds.USC_s1__j_2_C,
        IrsSourceIds.USC_s1__j_2_D
      ]),
      ClauseCitation("Clause_1_j_1_ScheduleCents", [
        IrsSourceIds.USC_s1__j_1,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03
      ]),
      ClauseCitation("Clause_3_a_TableRow", [
        IrsSourceIds.USC_s3__a,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b03,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b07
      ]),
      ClauseCitation("Clause_3_a_TableTax", [
        IrsSourceIds.USC_s3__a,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b02,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__assemble_your__b03
      ]),
      ClauseCitation("Clause_3_a_2_TableApplies", [
        IrsSourceIds.USC_s3__a,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__tax_table_or_tax_computation_work__b01
      ]),
      ClauseCitation("Clause_3_c_TaxCents", [
        IrsSourceIds.USC_s3__c
      ])
    ]
  }

  const OTHER_TABLE: string := "Subsection (j)(2) puts another table in the place of this one for 2018 and later years"
  const ADJUSTMENT: string := "How the Bureau of Labor Statistics index gives the adjustment. The Secretary's tables for 2025 are taken as printed, and a lemma checks that one adjustment gives them all"
  const KIDDIE_TAX: string := "The tax of a child with unearned income, and the parent's election on Form 8814 (IRC_001g_KiddieTax). The engine computes both. No module here covers them"
  const GAINS: string := "The rates for net capital gain and qualified dividends: IRC_001h_CapitalGains"
  const NOT_AFTER_2017: string := "Subsection (j)(1)(A): subsection (i) shall not apply after 2017"
  const ESTATES: string := "The tax of an estate or a trust. The module is for an individual's return"

  // What Form 1040 line 16 adds to the tax on taxable income.
  const OTHER_TAXES_1: string := "Form 1040 line 16 adds the taxes of Forms 8814 and 4972, of section 962, of an education credit recapture and of section 1291 (Form 8621). The module gives the tax on taxable income only. The sweep takes each of them off line 16 and prints its amount"
  const OTHER_TAXES_2: string := "Form 1040 line 16 also adds the tax of Form 8978 (section 6226). The sweep takes it off and prints its amount"
  const OTHER_TAXES_3: string := "Form 1040 line 16 also adds a tax triggered under section 965(i). No scenario has one"

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_001j_RateSchedule",
      coveredSections := [IrsSourceIds.SEC_USC_s1, IrsSourceIds.SEC_USC_s3],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.CORPUS_irs_1040_inst_2025__line_16__b01, OTHER_TAXES_1),
        OutOfScopeBlock(IrsSourceIds.CORPUS_irs_1040_inst_2025__line_16__b02, OTHER_TAXES_2),
        OutOfScopeBlock(IrsSourceIds.CORPUS_irs_1040_inst_2025__single_1__b02, OTHER_TAXES_3),
        OutOfScopeBlock(IrsSourceIds.USC_s1__a, OTHER_TABLE),
        OutOfScopeBlock(IrsSourceIds.USC_s1__b, OTHER_TABLE),
        OutOfScopeBlock(IrsSourceIds.USC_s1__c, OTHER_TABLE),
        OutOfScopeBlock(IrsSourceIds.USC_s1__d, OTHER_TABLE),
        OutOfScopeBlock(IrsSourceIds.USC_s1__e, ESTATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_3, ADJUSTMENT),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_4, ADJUSTMENT),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_5, ADJUSTMENT),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_6, ADJUSTMENT),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_8, "The width of the old 15 percent bracket. Subsection (j)(3)(B)(iii): (f)(8) shall not apply"),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_1, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_2, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_3, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4_A, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4_B, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4_C, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_5, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_6, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_7_A, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_7_B, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_7_C, KIDDIE_TAX),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_A, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_B, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_C, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_D, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_E, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_F, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_2, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_3, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_4, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_5, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_6, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_7, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_8, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_9, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_10, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_A, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_i, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_ii, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_iii, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_i, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_ii, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_iii, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_iv, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_D, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_A, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_B, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_C, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_2, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_A, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_B, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_C, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_4, NOT_AFTER_2017),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_E, ESTATES),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_F, "What a rate of subsection (c) means in other sections. It changes no table"),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_4, "Repealed by Pub. L. 116-94. It has no text"),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_5_A, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_5_B, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_5_C, GAINS),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_6, "No blend of two years' rates under section 15. No rate changes in 2025"),
        OutOfScopeBlock(IrsSourceIds.USC_s3__b, "A return for less than 12 months after a change of the accounting period, and estates and trusts, have no table. The engine has no fact for a short period, so the module does not cover one"),
        OutOfScopeBlock(IrsSourceIds.USC_s3__d, "Taxable income is that of section 63. Form 1040 line 15 is an input here"),
        OutOfScopeBlock(IrsSourceIds.USC_s3__e, "A person can ask the Secretary to figure the tax (section 6014). It changes no amount")
      ]
    )
  }
}
