/*
 * California R&TC § 17041 and § 17048: the income tax of a resident for tax year 2025, on Form 540
 * lines 11 to 35. CA_RTC_17041_NR_NonresidentRatio (Form 540NR) uses the same tax, the same standard
 * deduction and the same exemption credits.
 *
 * Two ways to figure the tax on taxable income:
 *   - § 17048(a): the Franchise Tax Board's tax table, up to $100,000. No text says how the Board
 *     figures an entry. The rule here (the tax of § 17041 at the middle of the row) gives each of the
 *     3,003 amounts that the 2025 table prints. The sweep compares all of them.
 *   - § 17041: the brackets, above $100,000. The rates 10.3, 11.3 and 12.3 percent are not in the
 *     Revenue and Taxation Code. They are in the California Constitution, article XIII,
 *     § 36(f)(2) and (3), which changes § 17041 for taxable years from 2012 to 2030.
 *
 * Not covered here:
 *   - Form 540 2EZ. It has its own table, which already takes off the standard deduction and credits.
 *   - The itemized deductions (Schedule CA (540), line 29) and the columns of Schedule CA (540), line 27.
 *   - The tax of a child on form FTB 3800 and the election on form FTB 3803
 *     (CA_RTC_19136_17041g_EstTaxKiddie). Their amounts are inputs.
 *   - A return for less than 12 months after a change of accounting period (§ 17048(b)(2)). It uses the
 *     brackets, not the table. The engine figures calendar years only, and no fact states such a year.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17041_TaxBrackets {
  import opened TaxCore
  import CaSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // § 17041(a)(1): the rates, and the brackets before § 17041(h) recomputes them.
  const RATE_1_a1 := StatuteNumber(1, "1% of the taxable income", CaSourceIds.CA_RTC_s17041__a)
  const RATE_2_a1 := StatuteNumber(2, "$36.50 plus 2% of the excess over $3,650", CaSourceIds.CA_RTC_s17041__a)
  const RATE_3_a1 := StatuteNumber(4, "$136.50 plus 4% of the excess over $8,650", CaSourceIds.CA_RTC_s17041__a)
  const RATE_4_a1 := StatuteNumber(6, "$336.50 plus 6% of the excess over $13,650", CaSourceIds.CA_RTC_s17041__a)
  const RATE_5_a1 := StatuteNumber(8, "$654.50 plus 8% of the excess over $18,950", CaSourceIds.CA_RTC_s17041__a)
  const RATE_6_a1 := StatuteNumber(9, "$1,054.50 plus 9.3% of the excess over $23,950", CaSourceIds.CA_RTC_s17041__a)
  const OVER_2_a1 := StatuteNumber(3650, "2% of the excess over $3,650", CaSourceIds.CA_RTC_s17041__a)
  const OVER_3_a1 := StatuteNumber(8650, "4% of the excess over $8,650", CaSourceIds.CA_RTC_s17041__a)
  const OVER_4_a1 := StatuteNumber(13650, "6% of the excess over $13,650", CaSourceIds.CA_RTC_s17041__a)
  const OVER_5_a1 := StatuteNumber(18950, "8% of the excess over $18,950", CaSourceIds.CA_RTC_s17041__a)
  const OVER_6_a1 := StatuteNumber(23950, "9.3% of the excess over $23,950", CaSourceIds.CA_RTC_s17041__a)

  // § 17041(c)(1): the brackets of a head of a household. It prints the rates of (a)(1) again.
  const OVER_2_c1 := StatuteNumber(7300, "2% of the excess over $7,300", CaSourceIds.CA_RTC_s17041__c_1)
  const OVER_3_c1 := StatuteNumber(17300, "4% of the excess over $17,300", CaSourceIds.CA_RTC_s17041__c_1)
  const OVER_4_c1 := StatuteNumber(22300, "6% of the excess over $22,300", CaSourceIds.CA_RTC_s17041__c_1)
  const OVER_5_c1 := StatuteNumber(27600, "8% of the excess over $27,600", CaSourceIds.CA_RTC_s17041__c_1)
  const OVER_6_c1 := StatuteNumber(32600, "9.3% of the excess over $32,600", CaSourceIds.CA_RTC_s17041__c_1)

  // § 17041(a)(2) and (c)(2): 0.25 percent more in 2009 and 2010.
  const ADDED_FROM_a2 := StatuteNumber(2009, "beginning on or after January 1, 2009, and before", CaSourceIds.CA_RTC_s17041__a)
  const ADDED_BEFORE_a2 := StatuteNumber(2011, "and before January 1, 2011", CaSourceIds.CA_RTC_s17041__a)
  const ADDED_RATE_a2 := StatuteNumber(25, "increased by adding 0.25 percent to each percentage", CaSourceIds.CA_RTC_s17041__a)

  // § 17041(h): the brackets that the Board recomputes each year. It prints the 2025 ones in Schedule X
  // (single, separate) and Schedule Z (head of household), with all nine rates.
  const RECOMPUTED_FROM_h := StatuteNumber(1988, "beginning on or after January 1, 1988", CaSourceIds.CA_RTC_s17041__h)
  const OVER_2_X := StatuteNumber(11079, "11,079 26,264 110.79 + 2.00% 11,079", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const OVER_3_X := StatuteNumber(26264, "26,264 41,452 414.49 + 4.00% 26,264", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const OVER_4_X := StatuteNumber(41452, "41,452 57,542 1,022.01 + 6.00% 41,452", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const OVER_5_X := StatuteNumber(57542, "57,542 72,724 1,987.41 + 8.00% 57,542", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const OVER_6_X := StatuteNumber(72724, "72,724 371,479 3,201.97 + 9.30% 72,724", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const OVER_7_X := StatuteNumber(371479, "371,479 445,771 30,986.19 + 10.30% 371,479", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const OVER_8_X := StatuteNumber(445771, "445,771 742,953 38,638.27 + 11.30% 445,771", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const OVER_9_X := StatuteNumber(742953, "742,953 AND OVER 72,219.84 + 12.30% 742,953", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const OVER_2_Z := StatuteNumber(22173, "22,173 52,530 221.73 + 2.00% 22,173", CaSourceIds.CORPUS_ca_540nr_booklet_2025__head_of_household_2__b01)
  const OVER_3_Z := StatuteNumber(52530, "52,530 67,716 828.87 + 4.00% 52,530", CaSourceIds.CORPUS_ca_540nr_booklet_2025__head_of_household_2__b01)
  const OVER_4_Z := StatuteNumber(67716, "67,716 83,805 1,436.31 + 6.00% 67,716", CaSourceIds.CORPUS_ca_540nr_booklet_2025__head_of_household_2__b01)
  const OVER_5_Z := StatuteNumber(83805, "83,805 98,990 2,401.65 + 8.00% 83,805", CaSourceIds.CORPUS_ca_540nr_booklet_2025__head_of_household_2__b01)
  const OVER_6_Z := StatuteNumber(98990, "98,990 505,208 3,616.45 + 9.30% 98,990", CaSourceIds.CORPUS_ca_540nr_booklet_2025__head_of_household_2__b01)
  const OVER_7_Z := StatuteNumber(505208, "505,208 606,251 41,394.72 + 10.30% 505,208", CaSourceIds.CORPUS_ca_540nr_booklet_2025__head_of_household_2__b01)
  const OVER_8_Z := StatuteNumber(606251, "606,251 1,010,417 51,802.15 + 11.30% 606,251", CaSourceIds.CORPUS_ca_540nr_booklet_2025__head_of_household_2__b01)
  const OVER_9_Z := StatuteNumber(1010417, "1,010,417 AND OVER 97,472.91 + 12.30% 1,010,417", CaSourceIds.CORPUS_ca_540nr_booklet_2025__head_of_household_2__b01)

  // Cal. Const., art. XIII, § 36(f)(2)(A) and (3)(A): "the tax rate is 10.3 percent of the excess over
  // two hundred fifty thousand dollars", then 11.3 and 12.3. The library does not hold the
  // Constitution, so the block is the Board's schedule, which prints the same rates.
  const RATE_7_CONST := StatuteNumber(10, "30,986.19 + 10.30% 371,479", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const RATE_8_CONST := StatuteNumber(11, "38,638.27 + 11.30% 445,771", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const RATE_9_CONST := StatuteNumber(12, "72,219.84 + 12.30% 742,953", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  // The hundredths of the last four rates: 9.30, 10.30, 11.30 and 12.30 percent.
  const RATE_6_HUNDREDTHS := StatuteNumber(30, "3,201.97 + 9.30% 72,724", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const RATE_7_HUNDREDTHS := StatuteNumber(30, "30,986.19 + 10.30% 371,479", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const RATE_8_HUNDREDTHS := StatuteNumber(30, "38,638.27 + 11.30% 445,771", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)
  const RATE_9_HUNDREDTHS := StatuteNumber(30, "72,219.84 + 12.30% 742,953", CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01)

  // § 17048(a): the table. Its first row runs from $1 to $50, so each later row but the last runs from
  // $50 below a multiple of $100 to $50 above it.
  const TABLE_STEP := StatuteNumber(100, "in income progressions of not less than one hundred dollars ($100)", CaSourceIds.CA_RTC_s17048__a)
  const TABLE_FIRST_ROW_END := StatuteNumber(50, "$1 $50 $0 $0 $0", CaSourceIds.CORPUS_ca_540nr_booklet_2025__if_your_taxable__b01)
  const TABLE_END := StatuteNumber(100000, "$100,000 or less, use the tax table", CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b01)

  // § 17073.5: the standard deduction, as the Franchise Tax Board recomputes it for 2025.
  const STANDARD_SINGLE_2025 := StatuteNumber(5706, "Single or married/RDP filing separately. See instructions $5,706", CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10)
  const STANDARD_JOINT_2025 := StatuteNumber(11412, "Married/RDP filing jointly, head of household, or qualifying surviving spouse/RDP $11,412", CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10)
  // § 17073.5(c)(2) keeps IRC § 63(c)(5): a dependent of another gets the greater of an amount, or an
  // addition to earned income. These are its 2025 amounts.
  const DEPENDENT_MINIMUM_2025 := StatuteNumber(1350, "Minimum standard deduction $1,350.00", CaSourceIds.CORPUS_ca_540nr_booklet_2025__california_standard_deduction_worksheet_for_dependents__b01)
  const DEPENDENT_ADDITION_2025 := StatuteNumber(450, "Add $450 to your earned income", CaSourceIds.CORPUS_irs_1040_inst_2025__line_16__b03)

  // § 17054: the exemption credits, as the 2025 form prints them.
  const PERSONAL_EXEMPTION_2025 := StatuteNumber(153, "8 X $153 =", CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_1__b02)
  const DEPENDENT_EXEMPTION_2025 := StatuteNumber(475, "10 X $475 =", CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_1__b02)

  // § 17054.1: the credits get smaller above an income limit.
  const LIMIT_REDUCTION_a1 := StatuteNumber(6, "reduced by six dollars ($6) for each", CaSourceIds.CA_RTC_s17054_1__a)
  const LIMIT_STEP_a1 := StatuteNumber(2500, "two thousand five hundred dollars ($2,500), or fraction thereof", CaSourceIds.CA_RTC_s17054_1__a)
  const LIMIT_STEP_SEPARATE_a3 := StatuteNumber(1250, "substituting “one thousand two hundred fifty dollars ($1,250).”", CaSourceIds.CA_RTC_s17054_1__a)
  const LIMIT_SINGLE_2025 := StatuteNumber(252203, "Single or married/RDP filing separately $252,203", CaSourceIds.CORPUS_ca_540nr_booklet_2025__agi_limitation_worksheet__b01)
  const LIMIT_JOINT_2025 := StatuteNumber(504411, "Married/RDP filing jointly or qualifying surviving spouse/RDP . . . . . $504,411", CaSourceIds.CORPUS_ca_540nr_booklet_2025__agi_limitation_worksheet__b01)
  const LIMIT_HEAD_2025 := StatuteNumber(378310, "Head of household $378,310", CaSourceIds.CORPUS_ca_540nr_booklet_2025__agi_limitation_worksheet__b01)

  // The Board's worked example, used by a theorem at the end.
  const EXAMPLE_INCOME := StatuteNumber(125000, "their taxable income. $ 125,000 $", CaSourceIds.CORPUS_ca_540nr_booklet_2025__example_your_income__b01)
  const EXAMPLE_TAX := StatuteNumber(4768, "they will enter $4,768 on", CaSourceIds.CORPUS_ca_540nr_booklet_2025__example_your_income__b01)

  // ---------------------------------------------------------------------------
  // Conflicts between the texts. The code selects each rule from `.chosen`.
  // ---------------------------------------------------------------------------

  // § 17041(a)(1) and (c)(1) end at 9.3 percent. The Constitution says that this rate and bracket
  // "shall be modified by each of the following", and that the new rates "shall be deemed to be
  // established and imposed under Section 17041".
  datatype TopRates = OfTheConstitution | OfTheCodeAsPrinted
  const ACTIVE_TOP_RATES_RULE: RuleChoice<TopRates> := RuleChoice(
    id             := "CA17041-TOP-RATES",
    chosen         := OfTheConstitution,
    rejected       := OfTheCodeAsPrinted,
    chosenSource   := "Cal. Const., art. XIII, § 36(f)(2) and (3) (Propositions 30 and 55); " + CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01,
    rejectedSource := CaSourceIds.CA_RTC_s17041__a + "; " + CaSourceIds.CA_RTC_s17041__c_1,
    reason         := "The Constitution is above the Code. For taxable years beginning on or after January 1, 2012, and before January 1, 2031, it replaces the 9.3 percent bracket with 9.3, 10.3, 11.3 and 12.3 percent. The Code still prints 9.3 percent as the last rate."
  )

  // § 17041 gives the exact tax at $50,000, and § 17048(a) the table's entry for the row that holds it.
  datatype UpToTableEnd = TableEntry | ExactBracketTax
  const ACTIVE_TABLE_RULE: RuleChoice<UpToTableEnd> := RuleChoice(
    id             := "CA17048-TABLE-IN-LIEU",
    chosen         := TableEntry,
    rejected       := ExactBracketTax,
    chosenSource   := CaSourceIds.CA_RTC_s17048__a,
    rejectedSource := CaSourceIds.CA_RTC_s17041__a,
    reason         := "§ 17048(a) applies \"in lieu of the tax imposed under Section 17041\" to the incomes that the Franchise Tax Board prescribes, and the Board prescribes $100,000 or less."
  )

  // § 17048(b)(1) takes an individual with the tax on a lump-sum distribution (Schedule G-1) out of the
  // table. The instructions for line 31 send every income of $100,000 or less to the table.
  datatype LumpSumReturn = UsesTheBrackets | UsesTheTable
  const ACTIVE_LUMP_SUM_RULE: RuleChoice<LumpSumReturn> := RuleChoice(
    id             := "CA17048-LUMP-SUM",
    chosen         := UsesTheBrackets,
    rejected       := UsesTheTable,
    chosenSource   := CaSourceIds.CA_RTC_s17048__b,
    rejectedSource := CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b01,
    reason         := "The statute says that the table \"shall not apply\" to an individual to whom § 17504(b) applies for the year. The instructions do not mention the exception, and no published source explains why. Without one, the statute decides."
  )

  // The tax where a bracket starts. The statute's own table states it in dollars and cents ("$136.50
  // plus 4%"), and the Board's 2025 schedules round it to the cent: $30,986.19 for $30,986.185.
  datatype StartAmount = RoundedToTheCent | NotRounded
  const ACTIVE_START_AMOUNT_RULE: RuleChoice<StartAmount> := RuleChoice(
    id             := "CA17041-START-AMOUNT",
    chosen         := RoundedToTheCent,
    rejected       := NotRounded,
    chosenSource   := CaSourceIds.CA_RTC_s17041__h + "; " + CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01,
    rejectedSource := CaSourceIds.CA_RTC_s17041__a + "; " + CaSourceIds.CA_RTC_s17045__text,
    reason         := "§ 17041(h) makes the Franchise Tax Board recompute the brackets, and its schedules are the result. The rates alone, or twice the tax on half of a joint income, give a start that differs by at most half a cent for each bracket. That changes a tax by $1 at some incomes above $371,479."
  )

  // Step 4 of the Board's schedules: "They round the amount from Step 3 to two decimals (if necessary)
  // and add it to the tax amount for their income range." Then the whole dollar. § 18623(c) keeps the
  // whole-dollar rule for the final amount and says nothing about cents, so the texts agree.
  datatype ScheduleCents = RoundedInStep4 | KeptToTheEnd
  const ACTIVE_SCHEDULE_CENTS_RULE: RuleChoice<ScheduleCents> := RuleChoice(
    id             := "CA17041-SCHEDULE-CENTS",
    chosen         := RoundedInStep4,
    rejected       := KeptToTheEnd,
    chosenSource   := CaSourceIds.CA_RTC_s17041__h + "; " + CaSourceIds.CORPUS_ca_540nr_booklet_2025__example_your_income__b01,
    rejectedSource := CaSourceIds.CA_RTC_s18623__a + "; " + CaSourceIds.CA_RTC_s18623__c,
    reason         := "The step belongs to the schedules that § 17041(h) makes the Board publish. On $100,020 the tax is $5,740.498: step 4 makes it $5,740.50, and the return shows $5,741. Without the step it is $5,740. The step is for this tax only, so no other product is rounded to the cent."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    var name := "CA_RTC_17041_TaxBrackets";
    [
      RuleConflictRecord(
        ACTIVE_TOP_RATES_RULE.id, name, "full_conflict",
        "OfTheConstitution", "OfTheCodeAsPrinted",
        ACTIVE_TOP_RATES_RULE.chosenSource, ACTIVE_TOP_RATES_RULE.rejectedSource,
        "Taxable income above $371,479 (single, separate), $742,958 (joint, surviving spouse) or $505,208 (head of household)",
        ACTIVE_TOP_RATES_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_TABLE_RULE.id, name, "delegated_table",
        "TableEntry", "ExactBracketTax",
        ACTIVE_TABLE_RULE.chosenSource, ACTIVE_TABLE_RULE.rejectedSource,
        "Taxable income of $100,000 or less",
        ACTIVE_TABLE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LUMP_SUM_RULE.id, name, "partial_conflict",
        "UsesTheBrackets", "UsesTheTable",
        ACTIVE_LUMP_SUM_RULE.chosenSource, ACTIVE_LUMP_SUM_RULE.rejectedSource,
        "Taxable income of $100,000 or less on a return with Schedule G-1",
        ACTIVE_LUMP_SUM_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_START_AMOUNT_RULE.id, name, "partial_conflict",
        "RoundedToTheCent", "NotRounded",
        ACTIVE_START_AMOUNT_RULE.chosenSource, ACTIVE_START_AMOUNT_RULE.rejectedSource,
        "Taxable income in the brackets above 9.3 percent, where the cent changes the rounded tax",
        ACTIVE_START_AMOUNT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_SCHEDULE_CENTS_RULE.id, name, "choice",
        "RoundedInStep4", "KeptToTheEnd",
        ACTIVE_SCHEDULE_CENTS_RULE.chosenSource, ACTIVE_SCHEDULE_CENTS_RULE.rejectedSource,
        "A tax from the brackets with a fraction from 49.5 up to 50 cents",
        ACTIVE_SCHEDULE_CENTS_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and the completed return
  // ---------------------------------------------------------------------------

  // Line 31 of a child's return, when form FTB 3800 files: the tax on its line 18.
  datatype ChildTax = NoForm3800 | OnForm3800(tax: Dollars)

  datatype Facts = Facts(
    filingStatus: FilingStatus,        // The California status (a registered domestic partner's can differ)
    federalAgi: Dollars,               // Form 1040 line 11b (IRC § 62), or Schedule RDP line 27, column D
    scheduleCaColumnB: Dollars,        // Schedule CA (540) line 27, column B (§ 17072). No sweep checks it.
    scheduleCaColumnC: Dollars,        // The same line, column C (§ 17072). No sweep checks it.
    itemizedDeductions: Dollars,       // Schedule CA (540) line 29; 0 with none. No sweep checks it.
    dependentOfAnother: bool,          // Line 6: another taxpayer can claim the filer (or the joint spouse)
    earnedIncome: Dollars,             // IRC § 63(c)(5)(B): read only when dependentOfAnother
    spouseItemizes: bool,              // IRC § 63(c)(6)(A): the spouse's separate return itemizes
    personalExemptions: int,           // The counts on lines 7, 8 and 9 (§ 17054(a) to (c), (e) and (f))
    dependentExemptions: int,          // The count on line 10 (§ 17054(d))
    childTax: ChildTax,                // § 17041(g). No sweep checks form FTB 3800.
    parentsElectionTax: Dollars,       // § 17041(g): form FTB 3803, line 9. No sweep checks it.
    hasLumpSumTax: bool,               // § 17504(b) applies: Schedule G-1 files
    otherTax: Dollars                  // Line 34: Schedule G-1 (§ 17504) and form FTB 5870A. No module covers it.
  )

  // Counts and taxes that are not below 0. A return cannot be right on other facts.
  predicate ValidFacts(f: Facts) {
    && f.personalExemptions >= 0
    && f.dependentExemptions >= 0
    && (f.childTax.OnForm3800? ==> f.childTax.tax >= 0)
    && f.parentsElectionTax >= 0
    && f.otherTax >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    lines7to9: Dollars,
    line10: Dollars,
    line11: Dollars,
    line13: Dollars,
    line14: Dollars,
    line15: Dollars,
    line16: Dollars,
    line17: Dollars,
    scheduleCaLine30: Dollars,         // Schedule CA (540), Part II; line 18 again when it does not file
    line18: Dollars,
    line19: Dollars,
    taxTableBox: bool,
    rateScheduleBox: bool,
    line31: Dollars,
    line32: Dollars,
    line33: Dollars,
    line35: Dollars
  )

  // ---------------------------------------------------------------------------
  // § 17041: the brackets
  // ---------------------------------------------------------------------------

  // One row of a schedule: the rate, in hundredths of a percent, on income over an amount.
  datatype Bracket = Bracket(over: Dollars, rate: BasisPoints)

  function Rate(percent: int, hundredths: int): BasisPoints {
    percent * PERCENT + hundredths
  }

  // § 17041(h): "For each taxable year beginning on or after January 1, 1988, the Franchise Tax Board
  // shall recompute the income tax brackets prescribed in subdivisions (a) and (c)."
  predicate Clause_17041_h_Recomputed(taxYear: int) {
    taxYear >= RECOMPUTED_FROM_h.value
  }

  // § 17041(a)(2) and (c)(2): 0.25 percent on each percentage, for 2009 and 2010 only.
  function Clause_17041_a_2_AddedRate(taxYear: int): BasisPoints
    ensures Clause_17041_a_2_AddedRate(taxYear) >= 0
  {
    if ADDED_FROM_a2.value <= taxYear < ADDED_BEFORE_a2.value then ADDED_RATE_a2.value else 0
  }

  // The six rows that the Code prints, with the amounts that its brackets start over.
  function CodeRows(over2: Dollars, over3: Dollars, over4: Dollars, over5: Dollars, over6: Dollars, added: BasisPoints): seq<Bracket> {
    [
      Bracket(0, Rate(RATE_1_a1.value, added)),
      Bracket(over2, Rate(RATE_2_a1.value, added)),
      Bracket(over3, Rate(RATE_3_a1.value, added)),
      Bracket(over4, Rate(RATE_4_a1.value, added)),
      Bracket(over5, Rate(RATE_5_a1.value, added)),
      Bracket(over6, Rate(RATE_6_a1.value, RATE_6_HUNDREDTHS.value + added))
    ]
  }

  // Cal. Const., art. XIII, § 36(f)(2) and (3): the rows it adds. Subparagraph (B): their brackets
  // "shall be recomputed, as otherwise provided in subdivision (h) of Section 17041". The rows are for
  // taxable years from 2012 to 2030 only. These two years are not a test here, because the library has
  // no block that prints them for these rates, and each number must cite its block. The module figures
  // 2025 only (TAX_YEAR), which is inside the range.
  function Clause_36_f_TopRows(over7: Dollars, over8: Dollars, over9: Dollars, added: BasisPoints): seq<Bracket> {
    match ACTIVE_TOP_RATES_RULE.chosen
    case OfTheCodeAsPrinted => []
    case OfTheConstitution => [
      Bracket(over7, Rate(RATE_7_CONST.value, RATE_7_HUNDREDTHS.value + added)),
      Bracket(over8, Rate(RATE_8_CONST.value, RATE_8_HUNDREDTHS.value + added)),
      Bracket(over9, Rate(RATE_9_CONST.value, RATE_9_HUNDREDTHS.value + added))
    ]
  }

  // § 17041(a)(1): every resident "except the head of a household". Schedule X.
  function Clause_17041_a_1_Brackets(taxYear: int): seq<Bracket>
    ensures ValidBrackets(Clause_17041_a_1_Brackets(taxYear))
  {
    var added := Clause_17041_a_2_AddedRate(taxYear);
    if Clause_17041_h_Recomputed(taxYear) then
      CodeRows(OVER_2_X.value, OVER_3_X.value, OVER_4_X.value, OVER_5_X.value, OVER_6_X.value, added)
      + Clause_36_f_TopRows(OVER_7_X.value, OVER_8_X.value, OVER_9_X.value, added)
    else
      CodeRows(OVER_2_a1.value, OVER_3_a1.value, OVER_4_a1.value, OVER_5_a1.value, OVER_6_a1.value, added)
  }

  // § 17041(c)(1): "when the resident is the head of a household". Schedule Z.
  function Clause_17041_c_1_Brackets(taxYear: int): seq<Bracket>
    ensures ValidBrackets(Clause_17041_c_1_Brackets(taxYear))
  {
    var added := Clause_17041_a_2_AddedRate(taxYear);
    if Clause_17041_h_Recomputed(taxYear) then
      CodeRows(OVER_2_Z.value, OVER_3_Z.value, OVER_4_Z.value, OVER_5_Z.value, OVER_6_Z.value, added)
      + Clause_36_f_TopRows(OVER_7_Z.value, OVER_8_Z.value, OVER_9_Z.value, added)
    else
      CodeRows(OVER_2_c1.value, OVER_3_c1.value, OVER_4_c1.value, OVER_5_c1.value, OVER_6_c1.value, added)
  }

  predicate ValidBrackets(brackets: seq<Bracket>) {
    && |brackets| > 0
    && brackets[0].over == 0
    && (forall i :: 0 <= i < |brackets| ==> brackets[i].rate >= 0)
    && (forall i, j :: 0 <= i < j < |brackets| ==> brackets[i].over < brackets[j].over)
  }

  // § 17045: on a joint return, and on the return of a surviving spouse, "the tax imposed by Section
  // 17041 shall be twice the tax which would be imposed if the taxable income were cut in one-half".
  // That is the same as each bracket starting at twice the amount (see the theorem below). The
  // Board's Schedule Y is this table.
  function Clause_17045_JointBrackets(brackets: seq<Bracket>): seq<Bracket>
    requires ValidBrackets(brackets)
    ensures ValidBrackets(Clause_17045_JointBrackets(brackets))
    ensures |Clause_17045_JointBrackets(brackets)| == |brackets|
  {
    seq(|brackets|, i requires 0 <= i < |brackets| =>
      Bracket(brackets[i].over + brackets[i].over, brackets[i].rate))
  }

  function Clause_17041_Brackets(status: FilingStatus, taxYear: int): seq<Bracket>
    ensures ValidBrackets(Clause_17041_Brackets(status, taxYear))
  {
    match status
    case HOH => Clause_17041_c_1_Brackets(taxYear)
    case MFJ => Clause_17045_JointBrackets(Clause_17041_a_1_Brackets(taxYear))
    case QSS => Clause_17045_JointBrackets(Clause_17041_a_1_Brackets(taxYear))
    case Single => Clause_17041_a_1_Brackets(taxYear)
    case MFS => Clause_17041_a_1_Brackets(taxYear)
  }

  // ---------------------------------------------------------------------------
  // The tax from a schedule. Amounts are in hundredths of a cent: dollars times a rate.
  // ---------------------------------------------------------------------------

  // The tax on the income up to the start of a bracket: "$1,022.01 plus 6 percent" starts at $1,022.01.
  function TaxAtStart(brackets: seq<Bracket>, i: nat, reading: StartAmount): int
    requires i < |brackets|
    decreases i
  {
    if i == 0 then 0
    else
      var exact := TaxAtStart(brackets, i - 1, reading)
        + (brackets[i].over - brackets[i - 1].over) * brackets[i - 1].rate;
      match reading
      case RoundedToTheCent => RoundRatio(exact, PERCENT) * PERCENT
      case NotRounded => exact
  }

  // The tax on an income that is not above bracket `i`: the start of its own bracket plus the rate on the rest.
  function TaxInBrackets(brackets: seq<Bracket>, income: Dollars, i: nat, reading: StartAmount): int
    requires i < |brackets|
    decreases i
  {
    if i == 0 || income > brackets[i].over then
      TaxAtStart(brackets, i, reading) + (income - brackets[i].over) * brackets[i].rate
    else
      TaxInBrackets(brackets, income, i - 1, reading)
  }

  function Clause_17041_BracketTax(status: FilingStatus, income: Dollars): int {
    var brackets := Clause_17041_Brackets(status, TAX_YEAR);
    TaxInBrackets(brackets, income, |brackets| - 1, ACTIVE_START_AMOUNT_RULE.chosen)
  }

  // § 18623(a)(2): the tax in whole dollars, one-half dollar or more going up. The start of a bracket
  // is in whole cents, so to round the tax to the cent is to round the amount from step 3.
  function Clause_18623_a_WholeDollars(hundredthsOfCents: int): Dollars {
    match ACTIVE_SCHEDULE_CENTS_RULE.chosen
    case RoundedInStep4 => RoundRatio(RoundRatio(hundredthsOfCents, PERCENT), PERCENT)
    case KeptToTheEnd => RoundRatio(hundredthsOfCents, PERCENT * PERCENT)
  }

  // ---------------------------------------------------------------------------
  // § 17048: the tax table
  // ---------------------------------------------------------------------------

  // The rows are $100 long and centred on the multiples of $100. The first starts at $1 and the last
  // ends at $100,000, so these two are half as long.
  datatype TableRow = TableRow(over: Dollars, notOver: Dollars)

  function Clause_17048_a_Row(income: Dollars): TableRow
    requires 0 <= income <= TABLE_END.value
  {
    var centre := (income + TABLE_STEP.value - TABLE_FIRST_ROW_END.value - 1) / TABLE_STEP.value * TABLE_STEP.value;
    TableRow(
      Max(0, centre - TABLE_FIRST_ROW_END.value),
      Min(TABLE_END.value, centre + TABLE_FIRST_ROW_END.value)
    )
  }

  // The number of dollars halfway along a row (always whole: the sum is even).
  function Middle(row: TableRow): Dollars {
    (row.over + row.notOver) / (1 + 1)
  }

  // "The tax tables shall reflect the tax imposed under Section 17041."
  function Clause_17048_a_TableTax(status: FilingStatus, income: Dollars): Dollars
    requires 0 <= income <= TABLE_END.value
  {
    Clause_18623_a_WholeDollars(Clause_17041_BracketTax(status, Middle(Clause_17048_a_Row(income))))
  }

  // § 17048(a): "individuals with taxable income of such amounts as prescribed by the Franchise Tax
  // Board", less the individuals of (b)(1). Paragraph (b)(2) also takes out a return for less than 12
  // months, and (b)(3) an estate or trust: the engine figures neither, so no fact here states them.
  predicate Clause_17048_TableApplies(income: Dollars, hasLumpSumTax: bool) {
    && ACTIVE_TABLE_RULE.chosen == TableEntry
    && income <= TABLE_END.value
    && (hasLumpSumTax ==> ACTIVE_LUMP_SUM_RULE.chosen == UsesTheTable)
  }

  // The tax on taxable income, of § 17041 or § 17048. Form 540NR line 31 uses it too.
  function Clause_17048_Tax(status: FilingStatus, income: Dollars, hasLumpSumTax: bool): Dollars
    requires income >= 0
  {
    if Clause_17048_TableApplies(income, hasLumpSumTax) then Clause_17048_a_TableTax(status, income)
    else Clause_18623_a_WholeDollars(Clause_17041_BracketTax(status, income))
  }

  // ---------------------------------------------------------------------------
  // Deductions and exemption credits, the same on Form 540 and Form 540NR
  // ---------------------------------------------------------------------------

  // Schedule CA line 27: "If column B is a negative number, transfer the amount as a positive number
  // to" the line for column C, and the other way.
  function Clause_540_FromScheduleCa(own: Dollars, other: Dollars): Dollars {
    Pos(own) + Pos(-other)
  }

  // § 17073.5(a), with IRC § 63(c)(5) and (6)(A), which § 17073.5(c)(2) keeps. IRC § 63(c)(6)(B) gives a
  // nonresident alien no standard deduction. It is not California's rule: § 17024.5(b)(10) says that a
  // reference to nonresident aliens "is not applicable for purposes of this part" unless "specifically
  // provided". Paragraphs (C) and (D) are for a short year and for an estate or trust.
  function Clause_17073_5_StandardDeduction(
    status: FilingStatus,
    dependentOfAnother: bool,
    earnedIncome: Dollars,
    spouseItemizes: bool
  ): Dollars {
    var amount := match status
      case Single => STANDARD_SINGLE_2025.value
      case MFS => STANDARD_SINGLE_2025.value
      case MFJ => STANDARD_JOINT_2025.value
      case HOH => STANDARD_JOINT_2025.value
      case QSS => STANDARD_JOINT_2025.value;
    if status == MFS && spouseItemizes then 0
    else if dependentOfAnother then
      Min(amount, Max(DEPENDENT_MINIMUM_2025.value, earnedIncome + DEPENDENT_ADDITION_2025.value))
    else amount
  }

  // Lines 7 to 9 and line 10: "Multiply the number you enter in the box by the pre-printed dollar
  // amount for that line." Line 11 adds them.
  function Clause_17054_a_Personal(personal: int): Dollars {
    personal * PERSONAL_EXEMPTION_2025.value
  }

  function Clause_17054_d_Dependents(dependents: int): Dollars {
    dependents * DEPENDENT_EXEMPTION_2025.value
  }

  function Clause_17054_Exemptions(personal: int, dependents: int): Dollars {
    Clause_17054_a_Personal(personal) + Clause_17054_d_Dependents(dependents)
  }

  // § 17054.1(b), as recomputed under (f).
  function Clause_17054_1_b_Threshold(status: FilingStatus): Dollars {
    match status
    case Single => LIMIT_SINGLE_2025.value
    case MFS => LIMIT_SINGLE_2025.value
    case MFJ => LIMIT_JOINT_2025.value
    case QSS => LIMIT_JOINT_2025.value
    case HOH => LIMIT_HEAD_2025.value
  }

  // § 17054.1(a): $6 for each $2,500 "or fraction thereof". Paragraph (2) makes it $12 for the credit
  // of a joint return. The form counts that credit as two, so each count takes $6.
  function Clause_17054_1_a_Reduction(status: FilingStatus, federalAgi: Dollars): Dollars {
    var step := if status == MFS then LIMIT_STEP_SEPARATE_a3.value else LIMIT_STEP_a1.value;
    CeilDiv(Pos(federalAgi - Clause_17054_1_b_Threshold(status)), step) * LIMIT_REDUCTION_a1.value
  }

  // § 17054.1(a)(4): no credit goes "below zero".
  function Clause_17054_1_ExemptionCredits(status: FilingStatus, federalAgi: Dollars, personal: int, dependents: int): Dollars {
    var reduction := Clause_17054_1_a_Reduction(status, federalAgi);
    Pos(PERSONAL_EXEMPTION_2025.value - reduction) * personal
    + Pos(DEPENDENT_EXEMPTION_2025.value - reduction) * dependents
  }

  // ---------------------------------------------------------------------------
  // Form 540, lines 14 to 35
  // ---------------------------------------------------------------------------

  function Clause_540_Line15(f: Facts): Dollars {
    f.federalAgi - Clause_540_FromScheduleCa(f.scheduleCaColumnB, f.scheduleCaColumnC)
  }

  // "California adjusted gross income. Combine line 15 and line 16."
  function Clause_540_Line17(f: Facts): Dollars {
    Clause_540_Line15(f) + Clause_540_FromScheduleCa(f.scheduleCaColumnC, f.scheduleCaColumnB)
  }

  // "Enter the larger of Your California itemized deductions ... OR Your California standard deduction"
  function Clause_540_Line18(f: Facts): Dollars {
    Max(f.itemizedDeductions,
      Clause_17073_5_StandardDeduction(f.filingStatus, f.dependentOfAnother, f.earnedIncome, f.spouseItemizes))
  }

  // "Subtract line 18 from line 17. This is your taxable income. If less than zero, enter -0-"
  function Clause_540_Line19(f: Facts): Dollars {
    Pos(Clause_540_Line17(f) - Clause_540_Line18(f))
  }

  // The boxes of line 31: "use one or more of the following methods and check the matching box(es)". So
  // the box names the method of § 17048 that gives the tax. A return with Schedule G-1 has the box of
  // the Tax Rate Schedules, whatever its income (CA17048-LUMP-SUM).
  predicate Clause_540_Line31_TaxTableBox(f: Facts) {
    Clause_17048_TableApplies(Clause_540_Line19(f), f.hasLumpSumTax)
  }

  // Line 31: a child's tax from form FTB 3800, else the tax on line 19; plus "the amount of tax, if
  // any, from each form FTB 3803, line 9".
  function Clause_540_Line31(f: Facts): Dollars {
    var tax := match f.childTax
      case OnForm3800(amount) => amount
      case NoForm3800 => Clause_17048_Tax(f.filingStatus, Clause_540_Line19(f), f.hasLumpSumTax);
    tax + f.parentsElectionTax
  }

  function Clause_540_Line32(f: Facts): Dollars {
    Clause_17054_1_ExemptionCredits(f.filingStatus, f.federalAgi, f.personalExemptions, f.dependentExemptions)
  }

  // "Subtract line 32 from line 31. If less than zero, enter -0-"
  function Clause_540_Line33(f: Facts): Dollars {
    Pos(Clause_540_Line31(f) - Clause_540_Line32(f))
  }

  // "Add line 33 and line 34". § 17039(a): the credits do not go below the tax of § 17504.
  function Clause_540_Line35(f: Facts): Dollars {
    Clause_540_Line33(f) + f.otherTax
  }

  // ---------------------------------------------------------------------------
  // Declarative specification and runtime checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_CA_RTC_17041(f: Facts, r: ReturnSnapshot) {
    && ValidFacts(f)
    && r.lines7to9 == Clause_17054_a_Personal(f.personalExemptions)
    && r.line10 == Clause_17054_d_Dependents(f.dependentExemptions)
    && r.line11 == Clause_17054_Exemptions(f.personalExemptions, f.dependentExemptions)
    && r.line13 == f.federalAgi
    && r.line14 == Clause_540_FromScheduleCa(f.scheduleCaColumnB, f.scheduleCaColumnC)
    && r.line15 == Clause_540_Line15(f)
    && r.line16 == Clause_540_FromScheduleCa(f.scheduleCaColumnC, f.scheduleCaColumnB)
    && r.line17 == Clause_540_Line17(f)
    && r.scheduleCaLine30 == Clause_540_Line18(f)
    && r.line18 == Clause_540_Line18(f)
    && r.line19 == Clause_540_Line19(f)
    && r.taxTableBox == Clause_540_Line31_TaxTableBox(f)
    && r.rateScheduleBox == !Clause_540_Line31_TaxTableBox(f)
    && r.line31 == Clause_540_Line31(f)
    && r.line32 == Clause_540_Line32(f)
    && r.line33 == Clause_540_Line33(f)
    && r.line35 == Clause_540_Line35(f)
  }

  function CheckLine(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("CA_RTC_17041", clause, reason, expected, actual)]
  }

  function AsNumber(box: bool): int {
    if box then 1 else 0
  }

  function Check_CA_RTC_17041(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_RTC_17041(f, r)| == 0 <==> ReturnObeys_CA_RTC_17041(f, r)
  {
    var table := Clause_540_Line31_TaxTableBox(f);
    CheckLine("540/facts", "No count or tax in the facts is below 0", 1, AsNumber(ValidFacts(f)))
    + CheckLine("17054(a)/L7 to 9", "Personal, blind and senior exemption credits", Clause_17054_a_Personal(f.personalExemptions), r.lines7to9)
    + CheckLine("17054(d)/L10", "Dependent exemption credits", Clause_17054_d_Dependents(f.dependentExemptions), r.line10)
    + CheckLine("17054/L11", "Exemption credits on lines 7 to 10, added", Clause_17054_Exemptions(f.personalExemptions, f.dependentExemptions), r.line11)
    + CheckLine("540/L13", "Federal AGI", f.federalAgi, r.line13)
    + CheckLine("540/L14", "Subtractions from Schedule CA, line 27", Clause_540_FromScheduleCa(f.scheduleCaColumnB, f.scheduleCaColumnC), r.line14)
    + CheckLine("540/L15", "Line 13 less line 14", Clause_540_Line15(f), r.line15)
    + CheckLine("540/L16", "Additions from Schedule CA, line 27", Clause_540_FromScheduleCa(f.scheduleCaColumnC, f.scheduleCaColumnB), r.line16)
    + CheckLine("540/L17", "Line 15 plus line 16", Clause_540_Line17(f), r.line17)
    + CheckLine("17073.5/Schedule CA L30", "The larger of itemized deductions and the standard deduction", Clause_540_Line18(f), r.scheduleCaLine30)
    + CheckLine("17073.5/L18", "The larger of itemized deductions and the standard deduction", Clause_540_Line18(f), r.line18)
    + CheckLine("540/L19", "Taxable income is line 17 less line 18, not below 0", Clause_540_Line19(f), r.line19)
    + CheckLine("540/L31 Tax Table", "The box is checked when the tax table gives the tax: line 19 is $100,000 or less, with no Schedule G-1", AsNumber(table), AsNumber(r.taxTableBox))
    + CheckLine("540/L31 Tax Rate Schedule", "The box is checked when the brackets give the tax: line 19 is over $100,000, or Schedule G-1 files", AsNumber(!table), AsNumber(r.rateScheduleBox))
    + CheckLine("17041, 17048/L31", "Tax on line 19", Clause_540_Line31(f), r.line31)
    + CheckLine("17054.1/L32", "Exemption credits after the limit", Clause_540_Line32(f), r.line32)
    + CheckLine("540/L33", "Line 31 less the exemption credits, not below 0", Clause_540_Line33(f), r.line33)
    + CheckLine("540/L35", "Line 33 plus line 34", Clause_540_Line35(f), r.line35)
  }

  // ---------------------------------------------------------------------------
  // Statutory subdivision coverage and citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_17041_h_Recomputed", [CaSourceIds.CA_RTC_s17041__h]),
      ClauseCitation("Clause_17041_a_2_AddedRate", [CaSourceIds.CA_RTC_s17041__a, CaSourceIds.CA_RTC_s17041__c_2]),
      ClauseCitation("Clause_36_f_TopRows", [
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__head_of_household_2__b01
      ]),
      ClauseCitation("Clause_17041_a_1_Brackets", [
        CaSourceIds.CA_RTC_s17041__a,
        CaSourceIds.CA_RTC_s17041__h,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01
      ]),
      ClauseCitation("Clause_17041_c_1_Brackets", [
        CaSourceIds.CA_RTC_s17041__c_1,
        CaSourceIds.CA_RTC_s17041__h,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__head_of_household_2__b01
      ]),
      ClauseCitation("Clause_17045_JointBrackets", [CaSourceIds.CA_RTC_s17045__text]),
      ClauseCitation("Clause_17041_BracketTax", [CaSourceIds.CA_RTC_s17041__a, CaSourceIds.CA_RTC_s17041__c_1]),
      ClauseCitation("Clause_18623_a_WholeDollars", [
        CaSourceIds.CA_RTC_s18623__a,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__example_your_income__b01
      ]),
      ClauseCitation("Clause_17048_a_Row", [
        CaSourceIds.CA_RTC_s17048__a,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__if_your_taxable__b01
      ]),
      ClauseCitation("Clause_17048_a_TableTax", [CaSourceIds.CA_RTC_s17048__a]),
      ClauseCitation("Clause_17048_TableApplies", [
        CaSourceIds.CA_RTC_s17048__a,
        CaSourceIds.CA_RTC_s17048__b,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b01
      ]),
      ClauseCitation("Clause_540_FromScheduleCa", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_11_through_line_25__b08,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_14_california_adjustments_subtractions__b01,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_16_california_adjustments_additions__b01
      ]),
      ClauseCitation("Clause_17073_5_StandardDeduction", [
        CaSourceIds.CA_RTC_s17073_5__a,
        CaSourceIds.CA_RTC_s17073_5__c,
        CaSourceIds.CA_RTC_s17073_5__d,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__california_standard_deduction_worksheet_for_dependents__b01,
        CaSourceIds.CORPUS_irs_1040_inst_2025__line_16__b03
      ]),
      ClauseCitation("Clause_17054_a_Personal", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_17054_d_Dependents", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_17054_Exemptions", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_17054_1_b_Threshold", [
        CaSourceIds.CA_RTC_s17054_1__b,
        CaSourceIds.CA_RTC_s17054_1__f,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__agi_limitation_worksheet__b01
      ]),
      ClauseCitation("Clause_17054_1_a_Reduction", [CaSourceIds.CA_RTC_s17054_1__a]),
      ClauseCitation("Clause_17054_1_ExemptionCredits", [CaSourceIds.CA_RTC_s17054_1__a]),
      ClauseCitation("Clause_540_Line15", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_540_Line17", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_540_Line18", [
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_540_Line32", [
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02,
        CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01
      ]),
      ClauseCitation("Clause_540_Line19", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02]),
      ClauseCitation("Clause_540_Line31_TaxTableBox", [
        CaSourceIds.CA_RTC_s17048__b,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b01
      ]),
      ClauseCitation("Clause_540_Line31", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b01,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b02
      ]),
      ClauseCitation("Clause_540_Line33", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02]),
      ClauseCitation("Clause_540_Line35", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17041_TaxBrackets",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17041, CaSourceIds.SEC_CA_RTC_s17045, CaSourceIds.SEC_CA_RTC_s17048],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__b, "The tax of a nonresident or part-year resident is in CA_RTC_17041_NR_NonresidentRatio."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__d, "The tax of a nonresident head of a household is in CA_RTC_17041_NR_NonresidentRatio."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__e, "An estate or trust files Form 541, which the engine does not compute."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__f, "It says that the tax is not a surtax and sets no amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__g, "A child's tax (forms FTB 3800 and 3803) is in CA_RTC_19136_17041g_EstTaxKiddie. Its amounts are inputs here."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_1, "The California taxable income of a nonresident is in CA_RTC_17041_NR_NonresidentRatio."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_2, "The limit on a nonresident's net operating loss does not apply to a resident's Form 540."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_3, "The source rule for a nonresident's carryovers does not apply to a resident's Form 540.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Theorems
  // ---------------------------------------------------------------------------

  // § 17045, on the exact tax: the table with doubled brackets gives twice the tax on half the income.
  lemma Theorem_JointTaxIsTwiceTheTaxOnHalf(brackets: seq<Bracket>, half: Dollars, i: nat)
    requires ValidBrackets(brackets) && i < |brackets|
    ensures
      var single := TaxInBrackets(brackets, half, i, NotRounded);
      TaxInBrackets(Clause_17045_JointBrackets(brackets), half + half, i, NotRounded) == single + single
    decreases i
  {
    DoubledStart(brackets, i);
    if i > 0 && half <= brackets[i].over {
      Theorem_JointTaxIsTwiceTheTaxOnHalf(brackets, half, i - 1);
    }
  }

  lemma DoubledStart(brackets: seq<Bracket>, i: nat)
    requires ValidBrackets(brackets) && i < |brackets|
    ensures
      var single := TaxAtStart(brackets, i, NotRounded);
      TaxAtStart(Clause_17045_JointBrackets(brackets), i, NotRounded) == single + single
    decreases i
  {
    if i > 0 {
      DoubledStart(brackets, i - 1);
      var width := brackets[i].over - brackets[i - 1].over;
      var rate := brackets[i - 1].rate;
      assert (width + width) * rate == width * rate + width * rate;
    }
  }

  // § 17048(a): each income up to $100,000 is in its own row, a row is at most $100 long, and the
  // amount that the entry is figured on is inside the row.
  lemma Theorem_EachIncomeIsInItsRow(income: Dollars)
    requires 0 < income <= TABLE_END.value
    ensures
      var row := Clause_17048_a_Row(income);
      && row.over < income <= row.notOver
      && row.notOver - row.over <= TABLE_STEP.value
      && row.over < Middle(row) < row.notOver
  {}

  // No income of 0 or more has a tax below 0.
  lemma Theorem_NoTaxBelowZero(brackets: seq<Bracket>, income: Dollars, i: nat, reading: StartAmount)
    requires ValidBrackets(brackets) && i < |brackets| && income >= 0
    ensures TaxInBrackets(brackets, income, i, reading) >= 0
    decreases i
  {
    if i == 0 || income > brackets[i].over {
      StartNotBelowZero(brackets, i, reading);
      ProductNotBelowZero(income - brackets[i].over, brackets[i].rate);
    } else {
      Theorem_NoTaxBelowZero(brackets, income, i - 1, reading);
    }
  }

  lemma StartNotBelowZero(brackets: seq<Bracket>, i: nat, reading: StartAmount)
    requires ValidBrackets(brackets) && i < |brackets|
    ensures TaxAtStart(brackets, i, reading) >= 0
    decreases i
  {
    if i > 0 {
      StartNotBelowZero(brackets, i - 1, reading);
      var width := brackets[i].over - brackets[i - 1].over;
      ProductNotBelowZero(width, brackets[i - 1].rate);
      RoundRatioNonNeg(TaxAtStart(brackets, i - 1, reading) + width * brackets[i - 1].rate, PERCENT);
    }
  }

  lemma ProductNotBelowZero(a: int, b: int)
    requires a >= 0 && b >= 0
    ensures a * b >= 0
  {}

  // § 17048(b)(1): with Schedule G-1 the box and the tax both come from the brackets, at every income.
  // The box and the amount cannot name two methods.
  lemma Theorem_LumpSumReturnUsesTheBrackets(f: Facts)
    requires f.hasLumpSumTax && f.childTax.NoForm3800?
    ensures !Clause_540_Line31_TaxTableBox(f)
    ensures Clause_540_Line31(f) - f.parentsElectionTax
      == Clause_18623_a_WholeDollars(Clause_17041_BracketTax(f.filingStatus, Clause_540_Line19(f)))
  {}

  // The Board's example: Chris and Pat Smith, a joint return, $125,000 of taxable income, $4,768 of tax.
  lemma Theorem_BoardExample()
    ensures Clause_17048_Tax(MFJ, EXAMPLE_INCOME.value, false) == EXAMPLE_TAX.value
  {}
}
