/*
 * IRC § 24, tax year 2025: the child tax credit, the credit for other dependents and the additional
 * (refundable) child tax credit. Checks Schedule 8812, Form 1040 lines 19 and 28, and that Form 8862
 * is attached when it must be.
 *
 * The amounts are those of 2025 only. The library holds § 24 as Pub. L. 119-21 § 70104 left it, and
 * § 70104(f) applies that text to "taxable years beginning after December 31, 2024". For 2018 to 2024
 * the credit was $2,000, the taxpayer needed no social security number, and the refundable maximum
 * was indexed under a text that is no longer there. After 2025, subsection (i)(2) indexes the $2,200.
 * So no clause takes a year and gives an amount for another one: `Check_IRC_024` reports a violation on
 * a return for any other year.
 *
 * Where two official texts differ, `ConflictRecords()` lists both readings. CONFLICT_ADJUDICATIONS.md
 * has the evidence for each.
 */

include "../../shared/TaxCore.dfy"
include "SourceIds.dfy"

module IRC_024_ChildTaxCredit {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  const REDUCTION_b1 := StatuteNumber(50, "reduced (but not below zero) by $50", IrsSourceIds.USC_s24__b)
  const REDUCTION_STEP_b1 := StatuteNumber(1000, "for each $1,000 (or fraction thereof)", IrsSourceIds.USC_s24__b)
  const AGE_c1 := StatuteNumber(17, "who has not attained age 17", IrsSourceIds.USC_s24__c)
  const EARNED_INCOME_RATE_d1Bi := StatuteNumber(15, "15 percent of so much of the taxpayer’s earned income", IrsSourceIds.USC_s24__d_1_B)
  const CHILDREN_FOR_SS_TAX_d1Bii := StatuteNumber(3, "3 or more qualifying children", IrsSourceIds.USC_s24__d_1_B)
  const SHARE_OF_SE_TAX_d2Aii := StatuteNumber(50, "50 percent of the taxes imposed by section 1401", IrsSourceIds.USC_s24__d_2)
  const SHARE_OF_REPRESENTATIVE_TAX_d2Aiii := StatuteNumber(50, "50 percent of the taxes imposed by section 3211(a)", IrsSourceIds.USC_s24__d_2)

  // Subsection (h) replaces the $1,000 of (a), the $110,000, $75,000 and $55,000 of (b)(2) and the
  // $3,000 of (d)(1)(B)(i).
  const CREDIT_h2 := StatuteNumber(2200, "substituting “$2,200” for “$1,000”", IrsSourceIds.USC_s24__h_2)
  const THRESHOLD_JOINT_h3 := StatuteNumber(400000, "$400,000 in the case of a joint return", IrsSourceIds.USC_s24__h_3)
  const THRESHOLD_OTHER_h3 := StatuteNumber(200000, "$200,000 in any other case", IrsSourceIds.USC_s24__h_3)
  const OTHER_DEPENDENT_h4 := StatuteNumber(500, "increased by $500 for each dependent", IrsSourceIds.USC_s24__h_4)
  const REFUNDABLE_MAX_h5 := StatuteNumber(1400, "shall not exceed $1,400", IrsSourceIds.USC_s24__h_5)
  const EARNED_INCOME_FLOOR_h6 := StatuteNumber(2500, "substituting “$2,500” for “$3,000”", IrsSourceIds.USC_s24__h_6)

  // Subsection (i): the statute prints the rule, and the IRS prints the 2025 result (Rev. Proc. 2024-40,
  // section 2.05, has the same $1,700).
  const LAST_YEAR_BEFORE_i1 := StatuteNumber(2024, "beginning after 2024, the $1,400 amount", IrsSourceIds.USC_s24__i)
  const LAST_YEAR_BEFORE_i2 := StatuteNumber(2025, "beginning after 2025, the $2,200 amount", IrsSourceIds.USC_s24__i)
  const ROUNDING_i3 := StatuteNumber(100, "multiple of $100", IrsSourceIds.USC_s24__i)
  const REFUNDABLE_MAX_2025 := StatuteNumber(1700, "maximum amount of ACTC for each qualifying child is $1,700", IrsSourceIds.CORPUS_irs_1040s8_inst_2025__what_s_new__b02)

  const CENTS_PER_DOLLAR: int := PERCENT

  // ---------------------------------------------------------------------------
  // Places where two official texts differ. The code selects each rule from `.chosen`.
  // ---------------------------------------------------------------------------

  datatype AgeReading = AgeTheChildReached | AgeByTheEndOfTheYear
  const ACTIVE_AGE_RULE: RuleChoice<AgeReading> := RuleChoice(
    id := "24-C1-DIED-BEFORE-17",
    chosen := AgeTheChildReached,
    rejected := AgeByTheEndOfTheYear,
    chosenSource := IrsSourceIds.USC_s24__c,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040s8_inst_2025__credits_for_qualifying_children__b01,
    reason := "Subsection (c)(1) asks for a child who has not attained age 17. A child who died before the 17th birthday never attained it. The instructions ask for a child under age 17 at the end of 2025, and do not speak of a child who died; by the year of birth alone such a child counts as 17. The nearest rule is 26 CFR 1.151-1(c)(2), on the age of 65: a spouse who dies before attaining that age does not have it, even though the spouse would have attained it before the close of the year. No authority on section 24 itself was found. Open for a tax professional."
  )

  datatype HousingDeduction = AddNoDeduction | AddHousingDeduction
  const ACTIVE_HOUSING_RULE: RuleChoice<HousingDeduction> := RuleChoice(
    id := "24-B1-HOUSING-DEDUCTION",
    chosen := AddNoDeduction,
    rejected := AddHousingDeduction,
    chosenSource := IrsSourceIds.USC_s24__b,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b01,
    reason := "Subsection (b)(1) adds back any amount excluded from gross income under section 911. The foreign housing deduction is not excluded: section 911(c)(4)(A) makes it a deduction in computing adjusted gross income. Line 2b adds it back (Form 2555 line 50). 25A-D2-HOUSING-DEDUCTION and 36B-D2-HOUSING-DEDUCTION are the same question on the same words. Open for a tax professional."
  )

  datatype AddedBack = AmountExcluded | AmountExcludedLessDeniedDeductions
  const ACTIVE_ADD_BACK_RULE: RuleChoice<AddedBack> := RuleChoice(
    id := "24-B1-DENIED-DEDUCTIONS",
    chosen := AmountExcluded,
    rejected := AmountExcludedLessDeniedDeductions,
    chosenSource := IrsSourceIds.USC_s24__b,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b01,
    reason := "Subsection (b)(1) adds any amount excluded from gross income under section 911, 931 or 933. Line 2b adds Form 2555 line 45, which is that amount (line 43) less the deductions that section 911(d)(6) denies because they belong to it (line 44). Congress writes that subtraction when it means it, and limits it: section 911(f)(1) reduces the amount excluded by those deductions for purposes of this paragraph, and section 1411(d) does the same for its own tax. 25A-D2-DENIED-DEDUCTIONS and 36B-D2-DENIED-DEDUCTIONS are the same question on the same words. Open for a tax professional."
  )

  datatype DependentNumber = NoNumberNeeded | NumberByTheDueDate
  const ACTIVE_DEPENDENT_NUMBER_RULE: RuleChoice<DependentNumber> := RuleChoice(
    id := "24-H4-DEPENDENT-NUMBER",
    chosen := NoNumberNeeded,
    rejected := NumberByTheDueDate,
    chosenSource := IrsSourceIds.USC_s24__h_4,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040s8_inst_2025__credits_for_qualifying_children__b02,
    reason := "Subsection (h)(4)(A) gives $500 for each dependent as defined in section 152, and neither section asks for the dependent's number. Subsection (e)(1) asks for it only for a qualifying child, who is under 17 by (c)(1). The instructions ask for a number, issued by the due date, for every dependent. The House bill of 2017 asked for it, and the conference agreement did not take that over. The Joint Committee wrote later that Congress meant it and that a technical correction may be necessary. None was made, also not when Congress amended (h) in 2025. Open for a tax professional."
  )

  datatype BornAndDied = NumberStillNeeded | CertificateInstead
  const ACTIVE_BORN_AND_DIED_RULE: RuleChoice<BornAndDied> := RuleChoice(
    id := "24-H7-BORN-AND-DIED",
    chosen := NumberStillNeeded,
    rejected := CertificateInstead,
    chosenSource := IrsSourceIds.USC_s24__h_7,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040s8_inst_2025__taxpayer_identification_number__b02,
    reason := "Subsection (h)(7)(A)(ii) allows no credit for a child without the child's social security number, and has no exception. The instructions let a birth or death certificate stand in for the number of a child who was born and died in the year. The National Taxpayer Advocate calls that an administrative exception and does not find the authority for it. Open for a tax professional."
  )

