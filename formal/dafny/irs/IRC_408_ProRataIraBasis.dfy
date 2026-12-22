/*
 * Sections 408(d), 408(o) and 408A(d): the taxable part of money taken from an IRA,
 * and the after-tax money (basis) that stays in it. Form 8606 for tax year 2025.
 *
 * One `Facts` value is one person: section 408(g) keeps the spouses apart, and each files a form.
 * `Check_IRC_408` compares that person's Form 8606, Parts I, II and III.
 * `Check_IRC_408_Line4b` compares Form 1040 line 4b, which adds the persons of the return.
 *
 * What the module does not cover:
 *   - Which payment is a rollover, a returned contribution or an inherited account, and whether a
 *     repayment is in time. These are inputs here and in the engine.
 *   - An inherited IRA with the basis of the person who died: it needs a Form 8606 of its own. The
 *     engine has no fact for it either.
 *   - Basis in a disaster distribution that is repaid. Form 8915-F takes only the income part of
 *     the repayment, and no fact here or in the engine says how much of a repayment is for a disaster.
 *   - The reduction of the charity limit for IRA deductions taken after age 70½ (section 408(d)(8)(A)).
 *   - The 10 percent tax on a converted amount taken out within 5 years (section 408A(d)(3)(F)).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_408_ProRataIraBasis {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // Form 8606 line 10.
  const RATIO_PLACES_AT_LEAST := StatuteNumber(3, "rounded to at least 3 places", IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03)

  // Section 408(d)(8): the limit on gifts to charity. The statute prints the rule; the IRS prints the 2025 result.
  const CHARITY_LIMIT_d8A := StatuteNumber(100000, "which does not exceed $100,000", IrsSourceIds.USC_s408__d_8_A)
  const LAST_YEAR_BEFORE_d8G := StatuteNumber(2023, "any taxable year beginning after 2023", IrsSourceIds.USC_s408__d_8_G)
  const CHARITY_LIMIT_2025 := StatuteNumber(108000, "maximum annual exclusion for QCDs is $108,000", IrsSourceIds.CORPUS_irs_pub_590b_2025__are_distributions_taxable__b03)
  const CHARITY_ROUNDING_d8G := StatuteNumber(1000, "nearest multiple of $1,000", IrsSourceIds.USC_s408__d_8_G)

  // Section 72(t)(8)(B): the lifetime limit on first-home distributions (Form 8606 line 20).
  const FIRST_HOME_LIMIT := StatuteNumber(10000, "$10,000, over", IrsSourceIds.USC_s72__t_8_B)

  // Arithmetic, not law: how many digits the decimal system has, and the cents in a dollar.
  const DECIMAL_BASE: int := |"0123456789"|
  const CENTS_PER_DOLLAR: int := PERCENT

  // ---------------------------------------------------------------------------
  // Places where two official texts differ
  // ---------------------------------------------------------------------------

  // Form 8606 line 10 against section 72(e)(8)(B).
  datatype RatioReading = RoundedDecimal | ExactFraction
  const ACTIVE_LINE10_RATIO_RULE: RuleChoice<RatioReading> := RuleChoice(
    id := "408-LINE10-RATIO-PRECISION",
    chosen := RoundedDecimal,
    rejected := ExactFraction,
    chosenSource := IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03,
    rejectedSource := IrsSourceIds.USC_s72__e_8_B,
    reason := "Section 72(e)(8)(B) gives the basis part the same ratio as basis bears to the account balance, with no rounding. Line 10 says: enter the result as a decimal rounded to at least 3 places. The regulations under section 72 round their own ratio the same way (26 CFR 1.72-4(a)(2): 79.06 rounded to 79.1 percent, which is 0.791), and so do the first example of Notice 87-16, part III, and Worksheet 1-1 of Pub. 590-B (0.092). The filer picks the number of places, 3 or more; the check then requires the exact rounding to that number."
  )

  // Total Basis Chart (line 2) against the line 14 instructions. The engine's record is 8606-1.
  datatype EarlierRepaymentReading = OnLine2 | OnLine14
  const ACTIVE_8606_WORKSHEET_BASIS_RULE: RuleChoice<EarlierRepaymentReading> := RuleChoice(
    id := "408D-PRIOR-15C-BASIS",
    chosen := OnLine2,
    rejected := OnLine14,
    chosenSource := IrsSourceIds.USC_s408__d_2,
    rejectedSource := IrsSourceIds.CORPUS_irs_8606_inst_2025__line_14__b01,
    reason := "Line 6 of last year's Line 15c Worksheet is basis that a repayment put back in the IRA. The Total Basis Chart adds it to line 2, where it lowers this year's tax. The line 14 instructions add it to line 14, where it counts from next year. Doing both counts it twice. Section 408(d)(2)(C) settles it: the investment in the contract is computed as of the close of this calendar year, and by then the money is back. The Roth part of the same instructions does it so: line 22 of this year takes the amount of the earlier Line 25c Worksheet. The engine decided the other way (engine/src/federal/8606/DECISIONS.md, 8606-1: line 14). That decision was made without the statute: its row says that the federal law file was not installed."
  )

  // Line 15c Worksheet line 3e against section 72(t)(2)(H)(v)(IV).
  datatype RepaymentReading = ProRataShare | IncomeFirst
  const ACTIVE_REPAYMENT_RULE: RuleChoice<RepaymentReading> := RuleChoice(
    id := "72T2H-REPAYMENT-ORDER",
    chosen := ProRataShare,
    rejected := IncomeFirst,
    chosenSource := IrsSourceIds.USC_s72__t_2_H_v_IV,
    rejectedSource := IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet_2__b02,
    reason := "OPEN: for a tax professional. A distribution is part income and part basis, and some of it is repaid. The statute treats the repaid amount as a rollover under section 408(d)(3). Repaid to an IRA, it takes its share of both parts: Notice 87-16, D3, says that after a rollover of a part the rest is the amount distributed, that the pro rata rule applies to it, and that nobody can roll over only the income. The basis in the repaid amount never left, so line 14 of this year keeps it. Repaid to an employer plan, it comes from the income first (section 408(d)(3)(H)), which is the answer of the Line 15c Worksheet. The worksheet gives that answer for every repayment: line 3e takes the repayment off the income dollar for dollar, and line 6 carries the basis in it to the next form. Pub. 590-B, Early Distribution Repayments, also takes a share, with another ratio: basis over the year-end value alone, without the distributions. Against the statute's reading: Notice 2020-50, section 4.D, and Notice 2005-92, section 4.D, reduce income by the whole recontribution, but no example there has basis. The readings agree when all of the distribution is repaid. The engine follows the published worksheet."
  )

  // Pub. 590-B Worksheet 1-1 against section 408(d)(2)(C).
  datatype ContributionYearReading = NondeductiblePartOnly | EveryContribution
  const ACTIVE_WORKSHEET_1_1_RULE: RuleChoice<ContributionYearReading> := RuleChoice(
    id := "408D2C-WORKSHEET-1-1",
    chosen := NondeductiblePartOnly,
    rejected := EveryContribution,
    chosenSource := IrsSourceIds.USC_s408__d_2,
    rejectedSource := IrsSourceIds.CORPUS_irs_pub_590b_2025__figuring_the_taxable_part_of_your_ira_distribution__b01,
    reason := "A person contributes and takes money out in the same year, and part of the contribution may not be deductible. The deduction depends on the taxable part, and the taxable part on the deduction. Worksheet 1-1 cuts the circle: it counts every contribution for the year as basis, deductible or not, and those paid after the year too. Under section 408(d)(2)(C) only the investment in the contract at the close of the year counts. In the example of Pub. 590-B (Rose), the worksheet makes $460 nontaxable and the statute $160. The engine reports a gap for this case."
  )

  // Form 8606 line 7 against section 408(d)(9)(E).
  datatype HealthSavingsReading = IncomeOfTheIras | WholeTransfer
  const ACTIVE_HEALTH_SAVINGS_RULE: RuleChoice<HealthSavingsReading> := RuleChoice(
    id := "408D9E-HSA-BASIS",
    chosen := IncomeOfTheIras,
    rejected := WholeTransfer,
    chosenSource := IrsSourceIds.USC_s408__d_9_E,
    rejectedSource := IrsSourceIds.CORPUS_irs_8606_inst_2025__line_7__b01,
    reason := "The line 7 instructions leave out the whole transfer to a health savings account. Section 408(d)(9)(E) takes the transfer from income only as far as all the IRAs hold income; the rest is basis, and proper adjustments follow. So the rest goes on line 7, where it is all basis, and line 14 falls by it. Example: a $5,000 IRA with $3,000 of basis and a $4,300 transfer. $2,000 is income and not taxed, $2,300 of basis leaves, and $700 stays for the $700 in the IRA. With the whole transfer left out, $3,000 of basis would stay for $700. The engine leaves the whole transfer out."
  )

  // Form 8606 line 14 against section 408(o)(4)(B)(iii).
  datatype EndingBasisReading = ExcessIfAny | PlainSubtraction
  const ACTIVE_LINE14_FLOOR_RULE: RuleChoice<EndingBasisReading> := RuleChoice(
    id := "408O4-LINE14-FLOOR",
    chosen := ExcessIfAny,
    rejected := PlainSubtraction,
    chosenSource := IrsSourceIds.USC_s408__o_4_B,
    rejectedSource := IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03,
    reason := "Line 14 says: subtract line 13 from line 3. The decimal of line 10 can round up, and then line 13 is more than the basis and line 14 is below zero. Section 408(o)(4)(B)(iii) carries forward the excess (if any), so never less than 0."
  )

  // Form 8606 line 1 against section 408(o)(2).
  datatype NondeductibleReading = WithinLimit | AllThatWasNotDeducted
  const ACTIVE_LINE1_LIMIT_RULE: RuleChoice<NondeductibleReading> := RuleChoice(
    id := "408O2-LINE1-LIMIT",
    chosen := WithinLimit,
    rejected := AllThatWasNotDeducted,
    chosenSource := IrsSourceIds.USC_s408__o_2_A,
    rejectedSource := IrsSourceIds.CORPUS_irs_8606_inst_2025__line_1__b01,
    reason := "The line 1 instructions take the contributions (at most the pay for the year) less the deduction. For a person who put in more than the yearly limit, that counts the excess as nondeductible. Section 408(o)(2)(A) says that nondeductible contributions shall not exceed the nondeductible limit, which section 408(o)(2)(B) sets at what section 219 allows without its phase-out, less the deduction. Notice 87-16, part II, and Pub. 590-A (total permitted contributions less the deduction) say the same. The excess is an excess contribution (section 4973), not basis on line 1."
  )

  // 26 CFR 1.408-4(a)(2) against section 408(d)(2) and (o).
  datatype InvestmentReading = NondeductibleContributionsCount | BasisIsZero
  const ACTIVE_INVESTMENT_RULE: RuleChoice<InvestmentReading> := RuleChoice(
    id := "408D2-REG-ZERO-BASIS",
    chosen := NondeductibleContributionsCount,
    rejected := BasisIsZero,
    chosenSource := IrsSourceIds.USC_s408__d_2,
    rejectedSource := IrsSourceIds.CFR_s1_408_4__a,
    reason := "The regulation says that the basis of any person in an IRA is zero. It is older than section 408(o), which lets a person make nondeductible contributions, and section 408(d)(2), which tells how to compute the investment in the contract. The statute is followed, as in Notice 87-16, part III, and Form 8606."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_LINE10_RATIO_RULE.id, "IRC_408_ProRataIraBasis", "form_mechanics",
        "RoundedDecimal", "ExactFraction",
        ACTIVE_LINE10_RATIO_RULE.chosenSource, ACTIVE_LINE10_RATIO_RULE.rejectedSource,
        "Line 5 is less than line 9 and their ratio has more places than the filer used",
        ACTIVE_LINE10_RATIO_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_8606_WORKSHEET_BASIS_RULE.id, "IRC_408_ProRataIraBasis", "partial_conflict",
        "OnLine2", "OnLine14",
        ACTIVE_8606_WORKSHEET_BASIS_RULE.chosenSource, ACTIVE_8606_WORKSHEET_BASIS_RULE.rejectedSource,
        "Line 6 of an earlier Line 15c Worksheet is more than 0",
        ACTIVE_8606_WORKSHEET_BASIS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_REPAYMENT_RULE.id, "IRC_408_ProRataIraBasis", "partial_conflict",
        "ProRataShare", "IncomeFirst",
        ACTIVE_REPAYMENT_RULE.chosenSource, ACTIVE_REPAYMENT_RULE.rejectedSource,
        "The person has basis and repaid to an IRA part, not all, of a repayable distribution",
        ACTIVE_REPAYMENT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_WORKSHEET_1_1_RULE.id, "IRC_408_ProRataIraBasis", "partial_conflict",
        "NondeductiblePartOnly", "EveryContribution",
        ACTIVE_WORKSHEET_1_1_RULE.chosenSource, ACTIVE_WORKSHEET_1_1_RULE.rejectedSource,
        "A distribution or a conversion in a year with contributions that are only partly deductible",
        ACTIVE_WORKSHEET_1_1_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_HEALTH_SAVINGS_RULE.id, "IRC_408_ProRataIraBasis", "partial_conflict",
        "IncomeOfTheIras", "WholeTransfer",
        ACTIVE_HEALTH_SAVINGS_RULE.chosenSource, ACTIVE_HEALTH_SAVINGS_RULE.rejectedSource,
        "A transfer to a health savings account is more than the income in all the IRAs",
        ACTIVE_HEALTH_SAVINGS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LINE14_FLOOR_RULE.id, "IRC_408_ProRataIraBasis", "partial_conflict",
        "ExcessIfAny", "PlainSubtraction",
        ACTIVE_LINE14_FLOOR_RULE.chosenSource, ACTIVE_LINE14_FLOOR_RULE.rejectedSource,
        "Rounding makes line 13 more than line 3",
        ACTIVE_LINE14_FLOOR_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LINE1_LIMIT_RULE.id, "IRC_408_ProRataIraBasis", "partial_conflict",
        "WithinLimit", "AllThatWasNotDeducted",
        ACTIVE_LINE1_LIMIT_RULE.chosenSource, ACTIVE_LINE1_LIMIT_RULE.rejectedSource,
        "Traditional IRA contributions are more than the yearly limit",
        ACTIVE_LINE1_LIMIT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_INVESTMENT_RULE.id, "IRC_408_ProRataIraBasis", "full_conflict",
        "NondeductibleContributionsCount", "BasisIsZero",
        ACTIVE_INVESTMENT_RULE.chosenSource, ACTIVE_INVESTMENT_RULE.rejectedSource,
        "The person made nondeductible contributions in any year",
        ACTIVE_INVESTMENT_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts about one person, and that person's Form 8606
  // ---------------------------------------------------------------------------

  // Section 408(o)(2)(C): the filer designates the nondeductible contributions, or leaves them to
  // the IRA Deduction Worksheet, which counts what was contributed and not deducted.
  datatype Designation =
    | StatedNondeductible(amount: Cents)
    | ContributionsLessDeduction(contributed: Cents)

  datatype Facts = Facts(
    // Contributions for 2025
    designation: Designation,
    allowableWithoutPhaseOut: Dollars,  // What section 219 allows without section 219(g) (IRC_062_Adjustments)
    deductionTaken: Dollars,            // This person's part of Schedule 1 line 20, section 219 (IRC_062_Adjustments)
    contributedAfterYearEnd: Cents,     // The nondeductible part paid from January 1 to April 15, 2026

    // Basis from earlier years
    basisFromEarlierYears: Cents,       // Line 14 of the last Form 8606
    earlierWorksheetBasis: Cents,       // Line 6 of the last Line 15c Worksheet, not yet in that line 14

    // Money out of traditional, SEP and SIMPLE IRAs in 2025: Form 1099-R box 1, then what each part was
    distributedFromTraditional: Cents,
    rolledOver: Cents,                  // Section 408(d)(3)
    returnedContributions: Cents,       // Section 408(d)(4), codes 8 and P
    recharacterized: Cents,             // Section 408A(d)(6), codes N and R
    inherited: Cents,                   // Section 408(d)(3)(C), code 4: not this person's own IRA
    paidToCharity: Cents,               // Section 408(d)(8)
    paidToHealthSavings: Cents,         // Section 408(d)(9); section 223(b) limits it (IRC_223_HSA)
    convertedToRoth: Cents,             // Section 408A(d)(3)(C)

    // The accounts on December 31, 2025, with a rollover that is still on its way
    yearEndValue: Cents,
    repaidIn2025: Cents,                // Repaid into an IRA in 2025, of 2025 distributions of any of the five kinds

    // Distributions that may be repaid
    disasterFromTraditional: Dollars,   // Form 8915-F Part I, traditional IRAs, section 72(t)(11): no module
    repayable: Cents,                   // Birth or adoption, emergency, domestic abuse, terminal illness
    repaidToIra: Cents,                 // What was repaid of those to an IRA, within 3 years
    repaidToPlan: Cents,                // What was repaid of those to an employer plan, within 3 years

    // Money out of Roth IRAs in 2025: Form 1099-R box 1
    distributedFromRoth: Cents,
    qualifiedByPayer: Cents,            // Code Q: the payer says that it is a qualified distribution
    afterAge59DeathOrDisability: Cents, // Code T: qualified once the 5-year period is over
    fiveYearPeriodOver: bool,           // The first Roth IRA contribution was for 2020 or earlier
    rothNotOnLine19: Cents,             // Rolled over or returned
    firstHomeCosts: Cents,
    firstHomeInEarlierYears: Cents,
    rothContributions: Cents,           // Regular contributions not yet taken out
    earlierRothWorksheetBasis: Cents,   // Line 5 of the last Line 25c Worksheet
    rothConversionsBefore2025: Cents,   // Conversions and plan rollovers not yet taken out
    disasterFromRoth: Dollars,          // Form 8915-F Part I, Roth IRAs, section 72(t)(11): no module
    rothRepaid: Cents
  )

  predicate ValidFacts(f: Facts) {
    && (match f.designation
        case StatedNondeductible(amount) => amount >= 0
        case ContributionsLessDeduction(contributed) => contributed >= 0)
    && f.allowableWithoutPhaseOut >= 0 && f.deductionTaken >= 0
    && f.contributedAfterYearEnd >= 0
    && f.basisFromEarlierYears >= 0 && f.earlierWorksheetBasis >= 0
    && f.distributedFromTraditional >= 0
    && f.rolledOver >= 0 && f.returnedContributions >= 0 && f.recharacterized >= 0 && f.inherited >= 0
    && f.paidToCharity >= 0 && f.paidToHealthSavings >= 0 && f.convertedToRoth >= 0
    && f.yearEndValue >= 0 && f.repaidIn2025 >= 0
    && f.disasterFromTraditional >= 0
    // Section 72(t)(2)(H)(v)(I): repayments "in an aggregate amount not to exceed the amount of such distribution".
    && f.repaidToIra >= 0 && f.repaidToPlan >= 0 && f.repaidToIra + f.repaidToPlan <= f.repayable
    && f.distributedFromRoth >= 0 && f.qualifiedByPayer >= 0 && f.afterAge59DeathOrDisability >= 0
    && f.rothNotOnLine19 >= 0 && f.firstHomeCosts >= 0 && f.firstHomeInEarlierYears >= 0
    && f.rothContributions >= 0 && f.earlierRothWorksheetBasis >= 0 && f.rothConversionsBefore2025 >= 0
    && f.disasterFromRoth >= 0 && f.rothRepaid >= 0
  }

  // Line 10 is `decimal` with `places` digits after the point: 0.12500 is Decimal(12500, 5).
  datatype Decimal = Decimal(digits: int, places: nat)

  // Lines 4 to 13 and 15, which the form asks for only with a distribution or a conversion.
  datatype DistributionLines =
    | NoDistributionLines
    | DistributionLines(
        line4: Dollars, line5: Dollars, line6: Dollars, line7: Dollars, line8: Dollars, line9: Dollars,
        line10: Decimal,
        line11: Dollars, line12: Dollars, line13: Dollars,
        line15a: Dollars, line15b: Dollars, line15c: Dollars
      )

  datatype PartI =
    | NoPartI
    | PartI(line1: Dollars, line2: Dollars, line3: Dollars, distributions: DistributionLines, line14: Dollars)

  datatype PartII =
    | NoPartII
    | PartII(line16: Dollars, line17: Dollars, line18: Dollars)

  // A line that the form tells the filer to skip is 0.
  datatype PartIII =
    | NoPartIII
    | PartIII(
        line19: Dollars, line20: Dollars, line21: Dollars, line22: Dollars, line23: Dollars, line24: Dollars,
        line25a: Dollars, line25b: Dollars, line25c: Dollars
      )

  datatype ReturnSnapshot = ReturnSnapshot(partI: PartI, partII: PartII, partIII: PartIII)

  // ---------------------------------------------------------------------------
  // Rounding
  // ---------------------------------------------------------------------------

  // Form 1040 instructions: "drop amounts under 50 cents and increase amounts from 50 to 99 cents
  // to the next dollar", and add the cents first.
  function Clause_RoundToDollars(amount: Cents): Dollars {
    RoundRatio(amount, CENTS_PER_DOLLAR)
  }

  function DecimalScale(places: nat): int
    ensures DecimalScale(places) > 0
  {
    if places == 0 then 1 else DECIMAL_BASE * DecimalScale(places - 1)
  }

  // ---------------------------------------------------------------------------
  // Basis: lines 1 to 5
  // ---------------------------------------------------------------------------

  // § 408(o)(2)(B): the excess of what section 219 allows without section 219(g) over what it
  // allows with it, increased by a deduction the taxpayer elects not to take.
  function Clause_408_o_2_B_NondeductibleLimit(f: Facts): Dollars {
    Pos(f.allowableWithoutPhaseOut - f.deductionTaken)
  }

  // § 408(o)(1), (2)(A) and (2)(C). Line 1.
  function Clause_408_o_2_A_NondeductibleContributions(f: Facts): Dollars {
    var designated :=
      match f.designation
      case StatedNondeductible(amount) => Clause_RoundToDollars(amount)
      case ContributionsLessDeduction(contributed) => Pos(Clause_RoundToDollars(contributed) - f.deductionTaken);
    match ACTIVE_LINE1_LIMIT_RULE.chosen
    case WithinLimit => Min(designated, Clause_408_o_2_B_NondeductibleLimit(f))
    case AllThatWasNotDeducted => designated
  }

  // § 408(o)(4)(B)(iii): earlier nondeductible contributions, less what earlier distributions
  // gave back. Line 2.
  function Clause_408_o_4_B_BasisFromEarlierYears(f: Facts): Dollars {
    match ACTIVE_8606_WORKSHEET_BASIS_RULE.chosen
    case OnLine2 => Clause_RoundToDollars(f.basisFromEarlierYears + f.earlierWorksheetBasis)
    case OnLine14 => Clause_RoundToDollars(f.basisFromEarlierYears)
  }

  // Line 3.
  function Clause_408_o_TotalBasis(f: Facts): Dollars {
    Clause_408_o_2_A_NondeductibleContributions(f) + Clause_408_o_4_B_BasisFromEarlierYears(f)
  }

  // Line 4: the part of line 1 paid after the year ended.
  function Clause_408_o_3_PaidAfterYearEnd(f: Facts): Dollars {
    Min(Clause_408_o_2_A_NondeductibleContributions(f), Clause_RoundToDollars(f.contributedAfterYearEnd))
  }

  // § 408(d)(2)(C): the investment in the contract, "computed as of the close of the calendar year
  // in which the taxable year begins". Line 5.
  function Clause_408_d_2_C_Investment(f: Facts): Dollars {
    match ACTIVE_INVESTMENT_RULE.chosen
    case NondeductibleContributionsCount => Clause_408_o_TotalBasis(f) - Clause_408_o_3_PaidAfterYearEnd(f)
    case BasisIsZero => 0
  }

  // ---------------------------------------------------------------------------
  // Money out, and the value of the contract: lines 6 to 9
  // ---------------------------------------------------------------------------

  // § 408(d)(3), (d)(4) and § 408A(d)(6): "Paragraph (1) does not apply" to these amounts. An
  // inherited IRA is not combined with the person's own (§ 408(d)(3)(C); Pub. 590-B).
  function Clause_408_d_3_DistributionsUnderSection72(f: Facts): Cents {
    Pos(f.distributedFromTraditional - f.rolledOver - f.returnedContributions - f.recharacterized - f.inherited)
  }

  // § 408(d)(8)(A) and (G): the yearly limit on qualified charitable distributions.
  function Clause_408_d_8_G_CharityLimit(taxYear: int): Dollars {
    if taxYear > LAST_YEAR_BEFORE_d8G.value then CHARITY_LIMIT_2025.value else CHARITY_LIMIT_d8A.value
  }

  // The income in all the IRAs, were everything in them paid out this year: § 408(d)(8)(D), (d)(9)(E).
  function Clause_408_d_8_D_IncomeInTheIras(f: Facts): Cents {
    var everything := Pos(f.yearEndValue - f.repaidIn2025) + Clause_408_d_3_DistributionsUnderSection72(f);
    Pos(everything - CENTS_PER_DOLLAR * Clause_408_d_2_C_Investment(f))
  }

  // § 408(d)(8)(B) and (D): a payment to a charity is a qualified charitable distribution only as
  // far as it would be income, and it counts as income up to all the income in all the IRAs.
  function Clause_408_d_8_D_QualifiedCharitableDistribution(f: Facts): Cents {
    Min(
      Min(f.paidToCharity, CENTS_PER_DOLLAR * Clause_408_d_8_G_CharityLimit(TAX_YEAR)),
      Clause_408_d_8_D_IncomeInTheIras(f)
    )
  }

  // § 408(d)(9)(A) and (E): a transfer to a health savings account is left out of income as far as it
  // would be income, and it counts as income up to all the income that is left in all the IRAs.
  function Clause_408_d_9_E_HealthSavingsFromIncome(f: Facts): Cents {
    match ACTIVE_HEALTH_SAVINGS_RULE.chosen
    case IncomeOfTheIras =>
      Min(
        f.paidToHealthSavings,
        Clause_408_d_8_D_IncomeInTheIras(f) - Clause_408_d_8_D_QualifiedCharitableDistribution(f)
      )
    case WholeTransfer => f.paidToHealthSavings
  }

  // § 408(d)(2)(B): "all distributions during any taxable year shall be treated as 1 distribution".
  // Line 7: without the amounts above, and without conversions, which are on line 8.
  function Clause_408_d_2_B_Distributions(f: Facts): Dollars {
    Clause_RoundToDollars(Pos(
      Clause_408_d_3_DistributionsUnderSection72(f)
      - Clause_408_d_8_D_QualifiedCharitableDistribution(f)
      - Clause_408_d_9_E_HealthSavingsFromIncome(f)
      - f.convertedToRoth
    ))
  }

  // § 408A(d)(3)(C): a conversion "shall be treated ... as a distribution to which this paragraph
  // applies". Line 8.
  function Clause_408A_d_3_C_Converted(f: Facts): Dollars {
    Clause_RoundToDollars(f.convertedToRoth)
  }

  // § 408(d)(2)(A) and (C): the value of all IRAs at the close of the year. An amount repaid to
  // an IRA is back in the accounts while its distribution stays on line 7, so line 6 takes it off.
  // One repaid to an employer plan is not in the accounts.
  function Clause_408_d_2_C_YearEndValue(f: Facts): Dollars {
    Clause_RoundToDollars(Pos(f.yearEndValue - f.repaidIn2025))
  }

  // § 408(d)(2), last sentence: "the value of the contract shall be increased by the amount of any
  // distributions during the calendar year". Line 9.
  function Clause_408_d_2_ContractValue(f: Facts): Dollars {
    Clause_408_d_2_C_YearEndValue(f) + Clause_408_d_2_B_Distributions(f) + Clause_408A_d_3_C_Converted(f)
  }

  // The question after line 3: "did you take a distribution from a traditional IRA, or make a Roth
  // IRA conversion?"
  predicate Clause_8606_DistributionOrConversion(f: Facts) {
    Clause_408_d_2_B_Distributions(f) > 0 || Clause_408A_d_3_C_Converted(f) > 0
  }

  // § 408(o)(4)(A), and the three bullets at the top of Part I.
  predicate Clause_408_o_4_A_PartIApplies(f: Facts) {
    || Clause_408_o_2_A_NondeductibleContributions(f) > 0
    || (Clause_408_o_TotalBasis(f) > 0 && Clause_408_d_2_B_Distributions(f) > 0)
    // "You converted part, but not all, of your traditional IRAs".
    || (Clause_408_o_TotalBasis(f) > 0 && Clause_408A_d_3_C_Converted(f) > 0 && f.yearEndValue > 0)
  }

  // "You do not need to file 2025 Form 8606 if your only distributions made in 2025 were" of the four
  // repayable kinds "and you repaid them in full in 2025". The filer may still file. (Known here for
  // repayments to an IRA only: `repaidIn2025` does not hold repayments to a plan.)
  predicate Clause_8606_MayLeaveOutPartI(f: Facts) {
    var line7 := Clause_408_d_2_B_Distributions(f);
    && Clause_408_o_2_A_NondeductibleContributions(f) == 0
    && Clause_408A_d_3_C_Converted(f) == 0
    && 0 < line7 <= Clause_RoundToDollars(f.repayable)
    && line7 <= Clause_RoundToDollars(f.repaidToIra)
    && line7 <= Clause_RoundToDollars(f.repaidIn2025)
  }

  // ---------------------------------------------------------------------------
  // The part that is basis: lines 10 to 14
  // ---------------------------------------------------------------------------

  // A share of an amount: `part` of `whole`.
  datatype Share = Share(part: int, whole: int)

  function ShareOf(amount: Dollars, share: Share): Dollars
    requires share.whole > 0
  {
    RoundRatio(amount * share.part, share.whole)
  }

  // § 72(e)(8)(B): the basis part "bears the same ratio to such amount as the investment in the
  // contract bears to the account balance". Line 10: "If the result is 1.000 or more, enter 1.000".
  function Clause_72_e_8_B_Ratio(f: Facts, places: nat): Share
    ensures Clause_72_e_8_B_Ratio(f, places).whole > 0
  {
    RatioByRule(ACTIVE_LINE10_RATIO_RULE.chosen, Clause_408_d_2_C_InvestmentForRatio(f), Clause_408_d_2_ContractValue(f), places)
  }

  function RatioByRule(rule: RatioReading, investment: Dollars, value: Dollars, places: nat): Share
    ensures RatioByRule(rule, investment, value, places).whole > 0
  {
    if investment >= value || value <= 0 then Share(1, 1)
    else
      match rule
      case RoundedDecimal => Share(RoundRatio(investment * DecimalScale(places), value), DecimalScale(places))
      case ExactFraction => Share(investment, value)
  }

  // The basis that counts for the ratio: line 5, or line 3 of Worksheet 1-1 in Pub. 590-B.
  function Clause_408_d_2_C_InvestmentForRatio(f: Facts): Dollars {
    match ACTIVE_WORKSHEET_1_1_RULE.chosen
    case NondeductiblePartOnly => Clause_408_d_2_C_Investment(f)
    case EveryContribution =>
      if f.designation.ContributionsLessDeduction? && Clause_408_o_2_A_NondeductibleContributions(f) > 0
      then Clause_408_o_4_B_BasisFromEarlierYears(f) + Clause_RoundToDollars(f.designation.contributed)
      else Clause_408_d_2_C_Investment(f)
  }

  // Line 10 as the form prints it.
  function Clause_8606_Line10(f: Facts, places: nat): Decimal {
    Decimal(ShareOf(DecimalScale(places), Clause_72_e_8_B_Ratio(f, places)), places)
  }

  // Line 11: the basis in the converted amount.
  function Clause_72_e_8_B_BasisInConversion(f: Facts, places: nat): Dollars {
    ShareOf(Clause_408A_d_3_C_Converted(f), Clause_72_e_8_B_Ratio(f, places))
  }

  // Line 12: the basis in the other distributions.
  function Clause_72_e_8_B_BasisInDistributions(f: Facts, places: nat): Dollars {
    ShareOf(Clause_408_d_2_B_Distributions(f), Clause_72_e_8_B_Ratio(f, places))
  }

  // Line 13.
  function Clause_72_e_2_B_NontaxablePart(f: Facts, places: nat): Dollars {
    Clause_72_e_8_B_BasisInConversion(f, places) + Clause_72_e_8_B_BasisInDistributions(f, places)
  }

  // § 408(o)(4)(B)(iii): the basis for the next year. Line 14. With no distribution and no
  // conversion it is line 3. Basis in a repaid amount was rolled over and is still there.
  function Clause_408_o_4_B_BasisForNextYear(f: Facts, places: nat): Dollars {
    if !Clause_8606_DistributionOrConversion(f) then Clause_408_o_TotalBasis(f)
    else
      var left :=
        Clause_408_o_TotalBasis(f) - Clause_72_e_2_B_NontaxablePart(f, places)
        + Clause_72_t_2_H_v_BasisRepaid(f, places);
      var kept :=
        match ACTIVE_LINE14_FLOOR_RULE.chosen
        case ExcessIfAny => Pos(left)
        case PlainSubtraction => left;
      match ACTIVE_8606_WORKSHEET_BASIS_RULE.chosen
      case OnLine2 => kept
      case OnLine14 => kept + Clause_RoundToDollars(f.earlierWorksheetBasis)
  }

  // ---------------------------------------------------------------------------
  // The part that is income: lines 15 to 18
  // ---------------------------------------------------------------------------

  // § 72(e)(2)(B)(i). Line 15a.
  function Clause_72_e_2_B_IncomePart(f: Facts, places: nat): Dollars {
    Clause_408_d_2_B_Distributions(f) - Clause_72_e_8_B_BasisInDistributions(f, places)
  }

  // "Multiply the amount on line 15a by a fraction. The numerator of the fraction is your total
  // qualified disaster distributions, and the denominator is the amount from Form 8606, line 7."
  function DisasterShare(line15a: Dollars, disaster: Dollars, line7: Dollars): Dollars {
    if line7 <= 0 then 0 else ShareOf(line15a, Share(Min(disaster, line7), line7))
  }

  // § 72(t)(11)(D): this income goes on Form 8915-F, over 3 years. Line 15b.
  function Clause_72_t_11_D_DisasterPart(f: Facts, places: nat): Dollars {
    DisasterShare(Clause_72_e_2_B_IncomePart(f, places), f.disasterFromTraditional, Clause_408_d_2_B_Distributions(f))
  }

  // Line 3c of the Line 15c Worksheet: the income in the distributions that may be repaid.
  function IncomeInRepayable(line15a: Dollars, line7: Dollars, repayable: Dollars): Dollars
    requires line7 > 0
  {
    ShareOf(line15a, Share(Min(repayable, line7), line7))
  }

  // How much of the income on line 15a the repayments take away.
  function IncomeRepaid(
    rule: RepaymentReading, line15a: Dollars, line7: Dollars, repayable: Dollars, toIra: Dollars, toPlan: Dollars
  ): Dollars {
    if line7 <= 0 then 0
    else
      match rule
      case ProRataShare =>
        // To an IRA: a rollover of income and basis together.
        var fromIraPart := ShareOf(line15a, Share(Min(toIra, line7), line7));
        // § 408(d)(3)(H)(ii)(II): what goes to an employer plan "shall be treated as from income on
        // the contract". The rollover is at most the income in the distribution (§ 408(d)(3)(A)(ii)).
        fromIraPart + Min(toPlan, Pos(IncomeInRepayable(line15a, line7, repayable) - fromIraPart))
      // Line 3e of the worksheet: the smaller of line 3c and the repayments.
      case IncomeFirst => Min(IncomeInRepayable(line15a, line7, repayable), toIra + toPlan)
  }

  // § 72(t)(2)(H)(v)(IV): a repaid birth or adoption distribution is treated as rolled over. The
  // same holds for emergency, domestic abuse and terminal illness distributions ((I)(vi), (K)(v), (L)(iv)).
  function Clause_72_t_2_H_v_IncomeRepaid(f: Facts, places: nat): Dollars {
    IncomeRepaid(
      ACTIVE_REPAYMENT_RULE.chosen,
      Clause_72_e_2_B_IncomePart(f, places),
      Clause_408_d_2_B_Distributions(f),
      Clause_RoundToDollars(f.repayable),
      Clause_RoundToDollars(f.repaidToIra),
      Clause_RoundToDollars(f.repaidToPlan)
    )
  }

  // The rest of the repayment is basis. A rollover is no distribution (§ 408(d)(3)(A)), so this basis
  // was not used, and § 408(o)(4)(B)(iii) carries it forward on line 14 of this year. The worksheet
  // leaves it off this line 14: its line 6 carries it to the next form.
  function Clause_72_t_2_H_v_BasisRepaid(f: Facts, places: nat): Dollars {
    match ACTIVE_REPAYMENT_RULE.chosen
    case ProRataShare =>
      Min(
        Clause_RoundToDollars(f.repaidToIra) + Clause_RoundToDollars(f.repaidToPlan),
        Clause_408_d_2_B_Distributions(f)
      ) - Clause_72_t_2_H_v_IncomeRepaid(f, places)
    case IncomeFirst => 0
  }

  // § 408(d)(1): "included in gross income by the payee". Line 15c.
  function Clause_408_d_1_TaxableDistributions(f: Facts, places: nat): Dollars {
    Pos(
      Clause_72_e_2_B_IncomePart(f, places)
      - Clause_72_t_11_D_DisasterPart(f, places)
      - Clause_72_t_2_H_v_IncomeRepaid(f, places)
    )
  }

  // Line 17: line 11, or without Part I the whole basis. (The instructions add 2025 contributions
  // made before the conversion; with any of those Part I applies.)
  function Clause_8606_Line17(f: Facts, places: nat): Dollars {
    if Clause_408_o_4_A_PartIApplies(f) then Clause_72_e_8_B_BasisInConversion(f, places)
    else Clause_408_d_2_C_Investment(f)
  }

  // § 408A(d)(3)(A)(i): "there shall be included in gross income any amount which would be
  // includible were it not part of a qualified rollover contribution". Line 18; it can be below 0.
  function Clause_408A_d_3_A_ConversionLessBasis(f: Facts, places: nat): Dollars {
    Clause_408A_d_3_C_Converted(f) - Clause_8606_Line17(f, places)
  }

  // "If your entry on line 18 is zero or less, don't include the result" on Form 1040.
  function Clause_408A_d_3_A_TaxableConversion(f: Facts, places: nat): Dollars {
    Pos(Clause_408A_d_3_A_ConversionLessBasis(f, places))
  }

  // ---------------------------------------------------------------------------
  // Roth IRAs: lines 19 to 25
  // ---------------------------------------------------------------------------

  // § 408A(d)(1) and (2): a qualified distribution is not income. After age 59½, on death or by
  // disability, it is one only when the 5-taxable-year period is over ((d)(2)(B)).
  function Clause_408A_d_2_QualifiedDistributions(f: Facts): Cents {
    f.qualifiedByPayer + (if f.fiveYearPeriodOver then f.afterAge59DeathOrDisability else 0)
  }

  // Line 19.
  function Clause_408A_d_1_NonqualifiedDistributions(f: Facts): Dollars {
    Clause_RoundToDollars(Pos(
      f.distributedFromRoth - Clause_408A_d_2_QualifiedDistributions(f) - f.rothNotOnLine19
    ))
  }

  // § 408A(d)(5) and § 72(t)(8)(B): a first home, at most $10,000 over a lifetime, once the 5-year
  // period is over. Line 20.
  function Clause_408A_d_5_FirstHome(f: Facts): Dollars {
    if !f.fiveYearPeriodOver then 0
    else
      Clause_RoundToDollars(Min(
        f.firstHomeCosts,
        Pos(CENTS_PER_DOLLAR * FIRST_HOME_LIMIT.value - f.firstHomeInEarlierYears)
      ))
  }

  // Line 21.
  function Clause_8606_Line21(f: Facts): Dollars {
    Pos(Clause_408A_d_1_NonqualifiedDistributions(f) - Clause_408A_d_5_FirstHome(f))
  }

  // § 408A(d)(4)(B)(ii)(I): first the contributions "other than qualified rollover contributions".
  // Line 22, with the basis that an earlier repayment put back.
  function Clause_408A_d_4_B_RegularContributions(f: Facts): Dollars {
    Clause_RoundToDollars(f.rothContributions + f.earlierRothWorksheetBasis)
  }

  // Line 23.
  function Clause_8606_Line23(f: Facts): Dollars {
    Pos(Clause_8606_Line21(f) - Clause_408A_d_4_B_RegularContributions(f))
  }

  // § 408A(d)(4)(B)(ii)(II): then the conversions, this year's too (26 CFR 1.408A-6 A-8(a):
  // "determined as of the end of a taxable year"). Line 24, which a line 23 of 0 skips.
  function Clause_408A_d_4_B_Conversions(f: Facts): Dollars {
    if Clause_8606_Line23(f) == 0 then 0
    else Clause_RoundToDollars(f.rothConversionsBefore2025) + Clause_408A_d_3_C_Converted(f)
  }

  // 26 CFR 1.408A-6 A-8(a)(3): the rest is earnings. Line 25a.
  function Clause_408A_d_4_B_Earnings(f: Facts): Dollars {
    Pos(Clause_8606_Line23(f) - Clause_408A_d_4_B_Conversions(f))
  }

  // Line 25b: as line 15b, with line 21 below the fraction line.
  function Clause_72_t_11_D_RothDisasterPart(f: Facts): Dollars {
    DisasterShare(Clause_408A_d_4_B_Earnings(f), f.disasterFromRoth, Clause_8606_Line21(f))
  }

  // Line 25c, with the Line 25c Worksheet: line 25a less line 25b less the repayment.
  function Clause_408A_d_1_TaxableRothDistributions(f: Facts): Dollars {
    Pos(Clause_408A_d_4_B_Earnings(f) - Clause_72_t_11_D_RothDisasterPart(f) - Clause_RoundToDollars(f.rothRepaid))
  }

  // ---------------------------------------------------------------------------
  // The form the statute asks for
  // ---------------------------------------------------------------------------

  function RequiredPartI(f: Facts, places: nat): PartI {
    if !Clause_408_o_4_A_PartIApplies(f) then NoPartI
    else PartI(
      Clause_408_o_2_A_NondeductibleContributions(f),
      Clause_408_o_4_B_BasisFromEarlierYears(f),
      Clause_408_o_TotalBasis(f),
      if !Clause_8606_DistributionOrConversion(f) then NoDistributionLines
      else DistributionLines(
        Clause_408_o_3_PaidAfterYearEnd(f),
        Clause_408_d_2_C_Investment(f),
        Clause_408_d_2_C_YearEndValue(f),
        Clause_408_d_2_B_Distributions(f),
        Clause_408A_d_3_C_Converted(f),
        Clause_408_d_2_ContractValue(f),
        Clause_8606_Line10(f, places),
        Clause_72_e_8_B_BasisInConversion(f, places),
        Clause_72_e_8_B_BasisInDistributions(f, places),
        Clause_72_e_2_B_NontaxablePart(f, places),
        Clause_72_e_2_B_IncomePart(f, places),
        Clause_72_t_11_D_DisasterPart(f, places),
        Clause_408_d_1_TaxableDistributions(f, places)
      ),
      Clause_408_o_4_B_BasisForNextYear(f, places)
    )
  }

  function RequiredPartII(f: Facts, places: nat): PartII {
    if Clause_408A_d_3_C_Converted(f) == 0 then NoPartII
    else PartII(
      Clause_408A_d_3_C_Converted(f),
      Clause_8606_Line17(f, places),
      Clause_408A_d_3_A_ConversionLessBasis(f, places)
    )
  }

  // "If ... you don't have an amount to enter on line 19, don't complete Part III."
  function RequiredPartIII(f: Facts): PartIII {
    if Clause_408A_d_1_NonqualifiedDistributions(f) == 0 then NoPartIII
    else PartIII(
      Clause_408A_d_1_NonqualifiedDistributions(f),
      Clause_408A_d_5_FirstHome(f),
      Clause_8606_Line21(f),
      Clause_408A_d_4_B_RegularContributions(f),
      Clause_8606_Line23(f),
      Clause_408A_d_4_B_Conversions(f),
      Clause_408A_d_4_B_Earnings(f),
      Clause_72_t_11_D_RothDisasterPart(f),
      Clause_408A_d_1_TaxableRothDistributions(f)
    )
  }

  // `filed` is the return's own form: it decides only the places of line 10, and whether a person who
  // may leave out Part I did so.
  function RequiredForm(f: Facts, filed: ReturnSnapshot): ReturnSnapshot {
    var places := PlacesUsed(filed);
    ReturnSnapshot(
      if filed.partI.NoPartI? && Clause_8606_MayLeaveOutPartI(f) then NoPartI else RequiredPartI(f, places),
      RequiredPartII(f, places),
      RequiredPartIII(f)
    )
  }

  // The filer picks the places of line 10. A form with no line 10 has no place count to pick.
  function PlacesUsed(r: ReturnSnapshot): nat {
    if r.partI.PartI? && r.partI.distributions.DistributionLines? then r.partI.distributions.line10.places
    else RATIO_PLACES_AT_LEAST.value
  }

  predicate ReturnObeys_IRC_408(f: Facts, r: ReturnSnapshot) {
    && PlacesUsed(r) >= RATIO_PLACES_AT_LEAST.value
    && r == RequiredForm(f, r)
  }

  // ---------------------------------------------------------------------------
  // The check
  // ---------------------------------------------------------------------------

  function CheckField(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation>
    ensures |CheckField(clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then [] else [ClauseViolation("IRC_408", clause, reason, expected, actual)]
  }

  // 1 when the part is there, 0 when it is not.
  function Shown(present: bool): int {
    if present then 1 else 0
  }

  function CheckDistributionLines(need: DistributionLines, have: DistributionLines): seq<ClauseViolation>
    ensures |CheckDistributionLines(need, have)| == 0 <==> need == have
  {
    if need.NoDistributionLines? || have.NoDistributionLines? then
      CheckField("8606 lines 4-15", "Lines 4 to 13 and 15 go with a distribution or a conversion",
        Shown(need.DistributionLines?), Shown(have.DistributionLines?))
    else
      CheckField("8606 line 4", "Nondeductible contributions paid after the year ended", need.line4, have.line4)
      + CheckField("8606 line 5", "408(d)(2)(C): investment in the contract", need.line5, have.line5)
      + CheckField("8606 line 6", "408(d)(2)(C): value of all IRAs at year end", need.line6, have.line6)
      + CheckField("8606 line 7", "408(d)(2)(B): all distributions of the year", need.line7, have.line7)
      + CheckField("8606 line 8", "408A(d)(3)(C): amount converted", need.line8, have.line8)
      + CheckField("8606 line 9", "408(d)(2): value increased by distributions", need.line9, have.line9)
      + CheckField("8606 line 10", "72(e)(8)(B): ratio, exactly rounded to the places used", need.line10.digits, have.line10.digits)
      + CheckField("8606 line 10 places", "Line 10: same number of places", need.line10.places, have.line10.places)
      + CheckField("8606 line 11", "72(e)(8)(B): basis in the conversion", need.line11, have.line11)
      + CheckField("8606 line 12", "72(e)(8)(B): basis in the distributions", need.line12, have.line12)
      + CheckField("8606 line 13", "Lines 11 and 12", need.line13, have.line13)
      + CheckField("8606 line 15a", "72(e)(2)(B): income in the distributions", need.line15a, have.line15a)
      + CheckField("8606 line 15b", "72(t)(11): the disaster share of line 15a", need.line15b, have.line15b)
      + CheckField("8606 line 15c", "408(d)(1): included in gross income", need.line15c, have.line15c)
  }

  function CheckPartI(need: PartI, have: PartI): seq<ClauseViolation>
    ensures |CheckPartI(need, have)| == 0 <==> need == have
  {
    if need.NoPartI? || have.NoPartI? then
      CheckField("8606 Part I", "408(o)(4)(A): who completes Part I", Shown(need.PartI?), Shown(have.PartI?))
    else
      CheckField("8606 line 1", "408(o)(2): nondeductible contributions", need.line1, have.line1)
      + CheckField("8606 line 2", "408(o)(4)(B)(iii): basis from earlier years", need.line2, have.line2)
      + CheckField("8606 line 3", "Lines 1 and 2", need.line3, have.line3)
      + CheckDistributionLines(need.distributions, have.distributions)
      + CheckField("8606 line 14", "408(o)(4)(B)(iii): basis for the next year", need.line14, have.line14)
  }

  function CheckPartII(need: PartII, have: PartII): seq<ClauseViolation>
    ensures |CheckPartII(need, have)| == 0 <==> need == have
  {
    if need.NoPartII? || have.NoPartII? then
      CheckField("8606 Part II", "408A(d)(3)(C): Part II goes with a conversion", Shown(need.PartII?), Shown(have.PartII?))
    else
      CheckField("8606 line 16", "408A(d)(3)(C): amount converted", need.line16, have.line16)
      + CheckField("8606 line 17", "Basis in the conversion", need.line17, have.line17)
      + CheckField("8606 line 18", "408A(d)(3)(A)(i): conversion less basis", need.line18, have.line18)
  }

  function CheckPartIII(need: PartIII, have: PartIII): seq<ClauseViolation>
    ensures |CheckPartIII(need, have)| == 0 <==> need == have
  {
    if need.NoPartIII? || have.NoPartIII? then
      CheckField("8606 Part III", "408A(d)(1): Part III goes with a nonqualified distribution", Shown(need.PartIII?), Shown(have.PartIII?))
    else
      CheckField("8606 line 19", "408A(d)(1) and (2): nonqualified distributions", need.line19, have.line19)
      + CheckField("8606 line 20", "408A(d)(5): first home", need.line20, have.line20)
      + CheckField("8606 line 21", "Line 19 less line 20", need.line21, have.line21)
      + CheckField("8606 line 22", "408A(d)(4)(B)(ii)(I): regular contributions", need.line22, have.line22)
      + CheckField("8606 line 23", "Line 21 less line 22", need.line23, have.line23)
      + CheckField("8606 line 24", "408A(d)(4)(B)(ii)(II): conversions", need.line24, have.line24)
      + CheckField("8606 line 25a", "408A(d)(4)(B): earnings", need.line25a, have.line25a)
      + CheckField("8606 line 25b", "72(t)(11): the disaster share of line 25a", need.line25b, have.line25b)
      + CheckField("8606 line 25c", "408A(d)(1): included in gross income", need.line25c, have.line25c)
  }

  function CheckPlaces(places: nat): seq<ClauseViolation>
    ensures |CheckPlaces(places)| == 0 <==> places >= RATIO_PLACES_AT_LEAST.value
  {
    if places >= RATIO_PLACES_AT_LEAST.value then []
    else [ClauseViolation("IRC_408", "8606 line 10 places", "Line 10: a decimal rounded to at least 3 places", RATIO_PLACES_AT_LEAST.value, places)]
  }

  function Check_IRC_408(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_408(f, r)| == 0 <==> ReturnObeys_IRC_408(f, r)
  {
    var need := RequiredForm(f, r);
    CheckPlaces(PlacesUsed(r))
    + CheckPartI(need.partI, r.partI)
    + CheckPartII(need.partII, r.partII)
    + CheckPartIII(need.partIII, r.partIII)
  }

  // § 408(d)(1), § 408A(d)(1) and (d)(3)(A)(i): what one person's IRAs add to gross income.
  function Clause_408_d_1_IncludedInIncome(f: Facts, places: nat): Dollars {
    Clause_408_d_1_TaxableDistributions(f, places)
    + Clause_408A_d_3_A_TaxableConversion(f, places)
    + Clause_408A_d_1_TaxableRothDistributions(f)
  }

  datatype Person = Person(facts: Facts, places: nat)

  function IncludedForAll(people: seq<Person>): Dollars {
    if |people| == 0 then 0
    else Clause_408_d_1_IncludedInIncome(people[0].facts, people[0].places) + IncludedForAll(people[1..])
  }

  // § 408(d)(1). Form 1040 line 4b adds the persons of the return, and `otherIncome`: the taxable
  // part of inherited IRAs and returned contributions (box 2a), and Form 8915-F line 26.
  function Clause_408_d_1_Line4b(people: seq<Person>, otherIncome: Dollars): Dollars {
    IncludedForAll(people) + otherIncome
  }

  function Check_IRC_408_Line4b(people: seq<Person>, otherIncome: Dollars, line4b: Dollars): seq<ClauseViolation>
    ensures |Check_IRC_408_Line4b(people, otherIncome, line4b)| == 0 <==> line4b == Clause_408_d_1_Line4b(people, otherIncome)
  {
    CheckField("1040 line 4b", "408(d)(1): taxable IRA distributions of the return",
      Clause_408_d_1_Line4b(people, otherIncome), line4b)
  }

  // ---------------------------------------------------------------------------
  // Sources of each clause, and the parts of sections 408 and 408A that are not here
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_RoundToDollars", [
        IrsSourceIds.CORPUS_irs_1040_inst_2025__rounding_off_to_whole__b01
      ]),
      ClauseCitation("Clause_408_o_2_B_NondeductibleLimit", [
        IrsSourceIds.USC_s408__o_2_B
      ]),
      ClauseCitation("Clause_408_o_2_A_NondeductibleContributions", [
        IrsSourceIds.USC_s408__o_1,
        IrsSourceIds.USC_s408__o_2_A,
        IrsSourceIds.USC_s408__o_2_C,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_1__b01,
        IrsSourceIds.CORPUS_irs_pub_590a_2025__nondeductible_contributions__b01
      ]),
      ClauseCitation("Clause_408_o_4_B_BasisFromEarlierYears", [
        IrsSourceIds.USC_s408__o_4_B,
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_2__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__total_basis_chart_line_2__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_14__b01
      ]),
      ClauseCitation("Clause_408_o_TotalBasis", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_408_o_3_PaidAfterYearEnd", [
        IrsSourceIds.USC_s408__o_3,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_4__b01
      ]),
      ClauseCitation("Clause_408_d_2_C_Investment", [
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CFR_s1_408_4__a,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_408_d_3_DistributionsUnderSection72", [
        IrsSourceIds.USC_s408__d_3,
        IrsSourceIds.USC_s408__d_3_A,
        IrsSourceIds.USC_s408__d_3_C,
        IrsSourceIds.USC_s408__d_3_D,
        IrsSourceIds.USC_s408__d_3_H,
        IrsSourceIds.USC_s408__d_4,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_7__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_7__b02
      ]),
      ClauseCitation("Clause_408_d_8_G_CharityLimit", [
        IrsSourceIds.USC_s408__d_8_A,
        IrsSourceIds.USC_s408__d_8_G,
        IrsSourceIds.CORPUS_irs_pub_590b_2025__are_distributions_taxable__b03
      ]),
      ClauseCitation("Clause_408_d_8_D_IncomeInTheIras", [
        IrsSourceIds.USC_s408__d_8_D,
        IrsSourceIds.USC_s408__d_9_E
      ]),
      ClauseCitation("Clause_408_d_9_E_HealthSavingsFromIncome", [
        IrsSourceIds.USC_s408__d_9_A,
        IrsSourceIds.USC_s408__d_9_B,
        IrsSourceIds.USC_s408__d_9_E,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_7__b01
      ]),
      ClauseCitation("Clause_8606_MayLeaveOutPartI", [
        IrsSourceIds.CORPUS_irs_8606_inst_2025__who_must_file__b01
      ]),
      ClauseCitation("Clause_72_t_2_H_v_BasisRepaid", [
        IrsSourceIds.USC_s72__t_2_H_v_IV,
        IrsSourceIds.USC_s408__d_3_A,
        IrsSourceIds.USC_s408__o_4_B,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet_2__b03
      ]),
      ClauseCitation("Clause_408_d_8_D_QualifiedCharitableDistribution", [
        IrsSourceIds.USC_s408__d_8_A,
        IrsSourceIds.USC_s408__d_8_B,
        IrsSourceIds.USC_s408__d_8_D,
        IrsSourceIds.CORPUS_irs_pub_590b_2025__are_distributions_taxable__b03,
        IrsSourceIds.CORPUS_irs_pub_590b_2025__are_distributions_taxable__b04
      ]),
      ClauseCitation("Clause_408_d_2_B_Distributions", [
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_7__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_7__b02
      ]),
      ClauseCitation("Clause_408A_d_3_C_Converted", [
        IrsSourceIds.USC_s408a__d_3_C,
        IrsSourceIds.CFR_s1_408a_4__qa1_c,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_8__b01
      ]),
      ClauseCitation("Clause_408_d_2_C_YearEndValue", [
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_6__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__repayments_in_2025_of_certain_2025_retirement__b01
      ]),
      ClauseCitation("Clause_408_d_2_ContractValue", [
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      ClauseCitation("Clause_8606_DistributionOrConversion", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_408_o_4_A_PartIApplies", [
        IrsSourceIds.USC_s408__o_4_A,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_72_e_8_B_Ratio", [
        IrsSourceIds.USC_s72__e_8_A,
        IrsSourceIds.USC_s72__e_8_B,
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CFR_s1_72_4__a_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      ClauseCitation("Clause_408_d_2_C_InvestmentForRatio", [
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03,
        IrsSourceIds.CORPUS_irs_pub_590b_2025__figuring_the_taxable_part_of_your_ira_distribution__b01
      ]),
      ClauseCitation("Clause_8606_Line10", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      ClauseCitation("Clause_72_e_8_B_BasisInConversion", [
        IrsSourceIds.USC_s72__e_8_B,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      ClauseCitation("Clause_72_e_8_B_BasisInDistributions", [
        IrsSourceIds.USC_s72__e_8_B,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      ClauseCitation("Clause_72_e_2_B_NontaxablePart", [
        IrsSourceIds.USC_s72__e_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      ClauseCitation("Clause_408_o_4_B_BasisForNextYear", [
        IrsSourceIds.USC_s408__o_4_B,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_14__b01
      ]),
      ClauseCitation("Clause_72_e_2_B_IncomePart", [
        IrsSourceIds.USC_s72__e_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b01
      ]),
      ClauseCitation("Clause_72_t_11_D_DisasterPart", [
        IrsSourceIds.USC_s72__t_11_D,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_15b__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_15b__b02
      ]),
      ClauseCitation("Clause_72_t_2_H_v_IncomeRepaid", [
        IrsSourceIds.USC_s72__t_2_H_v_I,
        IrsSourceIds.USC_s72__t_2_H_v_IV,
        IrsSourceIds.USC_s72__t_2_I_vi,
        IrsSourceIds.USC_s72__t_2_K_v,
        IrsSourceIds.USC_s72__t_2_L,
        IrsSourceIds.USC_s408__d_3_A,
        IrsSourceIds.USC_s408__d_3_H,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet_2__b02,
        IrsSourceIds.CORPUS_irs_pub_590b_2025__early_distribution_repayments_worksheet__b02,
        IrsSourceIds.CORPUS_irs_pub_590b_2025__early_distribution_repayments_worksheet__b03
      ]),
      ClauseCitation("Clause_408_d_1_TaxableDistributions", [
        IrsSourceIds.USC_s408__d_1,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet_2__b03
      ]),
      ClauseCitation("Clause_8606_Line17", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_17__b01
      ]),
      ClauseCitation("Clause_408A_d_3_A_ConversionLessBasis", [
        IrsSourceIds.USC_s408a__d_3_A,
        IrsSourceIds.CFR_s1_408a_4__qa7,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b02
      ]),
      ClauseCitation("Clause_408A_d_3_A_TaxableConversion", [
        IrsSourceIds.USC_s408a__d_3_A,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_18__b01
      ]),
      ClauseCitation("Clause_408A_d_2_QualifiedDistributions", [
        IrsSourceIds.USC_s408a__d_1,
        IrsSourceIds.USC_s408a__d_2,
        IrsSourceIds.USC_s408a__d_2_A,
        IrsSourceIds.USC_s408a__d_2_B,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_19__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_19__b02
      ]),
      ClauseCitation("Clause_408A_d_1_NonqualifiedDistributions", [
        IrsSourceIds.USC_s408a__d,
        IrsSourceIds.USC_s408a__d_1,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_iii__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_19__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_19__b02
      ]),
      ClauseCitation("Clause_408A_d_5_FirstHome", [
        IrsSourceIds.USC_s408a__d_2_A,
        IrsSourceIds.USC_s408a__d_5,
        IrsSourceIds.USC_s72__t_8_B,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_iii__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_20__b01
      ]),
      ClauseCitation("Clause_8606_Line21", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_408A_d_4_B_RegularContributions", [
        IrsSourceIds.USC_s408a__d_4,
        IrsSourceIds.CFR_s1_408a_6__qa8,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_iii__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_22__b01
      ]),
      ClauseCitation("Clause_8606_Line23", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_408A_d_4_B_Conversions", [
        IrsSourceIds.USC_s408a__d_4,
        IrsSourceIds.USC_s408a__d_3_B,
        IrsSourceIds.CFR_s1_408a_6__qa8,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_iii__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_24__b01
      ]),
      ClauseCitation("Clause_408A_d_4_B_Earnings", [
        IrsSourceIds.USC_s408a__d_4,
        IrsSourceIds.CFR_s1_408a_6__qa4,
        IrsSourceIds.CFR_s1_408a_6__qa8,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_iii__b02
      ]),
      ClauseCitation("Clause_72_t_11_D_RothDisasterPart", [
        IrsSourceIds.USC_s72__t_11_D,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_iii__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_25b__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_25b__b02
      ]),
      ClauseCitation("Clause_408A_d_1_TaxableRothDistributions", [
        IrsSourceIds.USC_s408a__d_1,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_iii__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_25c_worksheet_2__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_25c_worksheet_2__b02
      ]),
      ClauseCitation("Clause_408_d_1_IncludedInIncome", [
        IrsSourceIds.USC_s408__d_1,
        IrsSourceIds.USC_s408a__d_1,
        IrsSourceIds.USC_s408a__d_3_A
      ]),
      ClauseCitation("Clause_408_d_1_Line4b", [
        IrsSourceIds.USC_s408__d_1,
        IrsSourceIds.USC_s408__g,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b01,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b02,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_iii__b02
      ])
    ]
  }

  function NotHere(blocks: seq<string>, reason: string): seq<OutOfScopeBlock> {
    seq(|blocks|, i requires 0 <= i < |blocks| => OutOfScopeBlock(blocks[i], reason))
  }

  function OutOfScopeSubdivisions(): seq<OutOfScopeBlock> {
    NotHere([
      IrsSourceIds.USC_s408__a, IrsSourceIds.USC_s408__a_1, IrsSourceIds.USC_s408__a_2, IrsSourceIds.USC_s408__a_3,
      IrsSourceIds.USC_s408__a_4, IrsSourceIds.USC_s408__a_5, IrsSourceIds.USC_s408__a_6
    ], "What makes an account an IRA is a rule for the trustee. The tax for not taking the required payment of (a)(6) is section 4974 (IRC_072t_4973_RetirementPenalties).")
    + NotHere([
      IrsSourceIds.USC_s408__b, IrsSourceIds.USC_s408__b_1, IrsSourceIds.USC_s408__b_2, IrsSourceIds.USC_s408__b_3,
      IrsSourceIds.USC_s408__b_4, IrsSourceIds.USC_s408__b_cont
    ], "What makes an annuity contract an IRA is a rule for the issuer. The payments out of it are taxed by subsection (d), which the module has.")
    + NotHere([
      IrsSourceIds.USC_s408__c
    ], "An IRA that an employer or a union sets up is an IRA like any other. Its payments are in the amounts the module takes.")
    + NotHere([
      IrsSourceIds.USC_s408__d_3_B, IrsSourceIds.USC_s408__d_3_E, IrsSourceIds.USC_s408__d_3_F, IrsSourceIds.USC_s408__d_3_G,
      IrsSourceIds.USC_s408__d_3_I
    ], "Whether a payment can be a rollover (once a year, not a required payment, the SIMPLE plan's first 2 years, the 60-day waiver) is decided before: the amount rolled over is an input, here and in the engine.")
    + NotHere([
      IrsSourceIds.USC_s408__d_5_A, IrsSourceIds.USC_s408__d_5_B, IrsSourceIds.USC_s408__d_5_cont
    ], "Not covered: an excess contribution of an earlier year returned after the due date. Form 8606 leaves it off line 7. The engine has no fact for it either.")
    + NotHere([
      IrsSourceIds.USC_s408__d_6
    ], "Not covered: an IRA that moves to a spouse in a divorce, with its basis. The engine has no fact for it either.")
    + NotHere([
      IrsSourceIds.USC_s408__d_7
    ], "Money a person takes out of a salary-reduction SEP before the plan's test, and employer amounts treated as deducted. The test is a rule for the plan, not an input of the engine.")
    + NotHere([
      IrsSourceIds.USC_s408__d_8_A
    ], "Covered in part. Not covered: the last sentence, which lowers the amount by IRA deductions taken after age 70½. The engine has no fact for it either.")
    + NotHere([
      IrsSourceIds.USC_s408__d_8_C, IrsSourceIds.USC_s408__d_8_E
    ], "Whether the charity could take a deductible gift is decided before. The gift is no itemized deduction: that is section 170.")
    + NotHere([
      IrsSourceIds.USC_s408__d_8_F_i, IrsSourceIds.USC_s408__d_8_F_ii, IrsSourceIds.USC_s408__d_8_F_iii, IrsSourceIds.USC_s408__d_8_F_iv,
      IrsSourceIds.USC_s408__d_8_F_v
    ], "Not covered: the once-in-a-life payment to a charitable trust or gift annuity. The engine has no fact for it either.")
    + NotHere([
      IrsSourceIds.USC_s408__d_9_C_i, IrsSourceIds.USC_s408__d_9_C_ii
    ], "The limit on a transfer to a health savings account is the section 223(b) limit; the amount within it is an input (IRC_223_HSA).")
    + NotHere([
      IrsSourceIds.USC_s408__d_9_D
    ], "Income and a 10 percent tax when the person leaves the health plan too early: Form 8889 Part III (IRC_223_HSA).")
    + NotHere([
      IrsSourceIds.USC_s408__e_1
    ], "The IRA itself pays no income tax. This does not change a line of the person's return.")
    + NotHere([
      IrsSourceIds.USC_s408__e_2_A, IrsSourceIds.USC_s408__e_2_B, IrsSourceIds.USC_s408__e_3, IrsSourceIds.USC_s408__e_4,
      IrsSourceIds.USC_s408__e_5, IrsSourceIds.USC_s408__e_6
    ], "Prohibited transactions, loans and endowment contracts make the account, or a part of it, a payment to the person. Such an amount is part of the distributions, which are an input.")
    + NotHere([
      IrsSourceIds.USC_s408__f
    ], "Repealed in 1986; the block has no rule.")
    + NotHere([
      IrsSourceIds.USC_s408__h
    ], "A custodial account counts as a trust. This does not change an amount.")
    + NotHere([
      IrsSourceIds.USC_s408__i, IrsSourceIds.USC_s408__i_1, IrsSourceIds.USC_s408__i_2, IrsSourceIds.USC_s408__i_cont
    ], "Reports that the trustee sends to the owner and to the IRS.")
    + NotHere([
      IrsSourceIds.USC_s408__j
    ], "The higher limit for contributions to a SEP. Employer contributions are not basis (Form 8606, Part I).")
    + NotHere([
      IrsSourceIds.USC_s408__k_1, IrsSourceIds.USC_s408__k_10, IrsSourceIds.USC_s408__k_2, IrsSourceIds.USC_s408__k_3_A,
      IrsSourceIds.USC_s408__k_3_B, IrsSourceIds.USC_s408__k_3_C, IrsSourceIds.USC_s408__k_3_D, IrsSourceIds.USC_s408__k_4,
      IrsSourceIds.USC_s408__k_5, IrsSourceIds.USC_s408__k_6_A_i, IrsSourceIds.USC_s408__k_6_A_ii, IrsSourceIds.USC_s408__k_6_A_iii,
      IrsSourceIds.USC_s408__k_6_A_iv, IrsSourceIds.USC_s408__k_6_B, IrsSourceIds.USC_s408__k_6_C, IrsSourceIds.USC_s408__k_6_D,
      IrsSourceIds.USC_s408__k_6_E, IrsSourceIds.USC_s408__k_6_F, IrsSourceIds.USC_s408__k_6_G, IrsSourceIds.USC_s408__k_6_H,
      IrsSourceIds.USC_s408__k_7, IrsSourceIds.USC_s408__k_8, IrsSourceIds.USC_s408__k_9, IrsSourceIds.USC_s408__l_1,
      IrsSourceIds.USC_s408__l_2_A, IrsSourceIds.USC_s408__l_2_B, IrsSourceIds.USC_s408__l_2_C
    ], "Rules for an employer's SEP plan. Its accounts are IRAs, and their payments and values are in the amounts the module takes.")
    + NotHere([
      IrsSourceIds.USC_s408__m_1, IrsSourceIds.USC_s408__m_2, IrsSourceIds.USC_s408__m_3
    ], "An IRA that buys a collectible is treated as paying its cost to the person. Such an amount is part of the distributions, which are an input.")
    + NotHere([
      IrsSourceIds.USC_s408__n
    ], "Defines the banks that can be trustees.")
    + NotHere([
      IrsSourceIds.USC_s408__o_4_C
    ], "The penalty for overstating nondeductible contributions is section 6693(b). It is not on the return.")
    + NotHere([
      IrsSourceIds.USC_s408__o_5
    ], "Not covered: a foster-care payment that raises the nondeductible limit. The engine has no fact for it either.")
    + NotHere([
      IrsSourceIds.USC_s408__p_1, IrsSourceIds.USC_s408__p_10_A, IrsSourceIds.USC_s408__p_10_B, IrsSourceIds.USC_s408__p_10_C,
      IrsSourceIds.USC_s408__p_11_A, IrsSourceIds.USC_s408__p_11_B, IrsSourceIds.USC_s408__p_11_C, IrsSourceIds.USC_s408__p_11_D,
      IrsSourceIds.USC_s408__p_12, IrsSourceIds.USC_s408__p_2_A, IrsSourceIds.USC_s408__p_2_A_cont, IrsSourceIds.USC_s408__p_2_A_i,
      IrsSourceIds.USC_s408__p_2_A_ii, IrsSourceIds.USC_s408__p_2_A_iii, IrsSourceIds.USC_s408__p_2_A_iv, IrsSourceIds.USC_s408__p_2_A_v,
      IrsSourceIds.USC_s408__p_2_B_i, IrsSourceIds.USC_s408__p_2_B_ii, IrsSourceIds.USC_s408__p_2_B_iii, IrsSourceIds.USC_s408__p_2_C,
      IrsSourceIds.USC_s408__p_2_C_i, IrsSourceIds.USC_s408__p_2_C_ii_I, IrsSourceIds.USC_s408__p_2_C_ii_II, IrsSourceIds.USC_s408__p_2_C_ii_III,
      IrsSourceIds.USC_s408__p_2_C_ii_IV, IrsSourceIds.USC_s408__p_2_D, IrsSourceIds.USC_s408__p_2_E_i, IrsSourceIds.USC_s408__p_2_E_ii,
      IrsSourceIds.USC_s408__p_2_E_iii, IrsSourceIds.USC_s408__p_2_E_iv, IrsSourceIds.USC_s408__p_2_F_i, IrsSourceIds.USC_s408__p_2_F_ii,
      IrsSourceIds.USC_s408__p_2_F_iii, IrsSourceIds.USC_s408__p_2_G, IrsSourceIds.USC_s408__p_2_H, IrsSourceIds.USC_s408__p_3,
      IrsSourceIds.USC_s408__p_4, IrsSourceIds.USC_s408__p_5, IrsSourceIds.USC_s408__p_6, IrsSourceIds.USC_s408__p_7,
      IrsSourceIds.USC_s408__p_8, IrsSourceIds.USC_s408__p_9
    ], "Rules for an employer's SIMPLE plan. Its accounts are IRAs, and their payments and values are in the amounts the module takes.")
    + NotHere([
      IrsSourceIds.USC_s408__q_1, IrsSourceIds.USC_s408__q_2, IrsSourceIds.USC_s408__q_3
    ], "A separate IRA inside an employer's plan is an IRA like any other. Its payments are in the amounts the module takes.")
    + NotHere([
      IrsSourceIds.USC_s408__r
    ], "Only names two other sections, 4973 and 4974 (IRC_072t_4973_RetirementPenalties).")
    + NotHere([
      IrsSourceIds.USC_s408a__a, IrsSourceIds.USC_s408a__b
    ], "Defines a Roth IRA and says that the IRA rules apply to it unless section 408A says otherwise.")
    + NotHere([
      IrsSourceIds.USC_s408a__c_1, IrsSourceIds.USC_s408a__c_2, IrsSourceIds.USC_s408a__c_3_A, IrsSourceIds.USC_s408a__c_3_B,
      IrsSourceIds.USC_s408a__c_3_C, IrsSourceIds.USC_s408a__c_3_D, IrsSourceIds.USC_s408a__c_3_E, IrsSourceIds.USC_s408a__c_4,
      IrsSourceIds.USC_s408a__c_5, IrsSourceIds.USC_s408a__c_6
    ], "Contributions to a Roth IRA: they are not deducted, and Form 8606 does not report them. Too large ones are taxed by section 4973 (IRC_072t_4973_RetirementPenalties).")
    + NotHere([
      IrsSourceIds.USC_s408a__d_2_C
    ], "A returned contribution and its earnings are not a qualified distribution. They are left off line 19 as an input (rothNotOnLine19).")
    + NotHere([
      IrsSourceIds.USC_s408a__d_3_D
    ], "Reports that the trustee sends.")
    + NotHere([
      IrsSourceIds.USC_s408a__d_3_E, IrsSourceIds.USC_s408a__d_3_E_i, IrsSourceIds.USC_s408a__d_3_E_ii
    ], "Income of 2010 conversions, spread over 2011 and 2012.")
    + NotHere([
      IrsSourceIds.USC_s408a__d_3_F
    ], "Not covered: the 10 percent tax on a converted amount taken out within 5 years (Form 5329 line 1). The engine reports a gap there.")
    + NotHere([
      IrsSourceIds.USC_s408a__d_6, IrsSourceIds.USC_s408a__d_7
    ], "Moving a contribution to the other kind of IRA before the due date. The moved amount is an input (recharacterized).")
    + NotHere([
      IrsSourceIds.USC_s408a__e, IrsSourceIds.USC_s408a__e_1, IrsSourceIds.USC_s408a__e_2, IrsSourceIds.USC_s408a__e_3
    ], "Which payments can go to a Roth IRA as a rollover. The converted amount and the rolled over amount are inputs.")
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_408_ProRataIraBasis",
      coveredSections := [IrsSourceIds.SEC_USC_s408, IrsSourceIds.SEC_USC_s408a],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // ---------------------------------------------------------------------------
  // What the text's own examples say
  // ---------------------------------------------------------------------------

  // 26 CFR 1.72-4(a)(2): "$12,650 ÷ 16,000; or 79.1 percent (79.06 rounded to the nearest tenth)".
  const REG_INVESTMENT := StatuteNumber(12650, "for a consideration of $12,650", IrsSourceIds.CFR_s1_72_4__a_2)
  const REG_RETURN := StatuteNumber(16000, "expected return under this contract is $16,000", IrsSourceIds.CFR_s1_72_4__a_2)
  const REG_PERCENT := StatuteNumber(79, "or 79.1 percent", IrsSourceIds.CFR_s1_72_4__a_2)
  const REG_TENTH := StatuteNumber(1, "or 79.1 percent", IrsSourceIds.CFR_s1_72_4__a_2)

  lemma Example_Regulation_RoundsTheRatio()
    ensures RatioByRule(RoundedDecimal, REG_INVESTMENT.value, REG_RETURN.value, RATIO_PLACES_AT_LEAST.value).part
         == REG_PERCENT.value * DECIMAL_BASE + REG_TENTH.value
  {
    assert DecimalScale(1) == DECIMAL_BASE;
    assert DecimalScale(1 + 1) == DECIMAL_BASE * DECIMAL_BASE;
    assert DecimalScale(RATIO_PLACES_AT_LEAST.value) == DECIMAL_BASE * DECIMAL_BASE * DECIMAL_BASE;
  }

  // Line 15b instructions, Example 1: $30,000 × $22,000/$33,000 = $20,000.
  const DISASTER_1_LINE7 := StatuteNumber(33000, "distributions of $33,000 on 2025 Form 8606, line 7", IrsSourceIds.CORPUS_irs_8606_inst_2025__example_1_in_february_2025_an_11_000__b01)
  const DISASTER_1_AMOUNT := StatuteNumber(22000, "in the amount of $22,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__example_1_in_february_2025_an_11_000__b01)
  const DISASTER_1_LINE15A := StatuteNumber(30000, "line 15a, shows an amount of $30,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__example_1_in_february_2025_an_11_000__b01)
  const DISASTER_1_LINE15B := StatuteNumber(20000, "You will enter $20,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__example_1_in_february_2025_an_11_000__b01)
  // Example 2: $35,000 × $33,000/$38,500 = $30,000.
  const DISASTER_2_LINE7 := StatuteNumber(38500, "$33,000/$38,500", IrsSourceIds.CORPUS_irs_8606_inst_2025__example_1_in_february_2025_an_11_000__b03)
  const DISASTER_2_AMOUNT := StatuteNumber(33000, "$33,000/$38,500", IrsSourceIds.CORPUS_irs_8606_inst_2025__example_1_in_february_2025_an_11_000__b03)
  const DISASTER_2_LINE15A := StatuteNumber(35000, "line 15a, shows an amount of $35,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__example_1_in_february_2025_an_11_000__b03)
  const DISASTER_2_LINE15B := StatuteNumber(30000, "You will enter $30,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__example_1_in_february_2025_an_11_000__b03)

  lemma Example_Line15b_TakesAFraction()
    ensures DisasterShare(DISASTER_1_LINE15A.value, DISASTER_1_AMOUNT.value, DISASTER_1_LINE7.value) == DISASTER_1_LINE15B.value
    ensures DisasterShare(DISASTER_2_LINE15A.value, DISASTER_2_AMOUNT.value, DISASTER_2_LINE7.value) == DISASTER_2_LINE15B.value
  {}

  // Line 15c Worksheet, Examples 1, 2 and 4: the reading that the module does not follow.
  const REPAID_LINE15A := StatuteNumber(10000, "Line 1: $10,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet__b04)
  const REPAID_LINE7 := StatuteNumber(12500, "Line 2: $12,500", IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet__b04)
  const REPAID_ADOPTION := StatuteNumber(5000, "Line 3a: $5,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet__b04)
  const REPAID_1 := StatuteNumber(3000, "Line 3d: $3,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet__b04)
  const REPAID_1_LINE5 := StatuteNumber(7000, "Line 5: $7,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet__b04)
  const REPAID_2 := StatuteNumber(5000, "Line 3d: $5,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet__b05)
  const REPAID_2_LINE5 := StatuteNumber(6000, "Line 5: $6,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet__b05)
  const REPAID_4_LINE15A := StatuteNumber(8000, "Line 1: $8,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet_2__b07)
  const REPAID_4_BOTH := StatuteNumber(12500, "Line 3a: $12,500", IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet_2__b07)
  const REPAID_4 := StatuteNumber(3000, "Line 3d: $3,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet_2__b07)
  const REPAID_4_LINE5 := StatuteNumber(5000, "Line 5: $5,000", IrsSourceIds.CORPUS_irs_8606_inst_2025__2025_line_15c_worksheet_2__b07)

  lemma Example_Line15cWorksheet()
    ensures REPAID_LINE15A.value - IncomeRepaid(IncomeFirst, REPAID_LINE15A.value, REPAID_LINE7.value, REPAID_ADOPTION.value, REPAID_1.value, 0) == REPAID_1_LINE5.value
    ensures REPAID_LINE15A.value - IncomeRepaid(IncomeFirst, REPAID_LINE15A.value, REPAID_LINE7.value, REPAID_ADOPTION.value, REPAID_2.value, 0) == REPAID_2_LINE5.value
    ensures REPAID_4_LINE15A.value - IncomeRepaid(IncomeFirst, REPAID_4_LINE15A.value, REPAID_LINE7.value, REPAID_4_BOTH.value, REPAID_4.value, 0) == REPAID_4_LINE5.value
  {}

  // 72T2H-REPAYMENT-ORDER. Repaid to an employer plan, § 408(d)(3)(H) gives the worksheet's answers.
  lemma Example_RepaidToPlanIsIncomeFirst()
    ensures REPAID_LINE15A.value - IncomeRepaid(ProRataShare, REPAID_LINE15A.value, REPAID_LINE7.value, REPAID_ADOPTION.value, 0, REPAID_1.value) == REPAID_1_LINE5.value
    ensures REPAID_LINE15A.value - IncomeRepaid(ProRataShare, REPAID_LINE15A.value, REPAID_LINE7.value, REPAID_ADOPTION.value, 0, REPAID_2.value) == REPAID_2_LINE5.value
  {}

  lemma Conflict_Repayment_AgreesForAPlan(line15a: Dollars, line7: Dollars, repayable: Dollars, toPlan: Dollars)
    requires 0 <= line15a <= line7 && 0 <= repayable && 0 <= toPlan
    ensures IncomeRepaid(ProRataShare, line15a, line7, repayable, 0, toPlan)
         == IncomeRepaid(IncomeFirst, line15a, line7, repayable, 0, toPlan)
  {
    if line7 > 0 {
      ShareIsWithin(line15a, Share(Min(repayable, line7), line7));
      ShareIsWithin(line15a, Share(0, line7));
      ShareIsWithin(0, Share(line15a, line7));
      assert line15a * 0 == 0 * line15a;
    }
  }

  // Repaid to an IRA, the two readings differ in Example 1, a repayment of a part...
  lemma Conflict_Repayment_DiffersForAPart()
    ensures IncomeRepaid(ProRataShare, REPAID_LINE15A.value, REPAID_LINE7.value, REPAID_ADOPTION.value, REPAID_1.value, 0)
          < IncomeRepaid(IncomeFirst, REPAID_LINE15A.value, REPAID_LINE7.value, REPAID_ADOPTION.value, REPAID_1.value, 0)
  {}

  // ...and agree when all of it is repaid.
  lemma Conflict_Repayment_AgreesForTheWhole(line15a: Dollars, line7: Dollars, repaid: Dollars)
    requires 0 <= line15a <= line7
    requires 0 <= repaid <= line7
    ensures IncomeRepaid(ProRataShare, line15a, line7, repaid, repaid, 0) == IncomeRepaid(IncomeFirst, line15a, line7, repaid, repaid, 0)
  {
    if line7 > 0 {
      ShareIsWithin(repaid, Share(line15a, line7));
      assert line15a * repaid == repaid * line15a;
    }
  }

  // Example 1 as whole forms, with 10 times its line 7 in the IRAs before the payments. The part
  // repaid to an IRA, and the same part rolled over within 60 days, give the same tax and basis.
  opaque function Example1(rolled: bool): Facts {
    var part := CENTS_PER_DOLLAR * REPAID_1.value;
    var paid := CENTS_PER_DOLLAR * REPAID_LINE7.value;
    var entered := if rolled then 0 else part;
    Facts(
      StatedNondeductible(0), 0, 0, 0,
      DECIMAL_BASE * CENTS_PER_DOLLAR * (REPAID_LINE7.value - REPAID_LINE15A.value), 0,
      paid, if rolled then part else 0, 0, 0, 0, 0, 0, 0,
      (DECIMAL_BASE - 1) * paid + part, entered,
      0, CENTS_PER_DOLLAR * REPAID_ADOPTION.value, entered, 0,
      0, 0, 0, false, 0, 0, 0, 0, 0, 0, 0, 0
    )
  }

  // Lines 15c and 14 of a person with distributions only, from the figures they rest on.
  lemma Lines15cAnd14(f: Facts, places: nat, total: Dollars, line7: Dollars, share: Share, repayable: Dollars, toIra: Dollars)
    requires share.whole > 0 && line7 > 0
    requires Clause_408_o_TotalBasis(f) == total
    requires Clause_408_d_2_B_Distributions(f) == line7
    requires Clause_408A_d_3_C_Converted(f) == 0
    requires Clause_72_e_8_B_Ratio(f, places) == share
    requires f.disasterFromTraditional == 0
    requires Clause_RoundToDollars(f.repayable) == repayable
    requires Clause_RoundToDollars(f.repaidToIra) == toIra && Clause_RoundToDollars(f.repaidToPlan) == 0
    ensures var line15a := line7 - ShareOf(line7, share);
            var income := IncomeRepaid(ProRataShare, line15a, line7, repayable, toIra, 0);
            && Clause_408_d_1_TaxableDistributions(f, places) == Pos(line15a - income)
            && Clause_408_o_4_B_BasisForNextYear(f, places)
               == Pos(total - ShareOf(line7, share) + Min(toIra, line7) - income)
  {
    var line15a := line7 - ShareOf(line7, share);
    WholeShareIsAll(0, share.whole);
    assert ShareOf(0, share) == 0;
    WholeShareIsAll(0, line7);
    assert ShareOf(line15a, Share(0, line7)) == 0;
  }

  lemma Example_Figures(rolled: bool)
    ensures ValidFacts(Example1(rolled))
    ensures Clause_408_o_TotalBasis(Example1(rolled)) == DECIMAL_BASE * (REPAID_LINE7.value - REPAID_LINE15A.value)
    ensures Clause_408_d_2_B_Distributions(Example1(rolled)) == REPAID_LINE7.value - (if rolled then REPAID_1.value else 0)
    ensures Clause_408A_d_3_C_Converted(Example1(rolled)) == 0
    ensures Clause_408_d_2_C_InvestmentForRatio(Example1(rolled)) == DECIMAL_BASE * (REPAID_LINE7.value - REPAID_LINE15A.value)
    ensures Clause_408_d_2_ContractValue(Example1(rolled)) == DECIMAL_BASE * REPAID_LINE7.value
    ensures Example1(rolled).disasterFromTraditional == 0
    ensures Clause_RoundToDollars(Example1(rolled).repayable) == REPAID_ADOPTION.value
    ensures Clause_RoundToDollars(Example1(rolled).repaidToIra) == (if rolled then 0 else REPAID_1.value)
    ensures Clause_RoundToDollars(Example1(rolled).repaidToPlan) == 0
  {
    reveal Example1();
  }

  lemma Example_Ratio(rolled: bool)
    ensures Clause_72_e_8_B_Ratio(Example1(rolled), 1) == Share(1 + 1, DECIMAL_BASE)
  {
    Example_Figures(rolled);
    assert DecimalScale(1) == DECIMAL_BASE;
  }

  // The ratio is 0.2, so one place is enough here.
  lemma Example_RepaidIsLikeRolledOver()
    ensures Clause_408_d_1_TaxableDistributions(Example1(true), 1) == Clause_408_d_1_TaxableDistributions(Example1(false), 1)
    ensures Clause_408_o_4_B_BasisForNextYear(Example1(true), 1) == Clause_408_o_4_B_BasisForNextYear(Example1(false), 1)
  {
    var share := Share(1 + 1, DECIMAL_BASE);
    var total := DECIMAL_BASE * (REPAID_LINE7.value - REPAID_LINE15A.value);
    Example_Figures(true);
    Example_Figures(false);
    Example_Ratio(true);
    Example_Ratio(false);
    Lines15cAnd14(Example1(true), 1, total, REPAID_LINE7.value - REPAID_1.value, share, REPAID_ADOPTION.value, 0);
    Lines15cAnd14(Example1(false), 1, total, REPAID_LINE7.value, share, REPAID_ADOPTION.value, REPAID_1.value);
  }

  // Pub. 590-B, "Amy": $25,000 of a $30,000 IRA goes to a charity, and $10,000 of the IRA is basis.
  // $20,000 is a qualified charitable distribution, nothing is taxed, and $5,000 of basis is left.
  const AMY_PAID := StatuteNumber(25000, "distribution of $25,000", IrsSourceIds.CORPUS_irs_pub_590b_2025__are_distributions_taxable__b04)
  const AMY_VALUE := StatuteNumber(30000, "IRA is $30,000", IrsSourceIds.CORPUS_irs_pub_590b_2025__are_distributions_taxable__b04)
  const AMY_BASIS := StatuteNumber(10000, "$10,000 of nondeductible contributions", IrsSourceIds.CORPUS_irs_pub_590b_2025__are_distributions_taxable__b04)
  const AMY_QCD := StatuteNumber(20000, "made a QCD of $20,000", IrsSourceIds.CORPUS_irs_pub_590b_2025__are_distributions_taxable__b04)
  const AMY_BASIS_LEFT := StatuteNumber(5000, "her basis in her IRA is $5,000", IrsSourceIds.CORPUS_irs_pub_590b_2025__are_distributions_taxable__b05)

  opaque function Amy(): Facts {
    Facts(
      StatedNondeductible(0), 0, 0, 0,
      CENTS_PER_DOLLAR * AMY_BASIS.value, 0,
      CENTS_PER_DOLLAR * AMY_PAID.value, 0, 0, 0, 0,
      CENTS_PER_DOLLAR * AMY_PAID.value, 0, 0,
      CENTS_PER_DOLLAR * (AMY_VALUE.value - AMY_PAID.value), 0,
      0, 0, 0, 0,
      0, 0, 0, false, 0, 0, 0, 0, 0, 0, 0, 0
    )
  }

  lemma Example_CharityTakesIncomeFirst(places: nat)
    ensures ValidFacts(Amy())
    ensures Clause_408_d_8_D_QualifiedCharitableDistribution(Amy()) == CENTS_PER_DOLLAR * AMY_QCD.value
    ensures Clause_408_d_2_B_Distributions(Amy()) == AMY_PAID.value - AMY_QCD.value
    ensures Clause_72_e_8_B_Ratio(Amy(), places) == Share(1, 1)
    ensures Clause_408_o_TotalBasis(Amy()) == AMY_BASIS.value
    ensures Clause_408A_d_3_C_Converted(Amy()) == 0
    ensures Amy().repaidToIra == 0 && Amy().repaidToPlan == 0 && Amy().earlierWorksheetBasis == 0
  {
    reveal Amy();
    var amy := Amy();
    assert Clause_408_o_TotalBasis(amy) == AMY_BASIS.value;
    assert Clause_408_d_2_C_Investment(amy) == AMY_BASIS.value;
    assert Clause_408_d_2_ContractValue(amy) == AMY_BASIS.value;
  }

  // With at least as much basis as value, all that comes out is basis.
  lemma AllBasisWhenRatioIsOne(f: Facts, places: nat)
    requires Clause_72_e_8_B_Ratio(f, places) == Share(1, 1)
    requires Clause_408A_d_3_C_Converted(f) == 0 && Clause_408_d_2_B_Distributions(f) > 0
    requires f.repaidToIra == 0 && f.repaidToPlan == 0
    ensures Clause_72_e_2_B_IncomePart(f, places) == 0
    ensures Clause_408_o_4_B_BasisForNextYear(f, places)
         == Pos(Clause_408_o_TotalBasis(f) - Clause_408_d_2_B_Distributions(f))
  {
    WholeShareIsAll(Clause_408_d_2_B_Distributions(f), 1);
    WholeShareIsAll(0, 1);
    ShareIsWithin(0, Share(0, Clause_408_d_2_B_Distributions(f)));
  }

  lemma Example_CharityLeavesBasis(places: nat)
    ensures Clause_72_e_2_B_IncomePart(Amy(), places) == 0
    ensures Clause_408_o_4_B_BasisForNextYear(Amy(), places) == AMY_BASIS_LEFT.value
  {
    Example_CharityTakesIncomeFirst(places);
    AllBasisWhenRatioIsOne(Amy(), places);
  }

  // § 408(d)(8)(G): the published 2025 limit is an increase of the $100,000 and a multiple of $1,000.
  lemma PublishedCharityLimitFollowsTheRule()
    ensures CHARITY_LIMIT_2025.value >= CHARITY_LIMIT_d8A.value
    ensures CHARITY_LIMIT_2025.value % CHARITY_ROUNDING_d8G.value == 0
  {}

  // 26 CFR 1.408A-6 A-10, Example 5: $170,000 leaves a Roth IRA. $10,000 is regular contributions,
  // $60,000 and $20,000 are conversions, and $80,000 is earnings and income.
  const ROTH_PAID := StatuteNumber(170000, "balance in the account, $170,000", IrsSourceIds.CFR_s1_408a_6__qa10_ex5)
  const ROTH_REGULAR := StatuteNumber(10000, "$10,000 of regular contributions", IrsSourceIds.CFR_s1_408a_6__qa10_ex5)
  const ROTH_CONVERTED_TAXED := StatuteNumber(60000, "$60,000 of conversion contributions", IrsSourceIds.CFR_s1_408a_6__qa10_ex5)
  const ROTH_CONVERTED_UNTAXED := StatuteNumber(20000, "$20,000 of conversion contributions", IrsSourceIds.CFR_s1_408a_6__qa10_ex5)
  const ROTH_EARNINGS := StatuteNumber(80000, "the $80,000 allocable to earnings", IrsSourceIds.CFR_s1_408a_6__qa10_ex5)
  // Example 4: of $85,000, nothing is income, because contributions and conversions cover it.
  const ROTH_PAID_4 := StatuteNumber(85000, "distribution of $85,000", IrsSourceIds.CFR_s1_408a_6__qa10_ex4)

  function RothOwner(paid: Dollars): Facts {
    Facts(
      StatedNondeductible(0), 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0,
      0, 0,
      0, 0, 0, 0,
      CENTS_PER_DOLLAR * paid, 0, 0, false, 0, 0, 0,
      CENTS_PER_DOLLAR * ROTH_REGULAR.value, 0,
      CENTS_PER_DOLLAR * (ROTH_CONVERTED_TAXED.value + ROTH_CONVERTED_UNTAXED.value), 0, 0
    )
  }

  lemma Example_RothEarningsComeLast()
    ensures Clause_408A_d_1_TaxableRothDistributions(RothOwner(ROTH_PAID.value)) == ROTH_EARNINGS.value
    ensures Clause_408A_d_1_TaxableRothDistributions(RothOwner(ROTH_PAID_4.value)) == 0
  {}

  // ---------------------------------------------------------------------------
  // What the rules mean together
  // ---------------------------------------------------------------------------

  lemma ShareIsWithin(amount: Dollars, share: Share)
    requires amount >= 0 && 0 <= share.part <= share.whole && share.whole > 0
    ensures 0 <= ShareOf(amount, share) <= amount
  {
    var product := amount * share.part;
    assert product >= 0;
    assert amount * (share.whole - share.part) >= 0;
    assert product <= amount * share.whole;
    RoundRatioNonNeg(product, share.whole);
    RoundRatioMonotone(product, amount * share.whole, share.whole);
    WholeShareIsAll(amount, share.whole);
  }

  lemma QuotientIs(top: int, bottom: int, quotient: int)
    requires bottom > 0
    requires quotient * bottom <= top < quotient * bottom + bottom
    ensures top / bottom == quotient
  {
    var found := top / bottom;
    var rest := top % bottom;
    assert found * bottom + rest == top;
    if found > quotient {
      assert (found - quotient - 1) * bottom >= 0;
      assert found * bottom >= quotient * bottom + bottom;
    } else if found < quotient {
      assert (quotient - found - 1) * bottom >= 0;
      assert quotient * bottom >= found * bottom + bottom;
    }
  }

  lemma WholeShareIsAll(amount: Dollars, whole: int)
    requires whole > 0
    ensures RoundRatio(amount * whole, whole) == amount
  {
    var product := amount * whole;
    var bottom := whole + whole;
    assert amount * bottom == product + product;
    QuotientIs(product + product + whole, bottom, amount);
  }

  lemma RatioIsAShare(f: Facts, places: nat)
    requires ValidFacts(f)
    ensures 0 <= Clause_72_e_8_B_Ratio(f, places).part <= Clause_72_e_8_B_Ratio(f, places).whole
  {
    var investment := Clause_408_d_2_C_Investment(f);
    var value := Clause_408_d_2_ContractValue(f);
    if 0 < value && investment < value {
      RoundIsNotNegative(f.contributedAfterYearEnd);
      RoundIsNotNegative(f.basisFromEarlierYears + f.earlierWorksheetBasis);
      ShareIsWithin(DecimalScale(places), Share(investment, value));
      assert investment * DecimalScale(places) == DecimalScale(places) * investment;
    }
  }

  lemma RoundIsNotNegative(amount: Cents)
    requires amount >= 0
    ensures Clause_RoundToDollars(amount) >= 0
  {
    RoundRatioNonNeg(amount, CENTS_PER_DOLLAR);
  }

  // A person is never taxed on more than came out, and the basis part is never more than that either.
  lemma TaxIsOnWhatCameOut(f: Facts, places: nat)
    requires ValidFacts(f)
    ensures 0 <= Clause_72_e_8_B_BasisInDistributions(f, places) <= Clause_408_d_2_B_Distributions(f)
    ensures 0 <= Clause_72_e_8_B_BasisInConversion(f, places) <= Clause_408A_d_3_C_Converted(f)
    ensures 0 <= Clause_72_e_2_B_IncomePart(f, places) <= Clause_408_d_2_B_Distributions(f)
  {
    RatioIsAShare(f, places);
    RoundIsNotNegative(f.convertedToRoth);
    RoundIsNotNegative(Pos(
      Clause_408_d_3_DistributionsUnderSection72(f) - Clause_408_d_8_D_QualifiedCharitableDistribution(f)
      - Clause_408_d_9_E_HealthSavingsFromIncome(f) - f.convertedToRoth
    ));
    ShareIsWithin(Clause_408_d_2_B_Distributions(f), Clause_72_e_8_B_Ratio(f, places));
    ShareIsWithin(Clause_408A_d_3_C_Converted(f), Clause_72_e_8_B_Ratio(f, places));
  }

  // Every dollar repaid is income or basis, and no dollar is both.
  lemma RepaymentIsIncomeAndBasis(f: Facts, places: nat)
    ensures Clause_72_t_2_H_v_IncomeRepaid(f, places) + Clause_72_t_2_H_v_BasisRepaid(f, places)
         == Min(
              Clause_RoundToDollars(f.repaidToIra) + Clause_RoundToDollars(f.repaidToPlan),
              Clause_408_d_2_B_Distributions(f)
            )
  {}

  // Basis is used once: the basis in what the person kept, and what is carried forward, make line 3.
  lemma BasisIsUsedOnce(f: Facts, places: nat)
    requires Clause_8606_DistributionOrConversion(f)
    requires Clause_72_e_2_B_NontaxablePart(f, places) - Clause_72_t_2_H_v_BasisRepaid(f, places) <= Clause_408_o_TotalBasis(f)
    ensures (Clause_72_e_2_B_NontaxablePart(f, places) - Clause_72_t_2_H_v_BasisRepaid(f, places))
          + Clause_408_o_4_B_BasisForNextYear(f, places)
         == Clause_408_o_TotalBasis(f)
  {}

  // The clean "backdoor": all the IRA money is this year's basis, and all of it is converted.
  lemma CleanConversionIsNotTaxed(f: Facts, places: nat)
    requires ValidFacts(f)
    requires Clause_408_d_2_C_YearEndValue(f) == 0 && Clause_408_d_2_B_Distributions(f) == 0
    requires Clause_408A_d_3_C_Converted(f) == Clause_408_d_2_C_Investment(f)
    ensures Clause_408A_d_3_A_ConversionLessBasis(f, places) == 0
  {}
}