  datatype RefundableAmount = ChildrenOnly | OtherDependentsToo
  const ACTIVE_REFUNDABLE_RULE: RuleChoice<RefundableAmount> := RuleChoice(
    id := "24-H5-OTHER-DEPENDENTS",
    chosen := ChildrenOnly,
    rejected := OtherDependentsToo,
    chosenSource := IrsSourceIds.USC_s24__h_5,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b03,
    reason := "Subsection (h)(5) figures the amount of (d)(1)(A) without regard to paragraph (4), the $500 for other dependents. So the whole reduction for income falls on the credit for the children before the refundable part is figured. Line 16a starts from line 12, which has the $500 in it, so on the form the $500 takes the reduction first. For 2021 the statute used the same words in subsection (i)(1)(B), and lines 14a and 14b of the 2021 schedule gave them this reading: the $500 credits stay whole, and the reduction comes off the rest. They differ only with other dependents, income over the threshold and almost no tax. Open for a tax professional."
  )

  datatype SuchSubsection = ParagraphOneA | AllOfSubsectionD
  const ACTIVE_SUCH_SUBSECTION_RULE: RuleChoice<SuchSubsection> := RuleChoice(
    id := "24-H5-SUCH-SUBSECTION",
    chosen := ParagraphOneA,
    rejected := AllOfSubsectionD,
    chosenSource := IrsSourceIds.USC_s24__h_5,
    rejectedSource := IrsSourceIds.USC_s24__h_5,
    reason := "Subsection (h)(5) says that such subsection shall be applied without regard to paragraph (4). The subsection just named is (d)(1)(A). The words can also mean all of subsection (d); then the $500 does not use up tax in (d)(1)(B) either, and the refund is less on many ordinary returns with a child and another dependent. The nearest words before it and Schedule 8812, since 2018, support the first reading. Open for a tax professional."
  )

  datatype ChildrenCounted = QualifyingChildrenOfC | ChildrenWithTheCredit
  const ACTIVE_THREE_CHILDREN_RULE: RuleChoice<ChildrenCounted> := RuleChoice(
    id := "24-D1B-THREE-CHILDREN",
    chosen := QualifyingChildrenOfC,
    rejected := ChildrenWithTheCredit,
    chosenSource := IrsSourceIds.USC_s24__d_1_B,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b03,
    reason := "Subsection (d)(1)(B)(ii) asks for 3 or more qualifying children, a term that (c) defines by age and citizenship. A child without a social security number is still one: (h)(7) allows no credit with respect to such a qualifying child. The form asks whether line 16b is $5,100 or more, so it counts only children with the number. For the form: (h)(4)(C) treats such a child as a dependent to whom (h)(4)(A) applies, and (A) is about dependents other than a qualifying child. It does so for the $500 only. Open for a tax professional."
  )

  datatype ForeignIncomeBar = ElectsToExclude | FilesForm2555
  const ACTIVE_FOREIGN_BAR_RULE: RuleChoice<ForeignIncomeBar> := RuleChoice(
    id := "24-D3-FORM-2555",
    chosen := ElectsToExclude,
    rejected := FilesForm2555,
    chosenSource := IrsSourceIds.USC_s24__d_3,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040s8_inst_2025__part_ii_a_additional_child_tax_credit__b01,
    reason := "Subsection (d)(3) takes the refundable part from a taxpayer who elects to exclude any amount from gross income under section 911. The form and its instructions take it from everyone who files Form 2555. A self-employed person who claims only the foreign housing deduction files that form and excludes nothing. Section 32(c)(1)(C) shows the wider words, a person who claims the benefits of section 911, and section 24 does not use them."
  )

  datatype SamoaCredit = CreditUnlessPlanApproved | NoRefundAndNo500
  const ACTIVE_SAMOA_RULE: RuleChoice<SamoaCredit> := RuleChoice(
    id := "24-K3-AMERICAN-SAMOA",
    chosen := CreditUnlessPlanApproved,
    rejected := NoRefundAndNo500,
    chosenSource := IrsSourceIds.USC_s24__k_3_C,
    rejectedSource := "IRS web page, Bona fide residents of American Samoa: Tax credits",
    reason := "Subsection (k)(3)(C) takes the credit from a person who is eligible for a payment under American Samoa's own approved plan. With no approved plan for the year, a bona fide resident has the credit under rules similar to those for Puerto Rico. The IRS page says that a resident generally cannot claim the additional child tax credit or the credit for other dependents on Form 1040. It has no section on the $2,200 credit, and names no year and no plan. Schedule 8812 and its instructions do not speak of it. Whether a plan was approved for 2025 was not found, so it is a fact here."
  )

  function RecordOf<T>(
    rule: RuleChoice<T>,
    kind: string,
    summary: string,
    chosen: string,
    rejected: string,
    chosenStatement: string,
    rejectedStatement: string,
    whenScope: string
  ): RuleConflictRecord {
    RuleConflictRecord(
      rule.id,
      "IRC_024_ChildTaxCredit",
      kind,
      summary,
      chosen,
      rejected,
      chosenStatement,
      rejectedStatement,
      rule.chosenSource,
      rule.rejectedSource,
      whenScope,
      rule.reason
    )
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RecordOf(
        ACTIVE_AGE_RULE,
        "partial_conflict",
        "Whether a child who died before turning 17 qualifies for the Child Tax Credit",
        "AgeTheChildReached",
        "AgeByTheEndOfTheYear",
        "A child who died before their 17th birthday never 'attained age 17' and still qualifies.",
        "Schedule 8812 instructions ask whether the child was under age 17 at the end of 2025, counting a 2008-born child as 17 by birth year.",
        "A child born in 2008 who died in 2025 before their 17th birthday."
      ),
      RecordOf(
        ACTIVE_HOUSING_RULE,
        "partial_conflict",
        "Whether the foreign housing deduction counts in modified AGI for the Child Tax Credit",
        "AddNoDeduction",
        "AddHousingDeduction",
        "Adds back only amounts excluded from gross income under § 911 — not the foreign housing deduction.",
        "Schedule 8812 line 2b also adds back Form 2555 line 50 (the § 911(c)(4)(A) foreign housing deduction).",
        "A filer claiming the foreign housing deduction with income near the phaseout threshold."
      ),
      RecordOf(
        ACTIVE_ADD_BACK_RULE,
        "partial_conflict",
        "Whether the § 911 add-back uses gross excluded income or nets out denied deductions",
        "AmountExcluded",
        "AmountExcludedLessDeniedDeductions",
        "Adds back gross excluded income (Form 2555 line 43) without subtracting § 911(d)(6) denied deductions.",
        "Schedule 8812 line 2b adds Form 2555 line 45, which subtracts § 911(d)(6) denied deductions (line 44).",
        "Excluded foreign income with allocable denied deductions and income near the phaseout threshold."
      ),
      RecordOf(
        ACTIVE_DEPENDENT_NUMBER_RULE,
        "partial_conflict",
        "Whether the $500 Credit for Other Dependents requires a TIN issued by the due date",
        "NoNumberNeeded",
        "NumberByTheDueDate",
        "Requires a timely TIN only for qualifying children under 17, not for $500 other dependents.",
        "Schedule 8812 instructions require a TIN issued by the due date for every dependent.",
        "A dependent age 17 or older, or a qualifying relative, with no TIN or a TIN issued after the due date."
      ),
      RecordOf(
        ACTIVE_BORN_AND_DIED_RULE,
        "partial_conflict",
        "Whether a birth/death certificate can replace an SSN for a child born and died in 2025",
        "NumberStillNeeded",
        "CertificateInstead",
        "Allows no Child Tax Credit without a work-valid SSN — no statutory exception exists.",
        "Schedule 8812 instructions accept a birth or death certificate for a child born and died during the year.",
        "A child who was born and died in 2025 without a Social Security number."
      ),
      RecordOf(
        ACTIVE_REFUNDABLE_RULE,
        "partial_conflict",
        "Whether income phaseout reduces the $2,200 child credit or $500 other-dependent credit first",
        "ChildrenOnly",
        "OtherDependentsToo",
        "Figures the refundable child credit without the $500 credits, so phaseout hits the child credit first.",
        "Schedule 8812 line 16a starts from line 12 (including the $500 credits), so the $500 credits absorb the phaseout first.",
        "A child and another dependent, income over the threshold, and less tax than the $500 credits."
      ),
      RecordOf(
        ACTIVE_SUCH_SUBSECTION_RULE,
        "ambiguity",
        "Whether 'such subsection' in § 24(h)(5) means only (d)(1)(A) or all of subsection (d)",
        "ParagraphOneA",
        "AllOfSubsectionD",
        "Applies 'without regard to paragraph (4)' only to § 24(d)(1)(A), keeping the $500 credit inside tax-used calculations.",
        "Applies 'without regard to paragraph (4)' to all of § 24(d), reducing refundable credits on returns with both a child and another dependent.",
        "A child and another dependent when tax is less than the combined credits."
      ),
      RecordOf(
        ACTIVE_THREE_CHILDREN_RULE,
        "partial_conflict",
        "Whether a child without an SSN counts toward the 3-child refundable credit formula",
        "QualifyingChildrenOfC",
        "ChildrenWithTheCredit",
        "Counts all § 24(c) qualifying children under 17, even if one lacks a work-valid SSN.",
        "Schedule 8812 checks whether line 16b is $5,100 or more, counting only children with a work-valid SSN.",
        "Three or more children under 17 where at least one lacks a work-valid SSN."
      ),
      RecordOf(
        ACTIVE_FOREIGN_BAR_RULE,
        "partial_conflict",
        "Whether filing Form 2555 for only the housing deduction bars the refundable child credit",
        "ElectsToExclude",
        "FilesForm2555",
        "Bars the refundable credit only if the taxpayer elects to exclude income under § 911.",
        "Schedule 8812 instructions bar anyone who files Form 2555, even when claiming only the housing deduction.",
        "A self-employed filer who claims only the foreign housing deduction on Form 2555 and excludes no income."
      ),
      RecordOf(
        ACTIVE_SAMOA_RULE,
        "partial_conflict",
        "Whether bona fide residents of American Samoa can claim the Child Tax Credit on Form 1040",
        "CreditUnlessPlanApproved",
        "NoRefundAndNo500",
        "Allows the credit under Puerto Rico-like rules when American Samoa has no approved territory plan for 2025.",
        "IRS web guidance says American Samoa residents generally cannot claim the refundable or $500 credit on Form 1040.",
        "A bona fide resident of American Samoa in a tax year without an approved territory payment plan."
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and the return
  // ---------------------------------------------------------------------------

  // When a taxpayer identification number was issued, against the due date of the return with
  // extensions. (e) accepts the due date itself, and (h)(7)(B)(ii) does not. A number applied for by the
  // due date counts as issued by it (Schedule 8812 instructions).
  datatype Issued = BeforeDueDate | OnDueDate | AfterDueDate

  // `validForWork`: a social security number issued to a citizen, or to a person allowed to work,
  // (h)(7)(B)(i). An ITIN, an ATIN and a card "Not Valid for Employment" are not.
  datatype IdNumber = NoNumber | IdNumber(validForWork: bool, issued: Issued)

  // What § 152 makes of the person: decided by § 152 (IRC_152_DependentEligibility), with a release on
  // Form 8332 already applied. A person who is neither is not on the list.
  datatype DependentIs = QualifyingChildUnder152c | QualifyingRelativeUnder152d

  datatype Date = Date(year: int, month: int, day: int)
  datatype Life = Living | DiedOn(date: Date)

  datatype Dependent = Dependent(
    status: DependentIs,
    born: Date,
    life: Life,
    citizenNationalOrResident: bool,  // of the United States
    adoptedByCitizen: bool,           // an adopted child of a U.S. citizen or national, in the household all year, § 152(b)(3)(B)
    number: IdNumber
  )

  // Where the filer lived, for subsection (k).
  datatype Residence =
    | NoPossession
    | PuertoRico
    | AmericanSamoa(eligibleUnderApprovedPlan: bool)

  // The income that §§ 911, 931 and 933 exclude (IRC_911_ForeignEarnedIncome has the first), and the
  // deductions that they deny because they belong to it.
  datatype ExcludedIncome = ExcludedIncome(
    under911: Dollars,           // Form 2555 line 43, before the denied deductions, as the next two
    housingDeduction: Dollars,   // Form 2555 line 50, § 911(c)(4)
    under931: Dollars,
    under933: Dollars,
    deductionsDenied: Dollars    // §§ 911(d)(6), 931(b)(1) and 933(1)
  )

  // The other credits against the tax, by their lines on Schedule 3. Each has its own section.
  datatype OtherCredits = OtherCredits(
    foreignTax: Dollars,              // line 1, § 27
    dependentCare: Dollars,           // line 2, § 21
    education: Dollars,               // line 3, § 25A
    retirementSavings: Dollars,       // line 4, § 25B
    cleanEnergy: Dollars,             // line 5a, § 25D
    homeImprovement: Dollars,         // line 5b, § 25C
    adoption: Dollars,                // line 6c, § 23
    elderlyOrDisabled: Dollars,       // line 6d, § 22
    cleanVehicle: Dollars,            // line 6f, § 30D
    mortgageInterest: Dollars,        // line 6g, § 25
    firstTimeHomebuyer: Dollars,      // line 6h, § 1400C
    partnerAudit: Dollars,            // line 6l, Form 8978: can be below 0
    previouslyOwnedVehicle: Dollars   // line 6m, § 25E
  )

  // Earned income "within the meaning of section 32", by the lines of the Earned Income Worksheet.
  datatype EarnedIncome = EarnedIncome(
    employeePay: Dollars,                  // line 1a
    combatPayExcluded: Dollars,            // line 1b, § 112
    selfEmploymentIncome: Dollars,         // lines 2a, 2b and 2e: can be a loss
    selfEmploymentTaxDeduction: Dollars    // line 5, § 164(f)
  )

  // The taxes that (d)(2) counts. The withheld amounts are in cents, as the wage statements print them.
  datatype PayrollTaxes = PayrollTaxes(
    withheldFromWages: Cents,              // Forms W-2 boxes 4 and 6, and Puerto Rico Forms 499R-2, §§ 3101 and 3201(a)
    railroadTierOne: Cents,                // Form W-2 box 14, § 3201(a)
    additionalMedicareOnWages: Dollars,    // Form 8959 line 7, § 3101(b)(2)
    additionalMedicareOnRailroadPay: Dollars, // Form 8959 line 17, an employee's part
    additionalMedicareWithheld: Dollars,   // Form 8959 line 22: already in the withheld amounts
    uncollectedOnTipsAndWages: Dollars,    // Schedule 2 lines 5, 6 and 13
    halfOfSelfEmploymentTax: Dollars,      // Schedule 1 line 15: half of § 1401(a) and (b)(1)
    additionalMedicareOnSelfEmployment: Dollars, // Form 8959 line 13, § 1401(b)(2)
    representativeTierOne: Cents,          // Form CT-2 lines 1 and 2, § 3211(a)
    additionalMedicareOfRepresentative: Dollars, // Form 8959 line 17, an employee representative's part
    specialRefund: Dollars                 // Schedule 3 line 11, § 6413(c)
  )

  datatype Facts = Facts(
    taxYear: int,
    filingStatus: FilingStatus,
    filerNumbers: seq<IdNumber>,          // the taxpayer, and the spouse on a joint return
    fullTaxYear: bool,                    // 12 months, or closed by the death of the taxpayer
    barredByEarlierClaim: bool,           // in the disallowance period of (g)(1)(B)
    deniedBefore: bool,                   // (g)(2), and not allowed again since with Form 8862
    creditInMirrorCodePossession: bool,   // the credit is allowable against Guam's, the Virgin Islands' or the Northern Marianas' tax
    residence: Residence,
    dependents: seq<Dependent>,
    agi: Dollars,                         // § 62, Form 1040 line 11a (IRC_062_Adjustments)
    excluded: ExcludedIncome,
    filesForm2555: bool,
    electsToExcludeForeignIncome: bool,   // § 911(a), either paragraph
    taxBeforeCredits: Dollars,            // § 26(a), Form 1040 line 18 (IRC_001j_RateSchedule and IRC_055_AMT have parts of it)
    otherCredits: OtherCredits,
    earned: EarnedIncome,
    payrollTaxes: PayrollTaxes,
    earnedIncomeCredit: Dollars           // § 32, Form 1040 line 27a
  )

  predicate ValidFacts(f: Facts) {
    && Clause_24_i_YearOfTheseAmounts(f.taxYear)
    && |f.filerNumbers| == (if f.filingStatus == MFJ then 1 + 1 else 1)
    && f.excluded.under911 >= 0 && f.excluded.housingDeduction >= 0
    && f.excluded.under931 >= 0 && f.excluded.under933 >= 0 && f.excluded.deductionsDenied >= 0
    && (f.electsToExcludeForeignIncome || f.excluded.under911 > 0 || f.excluded.housingDeduction > 0 ==> f.filesForm2555)
    && (f.excluded.under911 > 0 ==> f.electsToExcludeForeignIncome)
    && f.taxBeforeCredits >= 0
    && (forall i :: 0 <= i < |f.dependents| && f.dependents[i].life.DiedOn? ==> !Before(f.dependents[i].life.date, f.dependents[i].born))
    && f.earned.employeePay >= 0 && f.earned.combatPayExcluded >= 0 && f.earned.selfEmploymentTaxDeduction >= 0
    && f.payrollTaxes.withheldFromWages >= 0 && f.payrollTaxes.railroadTierOne >= 0
    && f.payrollTaxes.additionalMedicareOnWages >= 0 && f.payrollTaxes.additionalMedicareOnRailroadPay >= 0
    && f.payrollTaxes.additionalMedicareWithheld >= 0 && f.payrollTaxes.additionalMedicareOnSelfEmployment >= 0
    && f.payrollTaxes.additionalMedicareOfRepresentative >= 0
    && f.payrollTaxes.uncollectedOnTipsAndWages >= 0 && f.payrollTaxes.halfOfSelfEmploymentTax >= 0
    && f.payrollTaxes.representativeTierOne >= 0 && f.payrollTaxes.specialRefund >= 0
    && f.earnedIncomeCredit >= 0
  }

  // Lines 21 to 26. The form skips the part when it cannot change line 27.
  datatype PartIIB =
    | Skipped
    | Completed(line21: Dollars, line22: Dollars, line23: Dollars, line24: Dollars, line25: Dollars, line26: Dollars)

  // Lines 16a to 27. The form stops before line 17 when nothing can be refunded.
  datatype PartIIA =
    | NotOpened
    | Opened(
        line16a: Dollars, line16b: Dollars, line17: Dollars, line18a: Dollars, line18b: Dollars,
        line20: Dollars, partIIB: PartIIB, line27: Dollars)

  datatype Schedule8812 =
    | NotFiled
    | Filed(
        line3: Dollars, line4: int, line5: Dollars, line6: int, line7: Dollars, line8: Dollars,
        line9: Dollars, line10: Dollars, line11: Dollars, line12: Dollars, line13: Dollars,
        line14: Dollars, partIIA: PartIIA)

  // Credit Limit Worksheet B prints on no form. Its line 14 is the amount that Forms 5695, 8396, 8839
  // and 8859 leave for this credit when they figure their own limits.
  datatype WorksheetB = NotFigured | Figured(line14: Dollars)

  datatype ReturnSnapshot = ReturnSnapshot(
    schedule8812: Schedule8812,
    worksheetB: WorksheetB,
    form1040Line19: Dollars,
    form1040Line28: Dollars,
    form8862Attached: bool
  )

  // ---------------------------------------------------------------------------
  // The year, and who can have the credit
  // ---------------------------------------------------------------------------

  // § 24(i)(1) and (2): the $1,400 is indexed in a year "beginning after 2024", and the $2,200 in a year
  // "beginning after 2025". The amounts above are true for the one year between.
  predicate Clause_24_i_YearOfTheseAmounts(taxYear: int) {
    LAST_YEAR_BEFORE_i1.value < taxYear <= LAST_YEAR_BEFORE_i2.value
  }

  // § 24(e)(1) and (2): a number "issued on or before the due date".
  predicate NumberInTime(n: IdNumber) {
    n.IdNumber? && n.issued != AfterDueDate
  }

  // § 24(h)(7)(B): a social security number issued to a citizen or a person allowed to work, "before
  // the due date for such return".
  predicate Clause_24_h_7_B_SocialSecurityNumber(n: IdNumber) {
    n.IdNumber? && n.validForWork && n.issued == BeforeDueDate
  }

  // § 24(e)(2): "No credit shall be allowed under this section if the taxpayer identification number of
  // the taxpayer was issued after the due date". On a joint return each spouse is a taxpayer. The $500
  // for other dependents is a credit under this section too.
  predicate Clause_24_e_2_FilerNumbers(f: Facts) {
    forall i :: 0 <= i < |f.filerNumbers| ==> NumberInTime(f.filerNumbers[i])
  }

  // § 24(h)(7)(A)(i): "the taxpayer's social security number (or, in the case of a joint return, the
  // social security number of at least 1 spouse)".
  predicate Clause_24_h_7_A_i_FilerSocialSecurityNumber(f: Facts) {
    exists i :: 0 <= i < |f.filerNumbers| && Clause_24_h_7_B_SocialSecurityNumber(f.filerNumbers[i])
  }

  // § 24(k)(1)(B) and (k)(3)(C)(i): no credit here for a person who has it from a possession.
  predicate Clause_24_k_NoCreditFromPossession(f: Facts) {
    && !f.creditInMirrorCodePossession
    && (f.residence.AmericanSamoa? ==> !f.residence.eligibleUnderApprovedPlan)
  }

  // The IRS page on American Samoa, which 24-K3-AMERICAN-SAMOA does not follow.
  predicate BarredByTheSamoaPage(f: Facts) {
    f.residence.AmericanSamoa? && ACTIVE_SAMOA_RULE.chosen == NoRefundAndNo500
  }

  // § 24(e)(2), (f), (g)(1) and (k): the conditions on the filer, for every credit of the section.
  predicate Clause_24_FilerCanHaveTheCredit(f: Facts) {
    Clause_24_e_2_FilerNumbers(f) && f.fullTaxYear && !f.barredByEarlierClaim && Clause_24_k_NoCreditFromPossession(f)
  }

  // ---------------------------------------------------------------------------
  // The dependents
  // ---------------------------------------------------------------------------

  // § 24(c)(2) and (h)(4)(B), the same words: no person who would not be a dependent if § 152(b)(3)(A)
  // stopped at "resident of the United States", so no resident of Canada or Mexico. § 152(b)(3)(B)
  // still lets in the adopted child of a citizen.
  predicate Clause_24_c_2_CitizenOrResident(d: Dependent) {
    d.citizenNationalOrResident || d.adoptedByCitizen
  }

  predicate Before(a: Date, b: Date) {
    a.year < b.year || (a.year == b.year && (a.month < b.month || (a.month == b.month && a.day < b.day)))
  }

  // § 24(c)(1): "has not attained age 17". A child attains an age on the birthday, also on January 1
  // (Rev. Rul. 2003-72). A child who died before that birthday did not attain it.
  predicate Clause_24_c_1_Attained17(d: Dependent, taxYear: int) {
    var birthday := Date(d.born.year + AGE_c1.value, d.born.month, d.born.day);
    && birthday.year <= taxYear
    && match ACTIVE_AGE_RULE.chosen
       case AgeTheChildReached => d.life.Living? || !Before(d.life.date, birthday)
       case AgeByTheEndOfTheYear => true
  }

  // § 24(c): a qualifying child under § 152(c) "who has not attained age 17".
  predicate Clause_24_c_QualifyingChild(d: Dependent, taxYear: int) {
    d.status.QualifyingChildUnder152c? && !Clause_24_c_1_Attained17(d, taxYear) && Clause_24_c_2_CitizenOrResident(d)
  }

  // § 24(h)(7)(A)(ii): "the social security number of such qualifying child".
  predicate Clause_24_h_7_A_ii_ChildNumber(d: Dependent, taxYear: int) {
    || Clause_24_h_7_B_SocialSecurityNumber(d.number)
    || (ACTIVE_BORN_AND_DIED_RULE.chosen == CertificateInstead
        && d.number.NoNumber? && d.born.year == taxYear && d.life.DiedOn? && d.life.date.year == taxYear)
  }

  datatype CreditFor = ChildCredit | OtherDependentCredit | NoCredit

  // § 24(h)(4): $500 for "each dependent of the taxpayer (as defined in section 152) other than a
  // qualifying child described in subsection (c)", and, by (C), for a qualifying child to whom (7)
  // allows no credit. (e)(1) asks for a number in time for a qualifying child, also for the $500.
  function Clause_24_h_4_CreditFor(f: Facts, d: Dependent): CreditFor {
    if !Clause_24_FilerCanHaveTheCredit(f) || !Clause_24_c_2_CitizenOrResident(d) then NoCredit
    else if Clause_24_c_QualifyingChild(d, f.taxYear) then
      if Clause_24_h_7_A_i_FilerSocialSecurityNumber(f) && Clause_24_h_7_A_ii_ChildNumber(d, f.taxYear) then ChildCredit
      else if NumberInTime(d.number) && !BarredByTheSamoaPage(f) then OtherDependentCredit
      else NoCredit
    else if BarredByTheSamoaPage(f) then NoCredit
    else match ACTIVE_DEPENDENT_NUMBER_RULE.chosen
      case NoNumberNeeded => OtherDependentCredit
      case NumberByTheDueDate => if NumberInTime(d.number) then OtherDependentCredit else NoCredit
  }

  function CountOf(f: Facts, credit: CreditFor, ds: seq<Dependent>): nat {
    if |ds| == 0 then 0
    else (if Clause_24_h_4_CreditFor(f, ds[0]) == credit then 1 else 0) + CountOf(f, credit, ds[1..])
  }

  function ChildrenWithCredit(f: Facts): nat { CountOf(f, ChildCredit, f.dependents) }
  function OtherDependentsWithCredit(f: Facts): nat { CountOf(f, OtherDependentCredit, f.dependents) }

  function QualifyingChildren(ds: seq<Dependent>, taxYear: int): nat {
    if |ds| == 0 then 0
    else (if Clause_24_c_QualifyingChild(ds[0], taxYear) then 1 else 0) + QualifyingChildren(ds[1..], taxYear)
  }

  // ---------------------------------------------------------------------------
  // The credit, less the reduction for income (lines 1 to 12)
  // ---------------------------------------------------------------------------

  // § 24(b)(1): "adjusted gross income increased by any amount excluded from gross income under section
  // 911, 931, or 933" (line 3).
  function Clause_24_b_1_ModifiedAgi(f: Facts): Dollars {
    f.agi + f.excluded.under911 + f.excluded.under931 + f.excluded.under933
    - (match ACTIVE_ADD_BACK_RULE.chosen
       case AmountExcluded => 0
       case AmountExcludedLessDeniedDeductions => f.excluded.deductionsDenied)
    + (match ACTIVE_HOUSING_RULE.chosen
       case AddNoDeduction => 0
       case AddHousingDeduction => f.excluded.housingDeduction)
  }

  // § 24(a) with (h)(2): $2,200 for each qualifying child (line 5).
  function Clause_24_h_2_ChildCredit(f: Facts): Dollars {
    ChildrenWithCredit(f) * CREDIT_h2.value
  }

  // § 24(h)(4)(A): "increased by $500 for each dependent" (line 7).
  function Clause_24_h_4_OtherDependentCredit(f: Facts): Dollars {
    OtherDependentsWithCredit(f) * OTHER_DEPENDENT_h4.value
  }

  // § 24(h)(3): "In lieu of the amount determined under subsection (b)(2)" (line 9).
  function Clause_24_h_3_Threshold(f: Facts): Dollars {
    if f.filingStatus == MFJ then THRESHOLD_JOINT_h3.value else THRESHOLD_OTHER_h3.value
  }

  // § 24(b)(1): the steps of "$1,000 (or fraction thereof)" over the threshold.
  function StepsOverThreshold(f: Facts): nat {
    CeilDiv(Pos(Clause_24_b_1_ModifiedAgi(f) - Clause_24_h_3_Threshold(f)), REDUCTION_STEP_b1.value)
  }

  // § 24(b)(1): "reduced (but not below zero) by $50 for each $1,000" (line 11).
  function Clause_24_b_1_Reduction(f: Facts): Dollars {
    StepsOverThreshold(f) * REDUCTION_b1.value
  }

  // Line 12. (h)(4) adds the $500 to "the credit determined under subsection (a)", so the reduction
  // takes from both.
  function Clause_24_b_1_CreditAfterReduction(f: Facts): Dollars {
    Pos(Clause_24_h_2_ChildCredit(f) + Clause_24_h_4_OtherDependentCredit(f) - Clause_24_b_1_Reduction(f))
  }

  // The same, "without regard to paragraph (4)", for (h)(5).
  function ChildCreditAfterReduction(f: Facts): Dollars {
    Pos(Clause_24_h_2_ChildCredit(f) - Clause_24_b_1_Reduction(f))
  }

  // ---------------------------------------------------------------------------
  // The refundable part (lines 16b to 27)
  // ---------------------------------------------------------------------------

  // § 24(h)(5) with (i)(1): at most $1,700 with respect to any qualifying child (line 16b).
  function Clause_24_h_5_Maximum(f: Facts): Dollars {
    ChildrenWithCredit(f) * REFUNDABLE_MAX_2025.value
  }

  // § 24(d)(1)(A) with (h)(5): the credit with no limit based on tax, up to the maximum. The reading is an
  // argument, so that the sweep can figure the form's amount too.
  function Clause_24_d_1_A_CreditWithoutTaxLimit(f: Facts, reading: RefundableAmount): Dollars {
    match reading
    case ChildrenOnly => Min(ChildCreditAfterReduction(f), Clause_24_h_5_Maximum(f))
    case OtherDependentsToo => Min(Clause_24_b_1_CreditAfterReduction(f), Clause_24_h_5_Maximum(f))
  }

  // § 24(d)(1)(B)(i): earned income "which is taken into account in computing taxable income"; the text
  // after (B) adds the combat pay that § 112 excludes (line 18a).
  function Clause_24_d_1_EarnedIncome(f: Facts): Dollars {
    var line3 := f.earned.employeePay + f.earned.combatPayExcluded + f.earned.selfEmploymentIncome;
    Pos(line3 - f.earned.selfEmploymentTaxDeduction)
  }

  // § 24(d)(1)(B)(i) with (h)(6): 15 percent of what exceeds $2,500 (line 20).
  function Clause_24_d_1_B_i_EarnedIncomePart(f: Facts): Dollars {
    RoundRatio(
      EARNED_INCOME_RATE_d1Bi.value * Pos(Clause_24_d_1_EarnedIncome(f) - EARNED_INCOME_FLOOR_h6.value),
      PERCENT)
  }

  // § 24(d)(2)(A)(i), and the parts of (ii) and (iii) that the wage statements and Form 8959 hold (line
  // 21), rounded once to a whole dollar. The Additional Medicare Tax withheld is in the withheld amounts,
  // and the tax imposed replaces it.
  function Clause_24_d_2_A_Line21(p: PayrollTaxes): Dollars {
    var employee :=
      p.withheldFromWages + p.railroadTierOne
      + CENTS_PER_DOLLAR * (p.additionalMedicareOnWages + p.additionalMedicareOnRailroadPay - p.additionalMedicareWithheld);
    var selfEmployed := CENTS_PER_DOLLAR * p.additionalMedicareOnSelfEmployment;
    var representative := p.representativeTierOne + CENTS_PER_DOLLAR * p.additionalMedicareOfRepresentative;
    RoundRatio(
      PERCENT * employee
      + SHARE_OF_SE_TAX_d2Aii.value * selfEmployed
      + SHARE_OF_REPRESENTATIVE_TAX_d2Aiii.value * representative,
      PERCENT * CENTS_PER_DOLLAR)
  }

  // § 24(d)(2)(A)(i) and (ii): the taxes that no employer withheld, and half of the self-employment tax
  // (line 22). (C) is left out: see OutOfScopeSubdivisions.
  function Clause_24_d_2_A_Line22(p: PayrollTaxes): Dollars {
    p.halfOfSelfEmploymentTax + p.uncollectedOnTipsAndWages
  }

  // § 24(d)(2)(B): the taxes do not include what "the taxpayer is entitled to a special refund of".
  // The form takes it off on line 24, with the earned income credit.
  function Clause_24_d_2_B_SocialSecurityTaxes(p: PayrollTaxes): Dollars {
    Clause_24_d_2_A_Line21(p) + Clause_24_d_2_A_Line22(p) - p.specialRefund
  }

  // § 24(d)(1)(B)(ii): "a taxpayer with 3 or more qualifying children"; (k)(2)(B)(ii): a bona fide
  // resident of Puerto Rico "without regard to" that phrase; (k)(3)(C)(ii)(II): "similar" rules for
  // American Samoa.
  predicate Clause_24_d_1_B_ii_CanUseSocialSecurityTaxes(f: Facts) {
    var children := match ACTIVE_THREE_CHILDREN_RULE.chosen
      case QualifyingChildrenOfC => QualifyingChildren(f.dependents, f.taxYear)
      case ChildrenWithTheCredit => ChildrenWithCredit(f);
    children >= CHILDREN_FOR_SS_TAX_d1Bii.value || !f.residence.NoPossession?
  }

  // § 24(d)(1)(B)(ii): the social security taxes over the earned income credit (line 25).
  function Clause_24_d_1_B_ii_SocialSecurityPart(f: Facts): Dollars {
    Pos(Clause_24_d_2_B_SocialSecurityTaxes(f.payrollTaxes) - f.earnedIncomeCredit)
  }

  // § 24(d)(1)(B): "the greater of" (i) and (ii), the amount that is added to the limit of § 26(a).
  function Clause_24_d_1_B_AddedToTheLimit(f: Facts): Dollars {
    if Clause_24_d_1_B_ii_CanUseSocialSecurityTaxes(f)
    then Max(Clause_24_d_1_B_i_EarnedIncomePart(f), Clause_24_d_1_B_ii_SocialSecurityPart(f))
    else Clause_24_d_1_B_i_EarnedIncomePart(f)
  }

  // § 24(d)(3): no refundable part for a taxpayer who "elects to exclude any amount from gross income
  // under section 911".
  predicate Clause_24_d_3_NoRefundablePart(f: Facts) {
    match ACTIVE_FOREIGN_BAR_RULE.chosen
    case ElectsToExclude => f.electsToExcludeForeignIncome
    case FilesForm2555 => f.filesForm2555
  }

  // ---------------------------------------------------------------------------
  // The limit based on tax (lines 13 and 14), Credit Limit Worksheets A and B
  // ---------------------------------------------------------------------------

  // Worksheet B line 14: the credit less what will be refunded, "without regard to section 26(a)"
  // (the text after § 24(d)(1)(B)). Forms 5695 Part I, 8396, 8839 and 8859 leave this much tax for it.
  function Clause_24_d_1_WorksheetB(f: Facts): Dollars {
    Pos(Clause_24_b_1_CreditAfterReduction(f)
        - Min(Clause_24_d_1_A_CreditWithoutTaxLimit(f, ACTIVE_REFUNDABLE_RULE.chosen), Clause_24_d_1_B_AddedToTheLimit(f)))
  }

  // Worksheet B is for a filer with a child on line 4 who can have the refundable part.
  predicate UsesWorksheetB(f: Facts) {
    ChildrenWithCredit(f) > 0 && !Clause_24_d_3_NoRefundablePart(f)
  }

  function CreditsTakenFirst(c: OtherCredits): Dollars {
    c.foreignTax + c.dependentCare + c.education + c.retirementSavings + c.homeImprovement
    + c.elderlyOrDisabled + c.cleanVehicle + c.partnerAudit + c.previouslyOwnedVehicle
  }

  // The credits whose own limit already left room for this one (Worksheet B line 15).
  function CreditsThatLeaveRoom(c: OtherCredits): Dollars {
    c.cleanEnergy + c.adoption + c.mortgageInterest + c.firstTimeHomebuyer
  }

  // § 26(a): "The aggregate amount of credits allowed by this subpart for the taxable year shall not
  // exceed" the tax. Worksheet A figures what the other credits leave (line 13).
  function Clause_26_a_TaxLeft(f: Facts): Dollars {
    Pos(f.taxBeforeCredits - CreditsTakenFirst(f.otherCredits)
        - (if UsesWorksheetB(f) then CreditsThatLeaveRoom(f.otherCredits) else 0))
  }

  // § 26(a): the credit up to the tax that is left (line 14). The text after § 24(d)(1)(B) also takes
  // the refundable part from the credit first; the lemma RefundTakesOnlyUnusedCredit shows that this
  // never lowers line 14.
  function Clause_24_26_a_CreditAgainstTax(f: Facts): Dollars {
    Min(Clause_24_b_1_CreditAfterReduction(f), Clause_26_a_TaxLeft(f))
  }

  // § 24(d)(1)(B): "the amount by which the aggregate amount of credits allowed by this subpart ... would
  // increase if the limitation imposed by section 26(a) were increased": no more than the credit that
  // the tax did not use.
  function Clause_24_d_1_B_UnusedCredit(f: Facts): Dollars {
    match ACTIVE_SUCH_SUBSECTION_RULE.chosen
    case ParagraphOneA => Clause_24_b_1_CreditAfterReduction(f) - Clause_24_26_a_CreditAgainstTax(f)
    case AllOfSubsectionD => ChildCreditAfterReduction(f) - Min(ChildCreditAfterReduction(f), Clause_26_a_TaxLeft(f))
  }

  // § 24(d)(1): "the lesser of" (A) and (B), before the amount of (i) or (ii) (line 17).
  function Clause_24_d_1_UpToTheMaximum(f: Facts): Dollars {
    Min(Clause_24_d_1_A_CreditWithoutTaxLimit(f, ACTIVE_REFUNDABLE_RULE.chosen), Clause_24_d_1_B_UnusedCredit(f))
  }

  // § 24(d)(1): the refundable part (line 27).
  function Clause_24_d_1_RefundablePart(f: Facts): Dollars {
    if Clause_24_d_3_NoRefundablePart(f) || BarredByTheSamoaPage(f) then 0
    else Min(Clause_24_d_1_UpToTheMaximum(f), Clause_24_d_1_B_AddedToTheLimit(f))
  }

  // § 24(g)(2): after an earlier denial, no credit "unless the taxpayer provides such information as the
  // Secretary may require". Form 8862 is that information. The instructions ask for it after any
  // reduction but a math or clerical error; the fact `deniedBefore` says that it was asked for.
  predicate Clause_24_g_2_Form8862(f: Facts, r: ReturnSnapshot) {
    f.deniedBefore && (r.form1040Line19 > 0 || r.form1040Line28 > 0) ==> r.form8862Attached
  }

  // ---------------------------------------------------------------------------
  // The check
  // ---------------------------------------------------------------------------

  function Differs(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC_024", clause, reason, expected, actual)]
  }

  function CheckPartIIB(f: Facts, b: PartIIB): seq<ClauseViolation> {
    match b
    case Skipped => []
    case Completed(line21, line22, line23, line24, line25, line26) =>
      Differs("8812 line 21", "24(d)(2)(A): taxes withheld", Clause_24_d_2_A_Line21(f.payrollTaxes), line21)
      + Differs("8812 line 22", "24(d)(2)(A): other taxes", Clause_24_d_2_A_Line22(f.payrollTaxes), line22)
      + Differs("8812 line 23", "24(d)(2)(A): the taxes", Clause_24_d_2_A_Line21(f.payrollTaxes) + Clause_24_d_2_A_Line22(f.payrollTaxes), line23)
      + Differs("8812 line 24", "24(d)(1)(B)(ii)(II) and (d)(2)(B): the earned income credit and the special refund", f.earnedIncomeCredit + f.payrollTaxes.specialRefund, line24)
      + Differs("8812 line 25", "24(d)(1)(B)(ii): the excess", Clause_24_d_1_B_ii_SocialSecurityPart(f), line25)
      + Differs("8812 line 26", "24(d)(1)(B): the greater of the two", Max(Clause_24_d_1_B_i_EarnedIncomePart(f), Clause_24_d_1_B_ii_SocialSecurityPart(f)), line26)
  }

  // A part that is not opened refunds nothing.
  function CheckPartIIA(f: Facts, a: PartIIA): seq<ClauseViolation> {
    match a
    case NotOpened => Differs("8812 line 27", "24(d)(1): the refundable part", Clause_24_d_1_RefundablePart(f), 0)
    case Opened(line16a, line16b, line17, line18a, line18b, line20, partIIB, line27) =>
      Differs("8812 line 16a", "24(d)(1)(B): the credit that the tax did not use", Clause_24_b_1_CreditAfterReduction(f) - Clause_24_26_a_CreditAgainstTax(f), line16a)
      + Differs("8812 line 16b", "24(h)(5) and (i)(1): the maximum", Clause_24_h_5_Maximum(f), line16b)
      + Differs("8812 line 17", "24(d)(1)(A) and (h)(5)", Clause_24_d_1_UpToTheMaximum(f), line17)
      + Differs("8812 line 18a", "24(d)(1)(B)(i): earned income", Clause_24_d_1_EarnedIncome(f), line18a)
      + Differs("8812 line 18b", "24(d)(1): combat pay", f.earned.combatPayExcluded, line18b)
      + Differs("8812 line 20", "24(d)(1)(B)(i) and (h)(6)", Clause_24_d_1_B_i_EarnedIncomePart(f), line20)
      + CheckPartIIB(f, partIIB)
      + Differs("8812 line 27", "24(d)(1): the refundable part", Clause_24_d_1_RefundablePart(f), line27)
  }

  function CheckSchedule(f: Facts, s: Schedule8812): seq<ClauseViolation> {
    match s
    case NotFiled => []
    case Filed(line3, line4, line5, line6, line7, line8, line9, line10, line11, line12, line13, line14, partIIA) =>
      Differs("8812 line 3", "24(b)(1): modified adjusted gross income", Clause_24_b_1_ModifiedAgi(f), line3)
      + Differs("8812 line 4", "24(c), (e) and (h)(7): the children", ChildrenWithCredit(f), line4)
      + Differs("8812 line 5", "24(a) and (h)(2)", Clause_24_h_2_ChildCredit(f), line5)
      + Differs("8812 line 6", "24(h)(4): the other dependents", OtherDependentsWithCredit(f), line6)
      + Differs("8812 line 7", "24(h)(4)(A)", Clause_24_h_4_OtherDependentCredit(f), line7)
      + Differs("8812 line 8", "24(h)(4)(A): the total", Clause_24_h_2_ChildCredit(f) + Clause_24_h_4_OtherDependentCredit(f), line8)
      + Differs("8812 line 9", "24(h)(3): the threshold", Clause_24_h_3_Threshold(f), line9)
      + Differs("8812 line 10", "24(b)(1): the income over the threshold", StepsOverThreshold(f) * REDUCTION_STEP_b1.value, line10)
      + Differs("8812 line 11", "24(b)(1): the reduction", Clause_24_b_1_Reduction(f), line11)
      + Differs("8812 line 12", "24(b)(1): the credit after the reduction", Clause_24_b_1_CreditAfterReduction(f), line12)
      + Differs("8812 line 13", "26(a): the tax left", Clause_26_a_TaxLeft(f), line13)
      + Differs("8812 line 14", "24 and 26(a): the credit against the tax", Clause_24_26_a_CreditAgainstTax(f), line14)
      + CheckPartIIA(f, partIIA)
  }

  function CheckWorksheetB(f: Facts, w: WorksheetB): seq<ClauseViolation> {
    match w
    case NotFigured => []
    case Figured(line14) => Differs("Worksheet B line 14", "24(d)(1): the credit after the refundable part", Clause_24_d_1_WorksheetB(f), line14)
  }

  // On facts that are not valid the amounts mean nothing: the check says so, and does not pass.
  function Check_IRC_024(f: Facts, r: ReturnSnapshot): seq<ClauseViolation> {
    if !Clause_24_i_YearOfTheseAmounts(f.taxYear) then
      [ClauseViolation("IRC_024", "24(i) year", "This module has the amounts of one year only", LAST_YEAR_BEFORE_i2.value, f.taxYear)]
    else if !ValidFacts(f) then
      [ClauseViolation("IRC_024", "facts", "The facts are not valid", 1, 0)]
    else
      CheckSchedule(f, r.schedule8812)
      + CheckWorksheetB(f, r.worksheetB)
      + Differs("1040 line 19", "24 and 26(a): the credit against the tax", Clause_24_26_a_CreditAgainstTax(f), r.form1040Line19)
      + Differs("1040 line 28", "24(d)(1): the refundable part", Clause_24_d_1_RefundablePart(f), r.form1040Line28)
      + (if Clause_24_g_2_Form8862(f, r) then [] else
           [ClauseViolation("IRC_024", "24(g)(2)", "The credit was denied before: Form 8862 is needed", 1, 0)])
  }

  // ---------------------------------------------------------------------------
  // Which subdivisions the module covers
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_24_i_YearOfTheseAmounts", [IrsSourceIds.USC_s24__i, IrsSourceIds.USC_s24__h_1]),
      ClauseCitation("Clause_24_h_7_B_SocialSecurityNumber", [IrsSourceIds.USC_s24__h_7, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__taxpayer_identification_number__b01]),
      ClauseCitation("Clause_24_e_2_FilerNumbers", [IrsSourceIds.USC_s24__e, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__tin_required_by_due_date_of_your_return_to__b01]),
      ClauseCitation("Clause_24_h_7_A_i_FilerSocialSecurityNumber", [IrsSourceIds.USC_s24__h_7, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__taxpayer_identification_number__b01]),
      ClauseCitation("Clause_24_k_NoCreditFromPossession", [IrsSourceIds.USC_s24__k_1_B, IrsSourceIds.USC_s24__k_3_C]),
      ClauseCitation("Clause_24_FilerCanHaveTheCredit", [IrsSourceIds.USC_s24__f, IrsSourceIds.USC_s24__g, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__improper_claims__b01]),
      ClauseCitation("Clause_24_c_2_CitizenOrResident", [IrsSourceIds.USC_s24__c, IrsSourceIds.USC_s24__h_4, IrsSourceIds.USC_s152__b_3]),
      ClauseCitation("Clause_24_c_1_Attained17", [IrsSourceIds.USC_s24__c, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__credits_for_qualifying_children__b01]),
      ClauseCitation("Clause_24_c_QualifyingChild", [IrsSourceIds.USC_s24__c]),
      ClauseCitation("Clause_24_h_7_A_ii_ChildNumber", [IrsSourceIds.USC_s24__h_7, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__taxpayer_identification_number__b02]),
      ClauseCitation("Clause_24_h_4_CreditFor", [IrsSourceIds.USC_s24__e, IrsSourceIds.USC_s24__h_4, IrsSourceIds.USC_s24__h_7, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__credits_for_qualifying_children__b02]),
      ClauseCitation("Clause_24_b_1_ModifiedAgi", [IrsSourceIds.USC_s24__b, IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_24_h_2_ChildCredit", [IrsSourceIds.USC_s24__a, IrsSourceIds.USC_s24__h_2, IrsSourceIds.USC_s24__k_2]),
      ClauseCitation("Clause_24_h_4_OtherDependentCredit", [IrsSourceIds.USC_s24__h_4]),
      ClauseCitation("Clause_24_h_3_Threshold", [IrsSourceIds.USC_s24__b, IrsSourceIds.USC_s24__h_3, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__limits_on_the_ctc_and_odc__b01]),
      ClauseCitation("Clause_24_b_1_Reduction", [IrsSourceIds.USC_s24__b, IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_24_b_1_CreditAfterReduction", [IrsSourceIds.USC_s24__b, IrsSourceIds.USC_s24__h_4, IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_24_h_5_Maximum", [IrsSourceIds.USC_s24__h_5, IrsSourceIds.USC_s24__i, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__what_s_new__b02]),
      ClauseCitation("Clause_24_d_1_A_CreditWithoutTaxLimit", [IrsSourceIds.USC_s24__d_1, IrsSourceIds.USC_s24__d_1_A, IrsSourceIds.USC_s24__h_5]),
      ClauseCitation("Clause_24_d_1_EarnedIncome", [IrsSourceIds.USC_s24__d_1_B, IrsSourceIds.USC_s24__d_1_cont, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__earned_income_worksheet__b01, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__earned_income_worksheet__b04]),
      ClauseCitation("Clause_24_d_1_B_i_EarnedIncomePart", [IrsSourceIds.USC_s24__d_1_B, IrsSourceIds.USC_s24__h_6]),
      ClauseCitation("Clause_24_d_2_A_Line21", [
        IrsSourceIds.USC_s24__d_2,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__additional_medicare_tax_and_rrta_tax_worksheet__b01,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__additional_medicare_tax_and_rrta_tax_worksheet__b02,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__additional_medicare_tax_and_rrta_tax_worksheet__b03
      ]),
      ClauseCitation("Clause_24_d_2_A_Line22", [IrsSourceIds.USC_s24__d_2, IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b04]),
      ClauseCitation("Clause_24_d_2_B_SocialSecurityTaxes", [IrsSourceIds.USC_s24__d_2]),
      ClauseCitation("Clause_24_d_1_B_ii_CanUseSocialSecurityTaxes", [IrsSourceIds.USC_s24__d_1_B, IrsSourceIds.USC_s24__k_2, IrsSourceIds.USC_s24__k_3_C, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__bona_fide_residents_of_puerto_rico__b01]),
      ClauseCitation("Clause_24_d_1_B_ii_SocialSecurityPart", [IrsSourceIds.USC_s24__d_1_B, IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b04]),
      ClauseCitation("Clause_24_d_1_B_AddedToTheLimit", [IrsSourceIds.USC_s24__d_1_B]),
      ClauseCitation("Clause_24_d_3_NoRefundablePart", [IrsSourceIds.USC_s24__d_3]),
      ClauseCitation("Clause_24_d_1_WorksheetB", [
        IrsSourceIds.USC_s24__d_1_cont,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__credit_limit_worksheet_b_keep_for_your_records__b01,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__credit_limit_worksheet_b_keep_for_your_records__b02,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__credit_limit_worksheet_b_continued__b01
      ]),
      ClauseCitation("Clause_26_a_TaxLeft", [
        IrsSourceIds.USC_s26__a,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__line_21__b02,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__line_21__b03,
        IrsSourceIds.CORPUS_irs_1040s8_inst_2025__credit_limit_worksheet_b_continued__b02
      ]),
      ClauseCitation("Clause_24_26_a_CreditAgainstTax", [IrsSourceIds.USC_s26__a, IrsSourceIds.USC_s24__d_1_cont]),
      ClauseCitation("Clause_24_d_1_B_UnusedCredit", [IrsSourceIds.USC_s24__d_1_B, IrsSourceIds.USC_s24__h_5]),
      ClauseCitation("Clause_24_d_1_UpToTheMaximum", [IrsSourceIds.USC_s24__d_1, IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_24_d_1_RefundablePart", [IrsSourceIds.USC_s24__d_1, IrsSourceIds.USC_s24__d_3, IrsSourceIds.CORPUS_irs_1040s8_face_2025__face_part_i__b05]),
      ClauseCitation("Clause_24_g_2_Form8862", [IrsSourceIds.USC_s24__g, IrsSourceIds.CORPUS_irs_1040s8_inst_2025__improper_claims__b01])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_024_ChildTaxCredit",
      coveredSections := [IrsSourceIds.SEC_USC_s24],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // The first two are parts of a subdivision that the module covers in its other parts.
  function OutOfScopeSubdivisions(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s24__d_2, "Only (C): amounts equal to social security taxes that an American employer paid for work for a foreign affiliate, under an agreement of section 3121(l). Schedule 8812 has no line for them, and the engine asks no question.", Deferred),
      OutOfScopeBlock(IrsSourceIds.USC_s24__d_1_B, "Only the choice about Medicaid waiver payments: a filer can count payments that are excluded from income as earned income, or leave them out (Earned Income Worksheet line 4). No fact holds the choice, and the engine reports a gap when there are such payments.", Deferred),
      OutOfScopeBlock(IrsSourceIds.USC_s24__j_1, "Reduces the credit by the advance payments of section 7527A. Those were paid in 2021 only, so a 2025 return has none.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s24__j_2_A, "Takes back advance payments over the credit. No advance payment was made in 2025.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s24__j_2_B_i, "The safe harbor for advance payments over the credit. No advance payment was made in 2025.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s24__j_2_B_ii, "The phase-out of that safe harbor. No advance payment was made in 2025.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s24__j_2_B_iii, "The income thresholds of that safe harbor. No advance payment was made in 2025.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s24__j_2_B_iv, "The amount of that safe harbor. No advance payment was made in 2025.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s24__k_1_A, "A payment from the Treasury to a possession. It is on no person's return.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s24__k_1_C, "Defines a mirror code tax system. Guam, the Virgin Islands and the Northern Mariana Islands have one; the fact creditInMirrorCodePossession holds the result.", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s24__k_3_A, "A payment from the Treasury to American Samoa. It is on no person's return.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s24__k_3_B, "The Treasury approves American Samoa's plan. The fact eligibleUnderApprovedPlan holds the result.", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s24__k_4, "How the budget accounts for the payments to the possessions. It is on no person's return.", NotFor2025)
    ]
  }

  // ---------------------------------------------------------------------------
  // What follows from the rules
  // ---------------------------------------------------------------------------

  lemma AddedToTheLimitNotNegative(f: Facts)
    ensures Clause_24_d_1_B_AddedToTheLimit(f) >= 0
  {
    RoundRatioNonNeg(
      EARNED_INCOME_RATE_d1Bi.value * Pos(Clause_24_d_1_EarnedIncome(f) - EARNED_INCOME_FLOOR_h6.value), PERCENT);
  }

  // The text after § 24(d)(1)(B): the refundable part "shall reduce the amount of credit otherwise
  // allowable under subsection (a) without regard to section 26(a)". The form does not take it from line
  // 14, and does not have to: the refund only uses credit that the tax left over.
  lemma RefundTakesOnlyUnusedCredit(f: Facts)
    ensures 0 <= Clause_24_d_1_RefundablePart(f)
    ensures Clause_24_26_a_CreditAgainstTax(f)
         == Min(Clause_24_b_1_CreditAfterReduction(f) - Clause_24_d_1_RefundablePart(f), Clause_26_a_TaxLeft(f))
  {
    AddedToTheLimitNotNegative(f);
  }

  // So both credits together are never more than line 12, and the refund is at most $1,700 for each child.
  lemma CreditsNeverPassLine12(f: Facts)
    ensures Clause_24_26_a_CreditAgainstTax(f) + Clause_24_d_1_RefundablePart(f) <= Clause_24_b_1_CreditAfterReduction(f)
    ensures Clause_24_d_1_RefundablePart(f) <= Clause_24_h_5_Maximum(f)
  {
    AddedToTheLimitNotNegative(f);
  }

  // What Worksheet B is for: when Forms 5695, 8396, 8839 and 8859 leave the amount on its line 14, the
  // credits of this section are the same in total as with no such credit.
  lemma WorksheetBKeepsTheWholeCredit(f: Facts, without: Facts)
    requires UsesWorksheetB(f)
    requires without == f.(otherCredits := f.otherCredits.(cleanEnergy := 0, adoption := 0, mortgageInterest := 0, firstTimeHomebuyer := 0))
    requires 0 <= CreditsThatLeaveRoom(f.otherCredits)
          <= Pos(f.taxBeforeCredits - CreditsTakenFirst(f.otherCredits) - Clause_24_d_1_WorksheetB(f))
    ensures Clause_24_26_a_CreditAgainstTax(f) + Clause_24_d_1_RefundablePart(f)
         == Clause_24_26_a_CreditAgainstTax(without) + Clause_24_d_1_RefundablePart(without)
  {
    AddedToTheLimitNotNegative(f);
    SameCounts(f, without, ChildCredit, f.dependents);
    SameCounts(f, without, OtherDependentCredit, f.dependents);
    assert Clause_24_b_1_CreditAfterReduction(f) == Clause_24_b_1_CreditAfterReduction(without);
    assert Clause_24_d_1_A_CreditWithoutTaxLimit(f, ACTIVE_REFUNDABLE_RULE.chosen) == Clause_24_d_1_A_CreditWithoutTaxLimit(without, ACTIVE_REFUNDABLE_RULE.chosen);
    assert Clause_24_d_1_B_AddedToTheLimit(f) == Clause_24_d_1_B_AddedToTheLimit(without);
  }

  lemma SameCounts(f: Facts, g: Facts, credit: CreditFor, ds: seq<Dependent>)
    requires g == f.(otherCredits := g.otherCredits)
    ensures CountOf(f, credit, ds) == CountOf(g, credit, ds)
  {
    if |ds| > 0 {
      assert Clause_24_FilerCanHaveTheCredit(f) == Clause_24_FilerCanHaveTheCredit(g);
      assert Clause_24_h_7_A_i_FilerSocialSecurityNumber(f) == Clause_24_h_7_A_i_FilerSocialSecurityNumber(g);
      SameCounts(f, g, credit, ds[1..]);
    }
  }

  // § 24(h)(7)(A)(i) and (h)(4)(C): a filer with only an ITIN has no child credit and no refund, and
  // still has $500 for each child whose own number is in time.
  lemma FilerWithoutSocialSecurityNumber(f: Facts, d: Dependent)
    requires Clause_24_FilerCanHaveTheCredit(f)
    requires !Clause_24_h_7_A_i_FilerSocialSecurityNumber(f)
    ensures ChildrenWithCredit(f) == 0
    ensures Clause_24_d_1_RefundablePart(f) == 0
    ensures Clause_24_c_QualifyingChild(d, f.taxYear) && NumberInTime(d.number) ==> Clause_24_h_4_CreditFor(f, d) == OtherDependentCredit
  {
    NoChildCredit(f, f.dependents);
    CreditsNeverPassLine12(f);
    RefundTakesOnlyUnusedCredit(f);
  }

  lemma NoChildCredit(f: Facts, ds: seq<Dependent>)
    requires !Clause_24_h_7_A_i_FilerSocialSecurityNumber(f)
    ensures CountOf(f, ChildCredit, ds) == 0
  {
    if |ds| > 0 {
      NoChildCredit(f, ds[1..]);
    }
  }

  // Where 24-H5-OTHER-DEPENDENTS matters: on every other return the two readings give the same credit.
  lemma OtherDependentsMatterOnlyWithAReduction(f: Facts)
    requires Clause_24_b_1_Reduction(f) == 0 || Clause_24_h_4_OtherDependentCredit(f) == 0
    ensures Min(ChildCreditAfterReduction(f), Clause_24_h_5_Maximum(f))
         == Min(Clause_24_b_1_CreditAfterReduction(f), Clause_24_h_5_Maximum(f))
  {
  }

  // § 24(i)(1) and (3): the published maximum is the $1,400 with an increase that is a multiple of $100.
  lemma PublishedMaximumFollowsTheRule()
    ensures REFUNDABLE_MAX_2025.value >= REFUNDABLE_MAX_h5.value
    ensures (REFUNDABLE_MAX_2025.value - REFUNDABLE_MAX_h5.value) % ROUNDING_i3.value == 0
  {}

  lemma ThisYearIsCovered()
    ensures Clause_24_i_YearOfTheseAmounts(TAX_YEAR)
    ensures forall year :: Clause_24_i_YearOfTheseAmounts(year) ==> year == TAX_YEAR
  {}
}
