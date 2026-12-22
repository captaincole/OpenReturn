/*
 * Strictly blind Pass-1 Dafny 4.11 formalization of:
 *   IRC §§ 901, 904 — Foreign Tax Credit (Form 1116, TY 2025)
 *
 * Source basis:
 *   - Verbatim 26 U.S.C. §§ 901(a), 901(b)(1)-(5), 904(a), 904(c), 904(d)(1), 904(j)
 *     (packet: formal/dafny/packets/IRC_901_904_ForeignTaxCredit.md)
 *   - Official 2025 Form 1116 face & instructions (incl. P.L. 119-21 § 151(d)(5)(C)
 *     and § 960(d)(4) updates)
 *
 * All dollar amounts are exact mathematical integers (`Dollars`).
 * Zero `real`, zero `assume`, zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_901_904_ForeignTaxCredit {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // 1. Constants & Statutory Thresholds (TY 2025)
  // =========================================================================

  // § 904(j)(2)(B) — Simplified exemption dollar caps [usc-26-2025::sec::s904::j-2]
  const SEC_904J_LIMIT_SINGLE: Dollars := 300
  const SEC_904J_LIMIT_MFJ: Dollars := 600

  // § 904(c) — Carryback (1 year) and carryforward (10 years) [usc-26-2025::sec::s904::c]
  const SEC_904C_CARRYBACK_YEARS: int := 1
  const SEC_904C_CARRYFORWARD_YEARS: int := 10

  // § 904(b)(2) QDCG adjustment exception thresholds (TY 2025)
  // Form 1116 Instructions: Qualified Dividends and Capital Gain Tax Worksheet; Schedule D Filers
  const QDCG_EXCEPTION_WS_LINE5_MFJ: Dollars := 394600
  const QDCG_EXCEPTION_WS_LINE5_OTHER: Dollars := 197300
  const QDCG_EXCEPTION_FOREIGN_QDCG_LIMIT: Dollars := 20000

  // § 904(b)(2) rate differential adjustment factors (instruction 4-decimal vs exact 37%)
  // Foreign-source Line 1a/5 inclusion factors (r / 37%):
  //   15%/37% = 0.4054, 20%/37% = 0.5405, 25%/37% = 0.6757, 28%/37% = 0.7568
  const QDCG_FACTOR_15_NUM_4DP: int := 4054
  const QDCG_FACTOR_20_NUM_4DP: int := 5405
  const QDCG_FACTOR_25_NUM_4DP: int := 6757
  const QDCG_FACTOR_28_NUM_4DP: int := 7568
  const QDCG_FACTOR_DEN_4DP: int := 10000
  const QDCG_FACTOR_15_EXACT_NUM: int := 15
  const QDCG_FACTOR_20_EXACT_NUM: int := 20
  const QDCG_FACTOR_25_EXACT_NUM: int := 25
  const QDCG_FACTOR_28_EXACT_NUM: int := 28
  const QDCG_TOP_ORDINARY_RATE_PCT: int := 37  // TY 2025 top individual marginal rate

  // § 904(b)(2)(B)(ii) Form 1116 Worksheet for Line 18 (Worldwide QDCG) reduction factors ((37% - r) / 37%):
  //   Line 3 (28% gains): 1 - 0.7568 = 0.2432 (exact 9/37)
  //   Line 5 (25% gains): 1 - 0.6757 = 0.3243 (exact 12/37)
  //   Line 7 (20% gains/QDs): 1 - 0.5405 = 0.4595 (exact 17/37)
  //   Line 9 (15% gains/QDs): 1 - 0.4054 = 0.5946 (exact 22/37)
  //   Line 10 (0% gains/QDs): 1.0000 (full reduction)
  const LINE18_REDUCTION_28_NUM_4DP: int := 2432
  const LINE18_REDUCTION_25_NUM_4DP: int := 3243
  const LINE18_REDUCTION_20_NUM_4DP: int := 4595
  const LINE18_REDUCTION_15_NUM_4DP: int := 5946
  const LINE18_REDUCTION_28_EXACT_NUM: int := 9
  const LINE18_REDUCTION_25_EXACT_NUM: int := 12
  const LINE18_REDUCTION_20_EXACT_NUM: int := 17
  const LINE18_REDUCTION_15_EXACT_NUM: int := 22

  // High-taxed income kickout default max US rate (37% = 3700 bps for TY 2025 individuals)
  // [irs-1116-inst-2025::sec::categories-of-income::b03]
  const DEFAULT_MAX_US_RATE_BPS: BasisPoints := 3700

  // P.L. 119-21 § 960(d)(4) — 10% disallowance on § 959(a) PTI from § 951A(a)
  // [irs-1116-inst-2025::sec::what-s-new::b01]
  const SEC_960D4_DISALLOW_BPS: BasisPoints := 1000

  // =========================================================================
  // 2. Conflict & Ambiguity Declarations (RuleChoice / RuleOverride)
  // =========================================================================

  // Conflict 1: Line 18 worldwide taxable income add-back for TY 2025 senior deduction
  datatype SeniorDedLine18Mode =
    | AddBackSeniorDeduction        // 2025 Form 1116 Line 18 (adds back Sch 1-A line 37, P.L. 119-21 § 151(d)(5)(C))
    | LiteralTaxableIncomeNoAddBack // § 904(a) excerpt alone ("entire taxable income" without explicit add-back)

  const ACTIVE_SENIOR_DED_RULE: RuleChoice<SeniorDedLine18Mode> := RuleChoice(
    "901-904-SENIOR-DED-2025",
    AddBackSeniorDeduction,
    LiteralTaxableIncomeNoAddBack,
    IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_iii__b02 + "; " + IrsSourceIds.CORPUS_irs_1116_inst_2025__what_s_new__b01,
    IrsSourceIds.USC_s904__a,
    "P.L. 119-21 enacted § 151(d)(5)(C) ($6,000/$12,000 age-65+ deduction, TY 2025-2028) and requires adding Schedule 1-A line 37 back into Line 18 taxable income for the FTC limitation. The packet's federal.db excerpt of § 904(a) omits the cross-reference."
  )

  // Conflict 2: QDCG adjustment factors (literal 0.4054/0.5405/0.6757/0.7568 vs exact r/37)
  datatype QdcgFactorMode =
    | FourDigitInstructionFactors // 4054/10000, 5405/10000, 6757/10000, 7568/10000 (and Line 18 complements) per Form 1116 instructions
    | Exact37RateRatio            // 15/37, 20/37, 25/37, 28/37 exact § 904(b)(2) rate differential

  const ACTIVE_QDCG_FACTOR_RULE: RuleChoice<QdcgFactorMode> := RuleChoice(
    "904-QDCG-FACTOR-ROUND",
    FourDigitInstructionFactors,
    Exact37RateRatio,
    IrsSourceIds.CORPUS_irs_1116_inst_2025__qualified_dividends_and_capital_gain_tax__b02 + "; " + IrsSourceIds.CORPUS_irs_1116_inst_2025__schedule_d_filers__b03,
    IrsSourceIds.USC_s904__b_2_B,
    "Form 1116 instructions prescribe literal rounded decimals 0.4054/0.5405/0.6757/0.7568 (and Line 18 reduction complements 0.5946/0.4595/0.3243/0.2432), whereas exact ratios r/37 and (37-r)/37 differ at large dollar amounts (e.g., $1 at $100,000)."
  )

  // Conflict 3: Line 19 limitation fraction (exact rational product vs 4-decimal ratio rounding)
  datatype Line19RatioMode =
    | ExactRationalProduct // RoundRatio(tax * clampedForeign, worldwide) — matches § 904(a)
    | FourDecimalRatio     // RoundRatio(tax * RoundRatio(clampedForeign * 10000, worldwide), 10000)

  const ACTIVE_LINE19_RATIO_RULE: RuleChoice<Line19RatioMode> := RuleChoice(
    "904-LINE19-RATIO-ROUND",
    ExactRationalProduct,
    FourDecimalRatio,
    IrsSourceIds.USC_s904__a,
    IrsSourceIds.CORPUS_irs_1116_inst_2025__explanation_of_certain_line_items_on_schedule_k_3__b03,
    "§ 904(a) defines the limitation as the exact proportion of tax; Form 1116 Lump-Sum Worksheet line 4 says 'rounded to at least four places'. Exact integer RoundRatio avoids intermediate truncation drift."
  )

  // Override 4: § 904(j) direct-credit election still subject to regular tax cap and Line 12 reductions
  const SEC904J_CAP_OVERRIDE: RuleOverride := RuleOverride(
    "904-J-REGULAR-TAX-CAP",
    IrsSourceIds.USC_s904__j_1,
    IrsSourceIds.CORPUS_irs_1116_inst_2025__publications_see_pub_514_foreign_tax_credit_for__b03,
    "When an individual elects § 904(j) without filing Form 1116",
    "§ 904(j)(1)(A) waives the § 904(a) limitation; Form 1116 instructions clarify that per § 901(a) and § 904(j)(3)(B) the direct credit remains reduced by Line 12 non-creditable reductions and capped at regular tax."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_SENIOR_DED_RULE.id,
        "IRC_901_904_ForeignTaxCredit",
        "effective_date",
        "AddBackSeniorDeduction",
        "LiteralTaxableIncomeNoAddBack",
        ACTIVE_SENIOR_DED_RULE.chosenSource,
        ACTIVE_SENIOR_DED_RULE.rejectedSource,
        "Individual TY 2025-2028 returns claiming Schedule 1-A line 37 (§ 151(d)(5)(C) age-65+ deduction > 0)",
        ACTIVE_SENIOR_DED_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_QDCG_FACTOR_RULE.id,
        "IRC_901_904_ForeignTaxCredit",
        "delegated_table",
        "FourDigitInstructionFactors",
        "Exact37RateRatio",
        ACTIVE_QDCG_FACTOR_RULE.chosenSource,
        ACTIVE_QDCG_FACTOR_RULE.rejectedSource,
        "Foreign QDCG adjusted at 15% (0.4054 vs 15/37) or 20% (0.5405 vs 20/37) when adjustment exception is not elected",
        ACTIVE_QDCG_FACTOR_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LINE19_RATIO_RULE.id,
        "IRC_901_904_ForeignTaxCredit",
        "form_mechanics",
        "ExactRationalProduct",
        "FourDecimalRatio",
        ACTIVE_LINE19_RATIO_RULE.chosenSource,
        ACTIVE_LINE19_RATIO_RULE.rejectedSource,
        "Form 1116 Line 19 when line 17 / line 18 is not an exact 4-decimal fraction",
        ACTIVE_LINE19_RATIO_RULE.reason
      ),
      RuleConflictRecord(
        SEC904J_CAP_OVERRIDE.id,
        "IRC_901_904_ForeignTaxCredit",
        "partial_override",
        "CapAtRegularTaxAndApplyLine12",
        "UnboundedWaiverOfLimitation",
        SEC904J_CAP_OVERRIDE.overrideSource,
        SEC904J_CAP_OVERRIDE.baseSource,
        SEC904J_CAP_OVERRIDE.whenDesc,
        SEC904J_CAP_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // 3. Domain Types: Baskets, Inputs, Policy, Carryover Ledger, Snapshot
  // =========================================================================

  // § 904(d)(1) & Form 1116 Header boxes (a)–(g)
  // [usc-26-2025::sec::s904::d-1] [irs-1116-face-2025::sec::face-header::b01]
  datatype BasketCategory =
    | Sec951A         // Box a: § 951A (GILTI) category — NO carryback/carryover!
    | ForeignBranch   // Box b: Foreign branch category
    | Passive         // Box c: Passive category
    | General         // Box d: General category
    | Sec901j         // Box e: Sanctioned country (§ 901(j)) — NO credit allowed!
    | TreatyResourced // Box f: Certain income re-sourced by treaty
    | LumpSum         // Box g: Lump-sum distributions (Form 4972)

  // § 901(b) eligible taxpayer classifications (§ 901(b)(1)-(5))
  datatype TaxpayerClass =
    | USCitizenOrDomesticCorp   // § 901(b)(1)
    | USOrPuertoRicoResident    // § 901(b)(2)
    | AlienResidentUSOrPR       // § 901(b)(3)
    | NRAOrForeignCorpSec906    // § 901(b)(4)
    | PartnerOrBeneficiary      // § 901(b)(5)

  // § 904(b)(2)(B)(i) foreign qualified dividend / capital gain inputs for one basket
  datatype ForeignQdcgBreakdown = ForeignQdcgBreakdown(
    rate0Amount: Dollars,       // Foreign QDCG taxed at 0% (excluded when adjusting)
    rate15Amount: Dollars,      // Foreign QDCG taxed at 15% (multiplied by 0.4054)
    rate20Amount: Dollars,      // Foreign QDCG taxed at 20% (multiplied by 0.5405)
    rate25Amount: Dollars,      // Foreign unrecaptured § 1250 25% gain (multiplied by 0.6757)
    rate28Amount: Dollars,      // Foreign 28% rate gain (multiplied by 0.7568)
    form4952Line4g: Dollars     // Excluded from adjustment (investment income election)
  )

  // § 904(b)(2)(B)(ii) Form 1116 Worksheet for Line 18 worldwide QDCG inputs
  datatype WorldwideQdcgBreakdown = WorldwideQdcgBreakdown(
    rate0Amount: Dollars,       // Worksheet line 10: worldwide 0% gains & QDs (100% reduction)
    rate15Amount: Dollars,      // Worksheet line 8: worldwide 15% gains & QDs (multiplied by 0.5946)
    rate20Amount: Dollars,      // Worksheet line 6: worldwide 20% gains & QDs (multiplied by 0.4595)
    rate25Amount: Dollars,      // Worksheet line 4: worldwide 25% gains (multiplied by 0.3243)
    rate28Amount: Dollars       // Worksheet line 2: worldwide 28% gains (multiplied by 0.2432)
  )

  // Carryover/carryback conservation record for a single basket (Schedule B, Form 1116)
  // Avoids identifier `witness` (Dafny 4.11 keyword).
  // [usc-26-2025::sec::s904::c] [usc-26-2025::sec::s904::c-p2]
  datatype CarryoverLedger = CarryoverLedger(
    carryInFromPriorYears: Dollars,  // Line 10 carryover (10-yr FIFO) + carryback (1-yr)
    excessCurrentYearTax: Dollars,   // Excess of Line 14 available tax over Line 23 limitation
    carriedBack1Year: Dollars,       // Portion applied to 1st preceding taxable year
    carriedForward10Years: Dollars,  // Portion preserved in 10 succeeding taxable years
    expiredOrDisallowed: Dollars     // Portion permanently disallowed (e.g., § 951A, § 904(j), expired)
  )

  // Per-basket Form 1116 facts (Part I + Part III inputs)
  datatype BasketInput = BasketInput(
    category: BasketCategory,
    // Part I inputs (Form 1116 Part I, lines 1a–7)
    ordinaryGrossForeign: Dollars,       // Line 1a non-QDCG foreign gross income
    qdcg: ForeignQdcgBreakdown,          // Foreign QDCG for § 904(b)(2) adjustment
    line2DefinitelyRelated: Dollars,     // Line 2 expenses definitely related
    line3cOtherDeductions: Dollars,      // Line 3a + 3b
    line3dGrossForeignForRatio: Dollars, // Line 3d (basket total)
    columnLine3d: seq<Dollars>,          // Per-column Line 3d (Cols A/B/C for FourDecimalRatio; [] -> [line3d])
    line3eGrossAllSources: Dollars,      // Line 3e (constant across baskets)
    line4aHomeMortgageInt: Dollars,      // Line 4a
    line4bOtherInterest: Dollars,        // Line 4b
    line5ForeignLosses: Dollars,         // Line 5 losses from foreign sources
    // Part III inputs (Form 1116 Part III, lines 9–24)
    line9TaxesPaidOrAccrued: Dollars,    // Line 9 (from Line 8)
    line10CarryIn: Dollars,              // Line 10 (must be 0 for Sec951A)
    line12TaxReduction: Dollars,         // Line 12 magnitude of non-creditable reduction (>= 0)
    isSec959aFrom951A: bool,             // Triggers § 960(d)(4) 10% disallowance [what-s-new::b01]
    sec959aTaxesPaid: Dollars,           // Taxes subject to § 960(d)(4) 10% disallowance
    // High-taxed income kickout [irs-1116-inst-2025::sec::categories-of-income::b03]
    highTaxKickoutTaxReclass: Dollars,   // Line 13 signed (negative out of Passive, positive into General)
    hasHighTaxedPassiveItem: bool,       // True if an item's foreign tax > max US tax
    highTaxItemNetIncome: Dollars,       // Net income of the passive item tested for kickout
    highTaxItemForeignTax: Dollars,      // Foreign tax paid on the passive item (after expenses)
    // Line 16 & Line 22 adjustments
    line16Adjustments: Dollars,          // Line 16 signed adjustment (OFL/SLL/ODL recapture, etc.)
    line22Sec960cIncrease: Dollars,      // Line 22 § 960(c) limitation increase (>= 0)
    // Carryover conservation ledger
    carryLedger: CarryoverLedger
  )

  // Filing-level Policy (derived from active RuleChoice constants)
  datatype Policy = Policy(
    seniorDedMode: SeniorDedLine18Mode,
    qdcgFactorMode: QdcgFactorMode,
    line19RatioMode: Line19RatioMode,
    maxUsTaxRateBps: BasisPoints
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_SENIOR_DED_RULE.chosen,
    ACTIVE_QDCG_FACTOR_RULE.chosen,
    ACTIVE_LINE19_RATIO_RULE.chosen,
    DEFAULT_MAX_US_RATE_BPS
  )

  // Complete taxpayer facts for §§ 901, 904
  datatype Facts = Facts(
    filingStatus: FilingStatus,
    taxpayerClass: TaxpayerClass,
    isEstateOrTrust: bool,
    electsForeignTaxCredit: bool,           // § 901(a) election (credit vs deduction)
    // § 904(j) direct-credit exemption facts (§ 904(j)(2)-(3))
    electsSec904j: bool,
    allForeignIncomeIsQualPassive: bool,    // Includes high-taxed passive & export financing interest per § 904(j)(3)(A)(i)
    allIncomeOnPayeeStatement: bool,        // § 6724(d)(2) payee statement
    allTaxesOnPayeeStatement: bool,         // § 6724(d)(2) payee statement
    sec904jHasCarryoverInOrOut: bool,       // Must be false if § 904(j) elected [j-1(B)-(C)]
    sec904jTaxesPaidGross: Dollars,         // Creditable taxes shown on payee statements
    sec904jLine12Reduction: Dollars,        // Line 12 reduction still required under § 904(j)
    // Line 18 worldwide taxable income components
    form1040Line11bMinus14: Dollars,        // Regular taxable income before Sch 1-A line 37
    schedule1ALine37SeniorDed: Dollars,     // P.L. 119-21 § 151(d)(5)(C) deduction (0 for pre-2025 / under 65)
    worldwideQdcg: WorldwideQdcgBreakdown,  // § 904(b)(2)(B)(ii) Form 1116 Worksheet for Line 18 inputs
    // Line 20 regular tax against which credit is taken
    form1040Line16RegularTax: Dollars,
    schedule2Line1zOtherTax: Dollars,
    // § 904(b)(2) QDCG adjustment trigger & exception inputs
    qdcgAdjustmentTriggered: bool,          // Worksheet line 5 > 0 && line 23 < line 24
    qdcgWorksheetLine5: Dollars,
    electsQdcgAdjustmentException: bool,
    // Part IV Line 34 boycott reduction [irs-1116-face-2025::sec::face-part-iv::b01]
    line34BoycottReduction: Dollars,
    // Separate Form 1116 baskets
    baskets: seq<BasketInput>
  )

  // Per-basket computed/claimed snapshot (Form 1116 Part I & Part III lines)
  datatype BasketResult = BasketResult(
    category: BasketCategory,
    line1aGrossForeign: Dollars,
    line3gProRataOtherDed: Dollars,
    line6TotalDeductions: Dollars,
    line7NetBeforeAdj: Dollars,
    line11TaxesPlusCarry: Dollars,
    line14AvailableTaxes: Dollars,
    line17NetForeignTaxable: Dollars,
    line18WorldwideTaxable: Dollars,
    line21Limitation: Dollars,
    line23LimitationWith960c: Dollars,
    line24AllowedBasketCredit: Dollars,
    excessTaxCarryoverPool: Dollars
  )

  // Completed return snapshot to check against the statute
  datatype ReturnSnapshot = ReturnSnapshot(
    usesSec904jExemption: bool,
    basketResults: seq<BasketResult>,
    line32SumOfBaskets: Dollars,
    line33CappedAtRegularTax: Dollars,
    finalFtc: Dollars                       // Schedule 3 line 1 / Form 1116 line 35
  )

  // =========================================================================
  // 4. Fact Well-Formedness Predicates
  // =========================================================================

  predicate ValidQdcg(q: ForeignQdcgBreakdown) {
    q.rate0Amount >= 0 &&
    q.rate15Amount >= 0 &&
    q.rate20Amount >= 0 &&
    q.rate25Amount >= 0 &&
    q.rate28Amount >= 0 &&
    q.form4952Line4g >= 0
  }

  predicate ValidWorldwideQdcg(w: WorldwideQdcgBreakdown) {
    w.rate0Amount >= 0 &&
    w.rate15Amount >= 0 &&
    w.rate20Amount >= 0 &&
    w.rate25Amount >= 0 &&
    w.rate28Amount >= 0
  }

  predicate ValidCarryLedger(c: CarryoverLedger) {
    c.carryInFromPriorYears >= 0 &&
    c.excessCurrentYearTax >= 0 &&
    c.carriedBack1Year >= 0 &&
    c.carriedForward10Years >= 0 &&
    c.expiredOrDisallowed >= 0
  }

  predicate ValidBasketInput(b: BasketInput) {
    b.ordinaryGrossForeign >= 0 &&
    ValidQdcg(b.qdcg) &&
    b.line2DefinitelyRelated >= 0 &&
    b.line3cOtherDeductions >= 0 &&
    b.line3dGrossForeignForRatio >= 0 &&
    b.line3eGrossAllSources >= 0 &&
    b.line4aHomeMortgageInt >= 0 &&
    b.line4bOtherInterest >= 0 &&
    b.line5ForeignLosses >= 0 &&
    b.line9TaxesPaidOrAccrued >= 0 &&
    b.line10CarryIn >= 0 &&
    b.line12TaxReduction >= 0 &&
    b.sec959aTaxesPaid >= 0 &&
    b.sec959aTaxesPaid <= b.line9TaxesPaidOrAccrued &&
    b.line22Sec960cIncrease >= 0 &&
    ValidCarryLedger(b.carryLedger)
  }

  predicate ValidPolicy(p: Policy) {
    0 <= p.maxUsTaxRateBps <= 10000
  }

  predicate ValidFacts(f: Facts) {
    f.sec904jTaxesPaidGross >= 0 &&
    f.sec904jLine12Reduction >= 0 &&
    f.schedule1ALine37SeniorDed >= 0 &&
    ValidWorldwideQdcg(f.worldwideQdcg) &&
    f.form1040Line16RegularTax >= 0 &&
    f.schedule2Line1zOtherTax >= 0 &&
    f.qdcgWorksheetLine5 >= 0 &&
    f.line34BoycottReduction >= 0 &&
    (forall i :: 0 <= i < |f.baskets| ==> ValidBasketInput(f.baskets[i]))
  }

  // =========================================================================
  // 5. Clause-Atomic Statutory Functions & Predicates
  // =========================================================================

  // § 901(b)(1)–(5) — Eligible taxpayer classifications for foreign tax credit
  predicate Clause_901_b_EligibleTaxpayerClass(tc: TaxpayerClass) {
    match tc
      case USCitizenOrDomesticCorp => true
      case USOrPuertoRicoResident => true
      case AlienResidentUSOrPR => true
      case NRAOrForeignCorpSec906 => true
      case PartnerOrBeneficiary => true
  }

  // § 901(a) — Credit requires taxpayer election; allowed against regular Ch. 1 tax
  // [usc-26-2025::sec::s901::a] [irs-1116-face-2025::sec::face-part-iii::b02]
  function Clause_901_a_RegularTaxBase(f: Facts): Dollars {
    Pos(f.form1040Line16RegularTax + f.schedule2Line1zOtherTax)
  }

  // § 904(j)(2)(B) — Simplified exemption threshold ($600 MFJ, $300 otherwise)
  // [usc-26-2025::sec::s904::j-2] [irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b02]
  function Clause_904_j_2B_Threshold(status: FilingStatus): Dollars {
    if status == MFJ then SEC_904J_LIMIT_MFJ else SEC_904J_LIMIT_SINGLE
  }

  // § 904(j)(2) & (j)(3) — Eligibility for simplified direct-credit exemption (no Form 1116)
  // Note: Per (j)(3)(A)(i), high-taxed passive income still qualifies as qualified passive income!
  // [usc-26-2025::sec::s904::j-2] [usc-26-2025::sec::s904::j-3]
  predicate Clause_904_j_Eligible(f: Facts) {
    f.electsForeignTaxCredit &&
    !f.isEstateOrTrust &&                                       // (j)(3)(D) estates/trusts ineligible
    f.allForeignIncomeIsQualPassive &&                          // (j)(2)(A) + (j)(3)(A)(i)
    f.allIncomeOnPayeeStatement &&                              // (j)(3)(A)(ii)
    f.allTaxesOnPayeeStatement &&                               // (j)(3)(B)
    f.sec904jTaxesPaidGross <= Clause_904_j_2B_Threshold(f.filingStatus) && // (j)(2)(B)
    f.electsSec904j                                             // (j)(2)(C)
  }

  // § 904(j)(1) — Simplified direct credit (reduced by Line 12, capped at regular tax)
  // [usc-26-2025::sec::s904::j-1] [irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b03]
  function Clause_904_j_1_DirectCredit(f: Facts): Dollars {
    var netCreditable := Pos(f.sec904jTaxesPaidGross - f.sec904jLine12Reduction);
    Min(netCreditable, Clause_901_a_RegularTaxBase(f))
  }

  // § 904(b)(2) QDCG Adjustment Exception threshold
  function Clause_904_b2_ExceptionThreshold(status: FilingStatus): Dollars {
    if status == MFJ || status == QSS then QDCG_EXCEPTION_WS_LINE5_MFJ
    else QDCG_EXCEPTION_WS_LINE5_OTHER
  }

  function Clause_904_b2_TotalForeignQdcgForException(q: ForeignQdcgBreakdown): Dollars {
    q.rate0Amount + q.rate15Amount + q.rate20Amount + q.rate25Amount + q.rate28Amount
  }

  function Clause_904_b2_TotalForeignQdcgAllBaskets(bs: seq<BasketInput>): Dollars {
    if |bs| == 0 then 0
    else Clause_904_b2_TotalForeignQdcgForException(bs[0].qdcg) + Clause_904_b2_TotalForeignQdcgAllBaskets(bs[1..])
  }

  // Adjustment exception: worksheet line 5 <= threshold AND total foreign QDCG < $20,000 (strict!)
  // Applies identically to both Line 1a/5 (foreign QDCG) and Line 18 (worldwide QDCG).
  predicate Clause_904_b2_QualifiesForException(f: Facts) {
    !f.isEstateOrTrust &&
    f.qdcgWorksheetLine5 <= Clause_904_b2_ExceptionThreshold(f.filingStatus) &&
    Clause_904_b2_TotalForeignQdcgAllBaskets(f.baskets) < QDCG_EXCEPTION_FOREIGN_QDCG_LIMIT
  }

  predicate Clause_904_b2_MustAdjustQdcg(f: Facts) {
    f.qdcgAdjustmentTriggered &&
    !(Clause_904_b2_QualifiesForException(f) && f.electsQdcgAdjustmentException)
  }

  // Adjusted foreign QDCG for Line 1a (0% -> 0, 15% -> 0.4054, 20% -> 0.5405, 25% -> 0.6757, 28% -> 0.7568; Form 4952 line 4g unadjusted)
  function Clause_904_b2_Adjust15(amt: Dollars, mode: QdcgFactorMode): Dollars {
    match mode
      case FourDigitInstructionFactors => RoundRatio(amt * QDCG_FACTOR_15_NUM_4DP, QDCG_FACTOR_DEN_4DP)
      case Exact37RateRatio => RoundRatio(amt * QDCG_FACTOR_15_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT)
  }

  function Clause_904_b2_Adjust20(amt: Dollars, mode: QdcgFactorMode): Dollars {
    match mode
      case FourDigitInstructionFactors => RoundRatio(amt * QDCG_FACTOR_20_NUM_4DP, QDCG_FACTOR_DEN_4DP)
      case Exact37RateRatio => RoundRatio(amt * QDCG_FACTOR_20_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT)
  }

  function Clause_904_b2_Adjust25(amt: Dollars, mode: QdcgFactorMode): Dollars {
    match mode
      case FourDigitInstructionFactors => RoundRatio(amt * QDCG_FACTOR_25_NUM_4DP, QDCG_FACTOR_DEN_4DP)
      case Exact37RateRatio => RoundRatio(amt * QDCG_FACTOR_25_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT)
  }

  function Clause_904_b2_Adjust28(amt: Dollars, mode: QdcgFactorMode): Dollars {
    match mode
      case FourDigitInstructionFactors => RoundRatio(amt * QDCG_FACTOR_28_NUM_4DP, QDCG_FACTOR_DEN_4DP)
      case Exact37RateRatio => RoundRatio(amt * QDCG_FACTOR_28_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT)
  }

  function Clause_904_b2_Line1aQdcg(f: Facts, q: ForeignQdcgBreakdown, p: Policy): Dollars {
    if Clause_904_b2_MustAdjustQdcg(f) then
      Clause_904_b2_Adjust15(q.rate15Amount, p.qdcgFactorMode) +
      Clause_904_b2_Adjust20(q.rate20Amount, p.qdcgFactorMode) +
      Clause_904_b2_Adjust25(q.rate25Amount, p.qdcgFactorMode) +
      Clause_904_b2_Adjust28(q.rate28Amount, p.qdcgFactorMode) +
      q.form4952Line4g
    else
      q.rate0Amount + q.rate15Amount + q.rate20Amount + q.rate25Amount + q.rate28Amount + q.form4952Line4g
  }

  // § 904(b)(2)(B)(ii) Form 1116 Worksheet for Line 18 (Worldwide QDCG rate differential reductions)
  function Clause_904_b2_Line18_Reduction28(amt: Dollars, mode: QdcgFactorMode): Dollars {
    match mode
      case FourDigitInstructionFactors => RoundRatio(amt * LINE18_REDUCTION_28_NUM_4DP, QDCG_FACTOR_DEN_4DP)
      case Exact37RateRatio => RoundRatio(amt * LINE18_REDUCTION_28_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT)
  }

  function Clause_904_b2_Line18_Reduction25(amt: Dollars, mode: QdcgFactorMode): Dollars {
    match mode
      case FourDigitInstructionFactors => RoundRatio(amt * LINE18_REDUCTION_25_NUM_4DP, QDCG_FACTOR_DEN_4DP)
      case Exact37RateRatio => RoundRatio(amt * LINE18_REDUCTION_25_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT)
  }

  function Clause_904_b2_Line18_Reduction20(amt: Dollars, mode: QdcgFactorMode): Dollars {
    match mode
      case FourDigitInstructionFactors => RoundRatio(amt * LINE18_REDUCTION_20_NUM_4DP, QDCG_FACTOR_DEN_4DP)
      case Exact37RateRatio => RoundRatio(amt * LINE18_REDUCTION_20_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT)
  }

  function Clause_904_b2_Line18_Reduction15(amt: Dollars, mode: QdcgFactorMode): Dollars {
    match mode
      case FourDigitInstructionFactors => RoundRatio(amt * LINE18_REDUCTION_15_NUM_4DP, QDCG_FACTOR_DEN_4DP)
      case Exact37RateRatio => RoundRatio(amt * LINE18_REDUCTION_15_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT)
  }

  // Worksheet for Line 18, Line 11: total worldwide QDCG rate differential reduction
  function Clause_904_b2_Line18_QdcgReduction(f: Facts, p: Policy): Dollars {
    if Clause_904_b2_MustAdjustQdcg(f) then
      Clause_904_b2_Line18_Reduction28(f.worldwideQdcg.rate28Amount, p.qdcgFactorMode) +
      Clause_904_b2_Line18_Reduction25(f.worldwideQdcg.rate25Amount, p.qdcgFactorMode) +
      Clause_904_b2_Line18_Reduction20(f.worldwideQdcg.rate20Amount, p.qdcgFactorMode) +
      Clause_904_b2_Line18_Reduction15(f.worldwideQdcg.rate15Amount, p.qdcgFactorMode) +
      f.worldwideQdcg.rate0Amount
    else
      0
  }

  // Form 1116 Line 1a: ordinary gross foreign + adjusted/unadjusted QDCG
  // [irs-1116-face-2025::sec::face-part-i::b01]
  function Clause_1116_Line1a(f: Facts, b: BasketInput, p: Policy): Dollars {
    b.ordinaryGrossForeign + Clause_904_b2_Line1aQdcg(f, b.qdcg, p)
  }

  // Helper: sum per-column 4-decimal Line 3g allocations (Form 1116 Part I Cols A/B/C Line 3f -> 3g)
  function SumColumnLine3gFourDecimal(cols: seq<Dollars>, line3c: Dollars, line3e: Dollars): Dollars
    requires line3e > 0
  {
    if |cols| == 0 then 0
    else
      var colAmt :=
        if cols[0] <= 0 then 0
        else
          var clamped := Min(cols[0], line3e);
          var ratioBps := RoundRatio(clamped * 10000, line3e);
          RoundRatio(line3c * ratioBps, 10000);
      colAmt + SumColumnLine3gFourDecimal(cols[1..], line3c, line3e)
  }

  // Form 1116 Line 3g: pro rata share of other deductions = line3c * (line3d / line3e)
  // Under ExactRationalProduct (statutory default): exact aggregate ratio.
  // Under FourDecimalRatio (Form 1116 printed form): per-column 4-decimal Line 3f ratio.
  // [irs-1116-face-2025::sec::face-part-i::b01]
  function Clause_1116_Line3g(b: BasketInput, p: Policy): Dollars {
    if b.line3eGrossAllSources <= 0 then 0
    else match p.line19RatioMode
      case ExactRationalProduct =>
        if b.line3dGrossForeignForRatio <= 0 then 0
        else
          var clampedNum := Min(b.line3dGrossForeignForRatio, b.line3eGrossAllSources);
          RoundRatio(b.line3cOtherDeductions * clampedNum, b.line3eGrossAllSources)
      case FourDecimalRatio =>
        var cols := if |b.columnLine3d| > 0 then b.columnLine3d else [b.line3dGrossForeignForRatio];
        SumColumnLine3gFourDecimal(cols, b.line3cOtherDeductions, b.line3eGrossAllSources)
  }

  // Form 1116 Line 6: total deductions and losses = 2 + 3g + 4a + 4b + 5
  // [irs-1116-face-2025::sec::face-part-i::b02]
  function Clause_1116_Line6(b: BasketInput, p: Policy): Dollars {
    b.line2DefinitelyRelated +
    Clause_1116_Line3g(b, p) +
    b.line4aHomeMortgageInt +
    b.line4bOtherInterest +
    b.line5ForeignLosses
  }

  // Form 1116 Line 7 (carried to Line 15): line 1a - line 6
  // [irs-1116-face-2025::sec::face-part-i::b02]
  function Clause_1116_Line7(f: Facts, b: BasketInput, p: Policy): Dollars {
    Clause_1116_Line1a(f, b, p) - Clause_1116_Line6(b, p)
  }

  // High-taxed income test: foreign tax > highest US tax imposed on net item income
  // [irs-1116-inst-2025::sec::categories-of-income::b03]
  predicate Clause_904_d2_IsHighTaxedIncome(
    netItemIncome: Dollars,
    foreignTaxOnItem: Dollars,
    maxUsRateBps: BasisPoints
  )
    requires 0 <= maxUsRateBps <= 10000
  {
    netItemIncome > 0 &&
    foreignTaxOnItem > RoundRatio(netItemIncome * maxUsRateBps, 10000)
  }

  // P.L. 119-21 § 960(d)(4) — 10% disallowance on § 959(a) PTI from § 951A(a)
  // [irs-1116-inst-2025::sec::what-s-new::b01]
  function Clause_960_d4_Disallowance(b: BasketInput): Dollars {
    if b.isSec959aFrom951A then RoundRatio(b.sec959aTaxesPaid * SEC_960D4_DISALLOW_BPS, 10000)
    else 0
  }

  // § 904(c) — Effective carry-in allowed on Form 1116 Line 10
  // § 951A category income CANNOT carry back or carry over (§ 904(c), last sentence)!
  // [usc-26-2025::sec::s904::c-p2] [irs-1116-face-2025::sec::face-part-iii::b01]
  function Clause_904_c_AllowedLine10(b: BasketInput): Dollars {
    if b.category == Sec951A || b.category == Sec901j then 0
    else b.line10CarryIn
  }

  // Form 1116 Line 11: Line 9 + allowed Line 10
  // [irs-1116-face-2025::sec::face-part-iii::b01]
  function Clause_1116_Line11(b: BasketInput): Dollars {
    b.line9TaxesPaidOrAccrued + Clause_904_c_AllowedLine10(b)
  }

  // Form 1116 Line 14: available foreign taxes = Pos(line11 - line12Reduction - sec960d4 + line13Reclass)
  // Note: § 901(j) sanctioned countries get 0 creditable taxes.
  // [irs-1116-face-2025::sec::face-part-iii::b01] [irs-1116-inst-2025::sec::categories-of-income::b04]
  function Clause_1116_Line14(b: BasketInput): Dollars {
    if b.category == Sec901j then 0
    else
      Pos(
        Clause_1116_Line11(b)
        - b.line12TaxReduction
        - Clause_960_d4_Disallowance(b)
        + b.highTaxKickoutTaxReclass
      )
  }

  // Form 1116 Line 17: net foreign-source taxable income = line 15 (= line 7) + line 16
  // [irs-1116-face-2025::sec::face-part-iii::b01]
  function Clause_1116_Line17(f: Facts, b: BasketInput, p: Policy): Dollars {
    Clause_1116_Line7(f, b, p) + b.line16Adjustments
  }

  // Form 1116 Line 18: worldwide taxable income (TY 2025 P.L. 119-21 § 151(d)(5)(C) add-back
  // minus § 904(b)(2)(B)(ii) Worksheet for Line 18 worldwide QDCG rate differential reduction)
  function Clause_1116_Line18(f: Facts, p: Policy): Dollars {
    var line1 :=
      if f.isEstateOrTrust then f.form1040Line11bMinus14
      else match p.seniorDedMode
        case AddBackSeniorDeduction => f.form1040Line11bMinus14 + f.schedule1ALine37SeniorDed
        case LiteralTaxableIncomeNoAddBack => f.form1040Line11bMinus14;
    var qdcgReduction := Clause_904_b2_Line18_QdcgReduction(f, p);
    Pos(line1 - qdcgReduction)
  }

  // § 904(a) / Form 1116 Lines 19 & 21: basket limitation
  // Clamps foreign taxable income to [0, worldwide]; if worldwide <= 0 or net foreign <= 0, returns 0.
  // [usc-26-2025::sec::s904::a] [irs-1116-face-2025::sec::face-part-iii::b02]
  function Clause_904_a_LimitationForMode(
    regularTax: Dollars,
    netForeign: Dollars,
    worldwide: Dollars,
    mode: Line19RatioMode
  ): Dollars
    requires regularTax >= 0
  {
    if netForeign <= 0 || worldwide <= 0 then 0
    else
      var clamped := Min(netForeign, worldwide);
      match mode
        case ExactRationalProduct =>
          RoundRatio(regularTax * clamped, worldwide)
        case FourDecimalRatio =>
          var ratioBps := RoundRatio(clamped * 10000, worldwide);
          RoundRatio(regularTax * ratioBps, 10000)
  }

  function Clause_1116_Line21(f: Facts, b: BasketInput, p: Policy): Dollars {
    Clause_904_a_LimitationForMode(
      Clause_901_a_RegularTaxBase(f),
      Clause_1116_Line17(f, b, p),
      Clause_1116_Line18(f, p),
      p.line19RatioMode
    )
  }

  // Form 1116 Line 23: Line 21 + Line 22 (§ 960(c) increase)
  // [irs-1116-face-2025::sec::face-part-iii::b02]
  function Clause_1116_Line23(f: Facts, b: BasketInput, p: Policy): Dollars {
    Clause_1116_Line21(f, b, p) + b.line22Sec960cIncrease
  }

  // Form 1116 Line 24: Min(line 14, line 23); 0 for sanctioned countries (§ 901(j))
  // [irs-1116-face-2025::sec::face-part-iii::b02] [irs-1116-inst-2025::sec::categories-of-income::b04]
  function Clause_1116_Line24(f: Facts, b: BasketInput, p: Policy): Dollars {
    if b.category == Sec901j then 0
    else Min(Clause_1116_Line14(b), Clause_1116_Line23(f, b, p))
  }

  // § 904(c) excess foreign tax generated for carryover pool in current year
  // [usc-26-2025::sec::s904::c] [usc-26-2025::sec::s904::c-p2]
  function Clause_904_c_ExcessTaxPool(f: Facts, b: BasketInput, p: Policy): Dollars {
    if b.category == Sec951A || b.category == Sec901j then 0
    else Pos(Clause_1116_Line14(b) - Clause_1116_Line23(f, b, p))
  }

  // Expected BasketResult for a given input
  function ComputeBasketResult(f: Facts, b: BasketInput, p: Policy): BasketResult {
    BasketResult(
      b.category,
      Clause_1116_Line1a(f, b, p),
      Clause_1116_Line3g(b, p),
      Clause_1116_Line6(b, p),
      Clause_1116_Line7(f, b, p),
      Clause_1116_Line11(b),
      Clause_1116_Line14(b),
      Clause_1116_Line17(f, b, p),
      Clause_1116_Line18(f, p),
      Clause_1116_Line21(f, b, p),
      Clause_1116_Line23(f, b, p),
      Clause_1116_Line24(f, b, p),
      Clause_904_c_ExcessTaxPool(f, b, p)
    )
  }

  function ComputeAllBaskets(f: Facts, bs: seq<BasketInput>, p: Policy): seq<BasketResult> {
    if |bs| == 0 then []
    else [ComputeBasketResult(f, bs[0], p)] + ComputeAllBaskets(f, bs[1..], p)
  }

  function SumBasketCredits(rs: seq<BasketResult>): Dollars {
    if |rs| == 0 then 0 else rs[0].line24AllowedBasketCredit + SumBasketCredits(rs[1..])
  }

  function SumBasketAvailableTaxes(bs: seq<BasketInput>): Dollars {
    if |bs| == 0 then 0 else Clause_1116_Line14(bs[0]) + SumBasketAvailableTaxes(bs[1..])
  }

  // Total available creditable taxes under current election path
  function TotalAvailableTaxes(f: Facts): Dollars {
    if !f.electsForeignTaxCredit then 0
    else if Clause_904_j_Eligible(f) then Pos(f.sec904jTaxesPaidGross - f.sec904jLine12Reduction)
    else SumBasketAvailableTaxes(f.baskets)
  }

  // § 904(c) carryback/carryover conservation predicate for one basket
  // [usc-26-2025::sec::s904::c] [usc-26-2025::sec::s904::c-p2]
  predicate BasketCarryObeys(f: Facts, b: BasketInput, p: Policy) {
    var c := b.carryLedger;
    var expectedCarryIn := Clause_904_c_AllowedLine10(b);
    var expectedExcess := Clause_904_c_ExcessTaxPool(f, b, p);
    // Line 10 must match carry ledger (0 for Sec951A / Sec901j)
    (b.category == Sec951A || b.category == Sec901j ==>
      b.line10CarryIn == 0 &&
      c.carriedBack1Year == 0 &&
      c.carriedForward10Years == 0) &&
    c.carryInFromPriorYears == expectedCarryIn &&
    c.excessCurrentYearTax == expectedExcess &&
    // Conservation: excess generated == carried back + carried forward + expired/disallowed
    c.carriedBack1Year + c.carriedForward10Years + c.expiredOrDisallowed == c.excessCurrentYearTax
  }

  // § 904(d)(2)(F) high-taxed passive income kickout consistency predicate
  predicate BasketHighTaxObeys(b: BasketInput, p: Policy)
    requires ValidPolicy(p)
  {
    b.hasHighTaxedPassiveItem ==>
      Clause_904_d2_IsHighTaxedIncome(b.highTaxItemNetIncome, b.highTaxItemForeignTax, p.maxUsTaxRateBps)
  }

  // =========================================================================
  // 6. Declarative Return-Compliance Specification
  // =========================================================================

  predicate BasketsObey(f: Facts, bs: seq<BasketInput>, rs: seq<BasketResult>, p: Policy)
    requires ValidPolicy(p)
  {
    |rs| == |bs| &&
    (|bs| == 0 ||
      (rs[0] == ComputeBasketResult(f, bs[0], p) &&
       BasketCarryObeys(f, bs[0], p) &&
       BasketHighTaxObeys(bs[0], p) &&
       BasketsObey(f, bs[1..], rs[1..], p)))
  }

  predicate ReturnObeys_ForeignTaxCredit(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f) && ValidPolicy(p)
  {
    var regTax := Clause_901_a_RegularTaxBase(f);
    Clause_901_b_EligibleTaxpayerClass(f.taxpayerClass) &&
    if !f.electsForeignTaxCredit then
      !r.usesSec904jExemption &&
      |r.basketResults| == 0 &&
      r.line32SumOfBaskets == 0 &&
      r.line33CappedAtRegularTax == 0 &&
      r.finalFtc == 0
    else if Clause_904_j_Eligible(f) then
      // § 904(j) direct credit: no Form 1116, no carryovers to/from election year
      r.usesSec904jExemption &&
      !f.sec904jHasCarryoverInOrOut &&
      |r.basketResults| == 0 &&
      r.line32SumOfBaskets == Pos(f.sec904jTaxesPaidGross - f.sec904jLine12Reduction) &&
      r.line33CappedAtRegularTax == Clause_904_j_1_DirectCredit(f) &&
      r.finalFtc == Pos(r.line33CappedAtRegularTax - f.line34BoycottReduction)
    else
      // Standard Form 1116 basket-by-basket path
      var expectedResults := ComputeAllBaskets(f, f.baskets, p);
      var line32 := SumBasketCredits(expectedResults);
      var line33 := Min(regTax, line32);
      var line35 := Pos(line33 - f.line34BoycottReduction);
      !r.usesSec904jExemption &&
      BasketsObey(f, f.baskets, r.basketResults, p) &&
      r.line32SumOfBaskets == line32 &&
      r.line33CappedAtRegularTax == line33 &&
      r.finalFtc == line35
  }

  // =========================================================================
  // 7. Runtime Checker Helpers (Dafny 4.11 safe — avoids Reaches_aux crashes)
  // =========================================================================

  function CheckEq(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(statute, clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function CheckBoolEq(
    statute: string,
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation>
    ensures |CheckBoolEq(statute, clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then []
    else [ClauseViolation(statute, clause, reason, if expected then 1 else 0, if actual then 1 else 0)]
  }

  function CheckCond(
    statute: string,
    clause: string,
    reason: string,
    cond: bool,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckCond(statute, clause, reason, cond, expected, actual)| == 0 <==> cond
  {
    if cond then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function CheckBasket(f: Facts, b: BasketInput, r: BasketResult, p: Policy): seq<ClauseViolation>
    requires ValidPolicy(p)
    ensures |CheckBasket(f, b, r, p)| == 0 ==>
      r == ComputeBasketResult(f, b, p) && BasketCarryObeys(f, b, p) && BasketHighTaxObeys(b, p)
  {
    var exp := ComputeBasketResult(f, b, p);
    var c := b.carryLedger;
    var expectedCarryIn := Clause_904_c_AllowedLine10(b);
    var carryBanOk :=
      !(b.category == Sec951A || b.category == Sec901j) ||
      (b.line10CarryIn == 0 && c.carriedBack1Year == 0 && c.carriedForward10Years == 0);
    var highTaxOk := BasketHighTaxObeys(b, p);
    CheckCond("IRC 904(d)(1)", "basket-category", "Basket category mismatch", r.category == exp.category, 0, 1) +
    CheckEq("IRC 904(b)(2)", "1116-line-1a", "Foreign gross income / QDCG adjustment mismatch", exp.line1aGrossForeign, r.line1aGrossForeign) +
    CheckEq("Form 1116", "1116-line-3g", "Pro rata share of other deductions mismatch", exp.line3gProRataOtherDed, r.line3gProRataOtherDed) +
    CheckEq("Form 1116", "1116-line-6", "Total deductions and losses mismatch", exp.line6TotalDeductions, r.line6TotalDeductions) +
    CheckEq("Form 1116", "1116-line-7", "Net foreign taxable income before adjustments mismatch", exp.line7NetBeforeAdj, r.line7NetBeforeAdj) +
    CheckEq("IRC 904(c)", "1116-line-11", "Foreign taxes paid plus allowed carry-in mismatch", exp.line11TaxesPlusCarry, r.line11TaxesPlusCarry) +
    CheckEq("IRC 901/904", "1116-line-14", "Total foreign taxes available for credit mismatch", exp.line14AvailableTaxes, r.line14AvailableTaxes) +
    CheckEq("IRC 904(a)", "1116-line-17", "Net foreign-source taxable income mismatch", exp.line17NetForeignTaxable, r.line17NetForeignTaxable) +
    CheckEq("IRC 904(a)/(b)(2)", "1116-line-18", "Worldwide taxable income (incl. § 151(d)(5)(C) add-back and § 904(b)(2)(B)(ii) QDCG adjustment) mismatch", exp.line18WorldwideTaxable, r.line18WorldwideTaxable) +
    CheckEq("IRC 904(a)", "1116-line-21", "Basket limitation mismatch", exp.line21Limitation, r.line21Limitation) +
    CheckEq("IRC 960(c)", "1116-line-23", "Basket limitation with § 960(c) increase mismatch", exp.line23LimitationWith960c, r.line23LimitationWith960c) +
    CheckEq("IRC 904(a)", "1116-line-24", "Allowed basket credit mismatch", exp.line24AllowedBasketCredit, r.line24AllowedBasketCredit) +
    CheckEq("IRC 904(c)", "carryover-pool", "Excess foreign tax carryover pool mismatch", exp.excessTaxCarryoverPool, r.excessTaxCarryoverPool) +
    CheckCond("IRC 904(c)", "carryover-ban-951a-901j", "§ 951A and § 901(j) baskets forbid carryback/carryover", carryBanOk, 0, b.line10CarryIn + c.carriedBack1Year + c.carriedForward10Years) +
    CheckEq("IRC 904(c)", "carryover-in", "Carryover ledger carry-in must match Line 10", expectedCarryIn, c.carryInFromPriorYears) +
    CheckEq("IRC 904(c)", "carryover-excess", "Carryover ledger excess must match current year excess", exp.excessTaxCarryoverPool, c.excessCurrentYearTax) +
    CheckEq("IRC 904(c)", "carryover-conservation", "Excess tax must equal carryback + carryforward + expired/disallowed", c.excessCurrentYearTax, c.carriedBack1Year + c.carriedForward10Years + c.expiredOrDisallowed) +
    CheckCond("IRC 904(d)(2)(F)", "high-tax-kickout", "Flagged high-taxed passive item must satisfy foreign tax > max US rate test", highTaxOk, 1, 0)
  }

  function CheckBaskets(f: Facts, bs: seq<BasketInput>, rs: seq<BasketResult>, p: Policy): seq<ClauseViolation>
    requires ValidPolicy(p)
    ensures |CheckBaskets(f, bs, rs, p)| == 0 ==> BasketsObey(f, bs, rs, p)
  {
    if |bs| != |rs| then
      [ClauseViolation("Form 1116", "basket-count", "Number of Form 1116 basket results must match inputs", |bs|, |rs|)]
    else if |bs| == 0 then
      []
    else
      CheckBasket(f, bs[0], rs[0], p) + CheckBaskets(f, bs[1..], rs[1..], p)
  }

  function Check_ForeignTaxCredit(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f) && ValidPolicy(p)
    ensures |Check_ForeignTaxCredit(f, p, r)| == 0 ==> ReturnObeys_ForeignTaxCredit(f, p, r)
  {
    var regTax := Clause_901_a_RegularTaxBase(f);
    var classCheck := CheckCond("IRC 901(b)", "taxpayer-class", "Taxpayer class must be eligible under § 901(b)(1)-(5)", Clause_901_b_EligibleTaxpayerClass(f.taxpayerClass), 1, 0);
    classCheck +
    if !f.electsForeignTaxCredit then
      CheckBoolEq("IRC 901(a)", "sec904j-flag", "No FTC elected; § 904(j) flag must be false", false, r.usesSec904jExemption) +
      CheckEq("IRC 901(a)", "basket-count", "No FTC elected; no Form 1116 baskets allowed", 0, |r.basketResults|) +
      CheckEq("IRC 901(a)", "line-32", "No FTC elected; Line 32 must be 0", 0, r.line32SumOfBaskets) +
      CheckEq("IRC 901(a)", "line-33", "No FTC elected; Line 33 must be 0", 0, r.line33CappedAtRegularTax) +
      CheckEq("IRC 901(a)", "line-35", "No FTC elected; final FTC must be 0", 0, r.finalFtc)
    else if Clause_904_j_Eligible(f) then
      var netCreditable := Pos(f.sec904jTaxesPaidGross - f.sec904jLine12Reduction);
      var capped := Clause_904_j_1_DirectCredit(f);
      var finalExp := Pos(capped - f.line34BoycottReduction);
      CheckBoolEq("IRC 904(j)", "sec904j-flag", "§ 904(j) exemption elected and eligible", true, r.usesSec904jExemption) +
      CheckBoolEq("IRC 904(j)(1)", "sec904j-no-carry", "§ 904(j) forbids carryback/carryover to or from election year", false, f.sec904jHasCarryoverInOrOut) +
      CheckEq("IRC 904(j)", "basket-count", "No Form 1116 baskets under § 904(j)", 0, |r.basketResults|) +
      CheckEq("IRC 904(j)", "line-32", "§ 904(j) total creditable tax mismatch", netCreditable, r.line32SumOfBaskets) +
      CheckEq("IRC 904(j)(1) [" + SEC904J_CAP_OVERRIDE.id + "]", "line-33", "§ 904(j) direct credit cap mismatch", capped, r.line33CappedAtRegularTax) +
      CheckEq("Form 1116", "line-35", "Final FTC after boycott reduction mismatch", finalExp, r.finalFtc)
    else
      var expectedResults := ComputeAllBaskets(f, f.baskets, p);
      var line32 := SumBasketCredits(expectedResults);
      var line33 := Min(regTax, line32);
      var line35 := Pos(line33 - f.line34BoycottReduction);
      CheckBoolEq("IRC 904(j)", "sec904j-flag", "§ 904(j) exemption not eligible or not elected", false, r.usesSec904jExemption) +
      CheckBaskets(f, f.baskets, r.basketResults, p) +
      CheckEq("Form 1116", "line-32", "Part IV Line 32 sum of basket credits mismatch", line32, r.line32SumOfBaskets) +
      CheckEq("IRC 904(a)", "line-33", "Part IV Line 33 regular-tax cap mismatch", line33, r.line33CappedAtRegularTax) +
      CheckEq("Form 1116", "line-35", "Part IV Line 35 final FTC mismatch", line35, r.finalFtc)
  }

  function Check_ForeignTaxCredit_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_ForeignTaxCredit_Default(f, r)| == 0 ==> ReturnObeys_ForeignTaxCredit(f, DEFAULT_POLICY, r)
  {
    Check_ForeignTaxCredit(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // 8. Machine-Checked Z3 Proofs (Soundness, Uniqueness, Bounds, Monotonicity,
  //    Exceptions, Carryover Conservation, Conflict Divergence & Boundary)
  // =========================================================================

  // Helper lemma: BasketsObey implies exact equality to ComputeAllBaskets
  lemma BasketsObeyDeterminesResults(f: Facts, bs: seq<BasketInput>, rs: seq<BasketResult>, p: Policy)
    requires ValidPolicy(p)
    requires BasketsObey(f, bs, rs, p)
    ensures rs == ComputeAllBaskets(f, bs, p)
  {
    if |bs| > 0 {
      BasketsObeyDeterminesResults(f, bs[1..], rs[1..], p);
    }
  }

  // Helper lemma: RoundRatio(x * d, d) == x for d > 0 (avoids Z3 nonlinear timeout)
  lemma RoundRatioMulSelf(x: int, d: int)
    requires d > 0
    ensures RoundRatio(x * d, d) == x
  {
    var den := 2 * d;
    var num := 2 * (x * d) + d;
    assert num == x * den + d;
    var q := num / den;
    var r := num % den;
    assert q * den + r == num;
    assert 0 <= r < den;
    assert 0 <= d < den;
    if q > x {
      assert (q - x) >= 1;
      assert (q - x) * den >= den;
      assert false;
    } else if q < x {
      assert (x - q) >= 1;
      assert (x - q) * den >= den;
      assert false;
    }
  }

  // Helper lemma: Non-negativity of Clause_904_a_LimitationForMode
  lemma LimitationNonNegAndBounded(regularTax: Dollars, netForeign: Dollars, worldwide: Dollars, mode: Line19RatioMode)
    requires regularTax >= 0
    ensures 0 <= Clause_904_a_LimitationForMode(regularTax, netForeign, worldwide, mode) <= regularTax
  {
    if netForeign > 0 && worldwide > 0 {
      var clamped := Min(netForeign, worldwide);
      assert 0 < clamped <= worldwide;
      match mode {
        case ExactRationalProduct =>
          RoundRatioNonNeg(regularTax * clamped, worldwide);
          RoundRatioMonotone(regularTax * clamped, regularTax * worldwide, worldwide);
          RoundRatioMulSelf(regularTax, worldwide);
        case FourDecimalRatio =>
          RoundRatioNonNeg(clamped * 10000, worldwide);
          RoundRatioMonotone(clamped * 10000, worldwide * 10000, worldwide);
          var ratioBps := RoundRatio(clamped * 10000, worldwide);
          RoundRatioMulSelf(10000, worldwide);
          assert 0 <= ratioBps <= 10000;
          RoundRatioNonNeg(regularTax * ratioBps, 10000);
          RoundRatioMonotone(regularTax * ratioBps, regularTax * 10000, 10000);
          RoundRatioMulSelf(regularTax, 10000);
      }
    }
  }

  // Helper lemma: Each basket credit is bounded in [0, line14AvailableTaxes]
  lemma BasketCreditBoundedByAvailable(f: Facts, b: BasketInput, p: Policy)
    requires ValidFacts(f) && ValidBasketInput(b) && ValidPolicy(p)
    ensures 0 <= Clause_1116_Line24(f, b, p) <= Clause_1116_Line14(b)
  {
    var regTax := Clause_901_a_RegularTaxBase(f);
    LimitationNonNegAndBounded(regTax, Clause_1116_Line17(f, b, p), Clause_1116_Line18(f, p), p.line19RatioMode);
  }

  // Helper lemma: Sum of basket credits is in [0, sum of basket available taxes]
  lemma SumBasketCreditsBounded(f: Facts, bs: seq<BasketInput>, p: Policy)
    requires ValidFacts(f) && ValidPolicy(p)
    requires forall i :: 0 <= i < |bs| ==> ValidBasketInput(bs[i])
    ensures 0 <= SumBasketCredits(ComputeAllBaskets(f, bs, p)) <= SumBasketAvailableTaxes(bs)
  {
    if |bs| > 0 {
      BasketCreditBoundedByAvailable(f, bs[0], p);
      SumBasketCreditsBounded(f, bs[1..], p);
    }
  }

  // Theorem 1: Soundness (standalone theorem echoing Checker postcondition)
  lemma Check_ForeignTaxCredit_Sound(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f) && ValidPolicy(p)
    ensures |Check_ForeignTaxCredit(f, p, r)| == 0 ==> ReturnObeys_ForeignTaxCredit(f, p, r)
  {}

  // Theorem 2: Uniqueness (no loophole — compliant return snapshot is unique)
  lemma AllowedCreditIsUnique(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f) && ValidPolicy(p)
    requires ReturnObeys_ForeignTaxCredit(f, p, r1)
    requires ReturnObeys_ForeignTaxCredit(f, p, r2)
    ensures r1 == r2
  {
    if f.electsForeignTaxCredit && !Clause_904_j_Eligible(f) {
      BasketsObeyDeterminesResults(f, f.baskets, r1.basketResults, p);
      BasketsObeyDeterminesResults(f, f.baskets, r2.basketResults, p);
    }
  }

  // Theorem 3: Statutory Bounds — 0 <= finalFtc <= Min(totalAvailableTax, usTaxBeforeFtc)
  lemma AllowedCreditBounds(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f) && ValidPolicy(p)
    requires ReturnObeys_ForeignTaxCredit(f, p, r)
    ensures 0 <= r.finalFtc <= Min(TotalAvailableTaxes(f), Clause_901_a_RegularTaxBase(f))
  {
    if f.electsForeignTaxCredit && !Clause_904_j_Eligible(f) {
      SumBasketCreditsBounded(f, f.baskets, p);
    }
  }

  // Theorem 4: Per-basket § 904(c) carryover conservation + § 951A/§ 901(j) prohibition
  lemma CarryoverConservation(f: Facts, b: BasketInput, p: Policy)
    requires ValidFacts(f) && ValidBasketInput(b) && ValidPolicy(p)
    requires BasketCarryObeys(f, b, p)
    ensures b.carryLedger.carriedBack1Year + b.carryLedger.carriedForward10Years + b.carryLedger.expiredOrDisallowed
            == b.carryLedger.excessCurrentYearTax
    ensures (b.category == Sec951A || b.category == Sec901j) ==>
            b.line10CarryIn == 0 &&
            b.carryLedger.carriedBack1Year == 0 &&
            b.carryLedger.carriedForward10Years == 0 &&
            b.carryLedger.excessCurrentYearTax == 0
  {}

  // Theorem 5: Monotonicity of § 904(a) limitation in foreign taxable income
  lemma BasketLimitationMonotoneInForeignIncome(
    regularTax: Dollars,
    foreign1: Dollars,
    foreign2: Dollars,
    worldwide: Dollars,
    mode: Line19RatioMode
  )
    requires regularTax >= 0 && foreign1 <= foreign2
    ensures Clause_904_a_LimitationForMode(regularTax, foreign1, worldwide, mode)
            <= Clause_904_a_LimitationForMode(regularTax, foreign2, worldwide, mode)
  {
    if worldwide > 0 && foreign2 > 0 {
      var c2 := Min(foreign2, worldwide);
      if foreign1 <= 0 {
        LimitationNonNegAndBounded(regularTax, foreign2, worldwide, mode);
      } else {
        var c1 := Min(foreign1, worldwide);
        assert c1 <= c2;
        match mode {
          case ExactRationalProduct =>
            RoundRatioMonotone(regularTax * c1, regularTax * c2, worldwide);
          case FourDecimalRatio =>
            RoundRatioMonotone(c1 * 10000, c2 * 10000, worldwide);
            var r1 := RoundRatio(c1 * 10000, worldwide);
            var r2 := RoundRatio(c2 * 10000, worldwide);
            RoundRatioMonotone(regularTax * r1, regularTax * r2, 10000);
        }
      }
    }
  }

  // Theorem 6: Monotonicity of § 904(a) limitation in regular US tax
  lemma BasketLimitationMonotoneInTax(
    tax1: Dollars,
    tax2: Dollars,
    netForeign: Dollars,
    worldwide: Dollars,
    mode: Line19RatioMode
  )
    requires 0 <= tax1 <= tax2
    ensures Clause_904_a_LimitationForMode(tax1, netForeign, worldwide, mode)
            <= Clause_904_a_LimitationForMode(tax2, netForeign, worldwide, mode)
  {
    if netForeign > 0 && worldwide > 0 {
      var clamped := Min(netForeign, worldwide);
      match mode {
        case ExactRationalProduct =>
          RoundRatioMonotone(tax1 * clamped, tax2 * clamped, worldwide);
        case FourDecimalRatio =>
          var ratioBps := RoundRatio(clamped * 10000, worldwide);
          RoundRatioNonNeg(clamped * 10000, worldwide);
          RoundRatioMonotone(tax1 * ratioBps, tax2 * ratioBps, 10000);
      }
    }
  }

  // Theorem 7: § 901(j) sanctioned countries always yield $0 credit
  lemma SanctionedCountryZeroCredit(f: Facts, b: BasketInput, p: Policy)
    requires b.category == Sec901j
    ensures Clause_1116_Line14(b) == 0
    ensures Clause_1116_Line24(f, b, p) == 0
    ensures Clause_904_c_ExcessTaxPool(f, b, p) == 0
  {}

  // Theorem 8: § 904(j)(3)(A)(i) exception — high-taxed passive income still qualifies for § 904(j)
  lemma HighTaxKickoutStillEligibleFor904j(f: Facts)
    requires f.electsForeignTaxCredit && !f.isEstateOrTrust
    requires f.allForeignIncomeIsQualPassive && f.allIncomeOnPayeeStatement && f.allTaxesOnPayeeStatement
    requires f.electsSec904j
    requires f.sec904jTaxesPaidGross <= Clause_904_j_2B_Threshold(f.filingStatus)
    requires exists i :: 0 <= i < |f.baskets| &&
               f.baskets[i].hasHighTaxedPassiveItem &&
               Clause_904_d2_IsHighTaxedIncome(
                 f.baskets[i].highTaxItemNetIncome,
                 f.baskets[i].highTaxItemForeignTax,
                 DEFAULT_MAX_US_RATE_BPS
               )
    ensures Clause_904_j_Eligible(f)
  {}

  // Theorem 9: § 904(b)(2) QDCG adjustment exception preserves full unadjusted foreign QDCG and Line 18
  lemma QdcgAdjustmentExceptionEliminatesHaircut(f: Facts, q: ForeignQdcgBreakdown, p: Policy)
    requires Clause_904_b2_QualifiesForException(f)
    requires f.electsQdcgAdjustmentException
    ensures Clause_904_b2_Line1aQdcg(f, q, p)
            == q.rate0Amount + q.rate15Amount + q.rate20Amount + q.rate25Amount + q.rate28Amount + q.form4952Line4g
    ensures Clause_904_b2_Line18_QdcgReduction(f, p) == 0
  {}

  // Theorem 9b: § 904(b)(2)(B)(ii) Form 1116 Worksheet for Line 18 exact rate-differential reductions
  lemma Line18QdcgReductionNonNegAndExact(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures Clause_904_b2_Line18_QdcgReduction(f, p) >= 0
    ensures Clause_904_b2_Line18_Reduction28(100000, FourDigitInstructionFactors) == 24320
    ensures Clause_904_b2_Line18_Reduction25(100000, FourDigitInstructionFactors) == 32430
    ensures Clause_904_b2_Line18_Reduction20(100000, FourDigitInstructionFactors) == 45950
    ensures Clause_904_b2_Line18_Reduction15(100000, FourDigitInstructionFactors) == 59460
    ensures Clause_904_b2_Line18_Reduction20(100000, FourDigitInstructionFactors)
            + Clause_904_b2_Adjust20(100000, FourDigitInstructionFactors) == 100000
    ensures Clause_904_b2_Line18_Reduction15(100000, FourDigitInstructionFactors)
            + Clause_904_b2_Adjust15(100000, FourDigitInstructionFactors) == 100000
    ensures Clause_904_b2_Line18_Reduction25(100000, FourDigitInstructionFactors)
            + Clause_904_b2_Adjust25(100000, FourDigitInstructionFactors) == 100000
    ensures Clause_904_b2_Line18_Reduction28(100000, FourDigitInstructionFactors)
            + Clause_904_b2_Adjust28(100000, FourDigitInstructionFactors) == 100000
  {
    var w := f.worldwideQdcg;
    RoundRatioNonNeg(w.rate28Amount * LINE18_REDUCTION_28_NUM_4DP, QDCG_FACTOR_DEN_4DP);
    RoundRatioNonNeg(w.rate28Amount * LINE18_REDUCTION_28_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT);
    RoundRatioNonNeg(w.rate25Amount * LINE18_REDUCTION_25_NUM_4DP, QDCG_FACTOR_DEN_4DP);
    RoundRatioNonNeg(w.rate25Amount * LINE18_REDUCTION_25_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT);
    RoundRatioNonNeg(w.rate20Amount * LINE18_REDUCTION_20_NUM_4DP, QDCG_FACTOR_DEN_4DP);
    RoundRatioNonNeg(w.rate20Amount * LINE18_REDUCTION_20_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT);
    RoundRatioNonNeg(w.rate15Amount * LINE18_REDUCTION_15_NUM_4DP, QDCG_FACTOR_DEN_4DP);
    RoundRatioNonNeg(w.rate15Amount * LINE18_REDUCTION_15_EXACT_NUM, QDCG_TOP_ORDINARY_RATE_PCT);
  }

  // Theorem 10: § 904(j) MFJ ($600) strictly dominates non-MFJ ($300) threshold
  lemma Sec904jMfjThresholdDominates(status: FilingStatus)
    requires status != MFJ
    ensures Clause_904_j_2B_Threshold(status) == 300
    ensures Clause_904_j_2B_Threshold(MFJ) == 600
    ensures Clause_904_j_2B_Threshold(status) < Clause_904_j_2B_Threshold(MFJ)
  {}

  // --- RuleChoice Divergence & Boundary Lemmas ---

  // Conflict 1 (901-904-SENIOR-DED-2025): Diverges at $6,000 senior deduction; agrees at $0
  lemma SeniorDedRuleDivergesAt6000(f: Facts)
    requires !f.isEstateOrTrust && !f.qdcgAdjustmentTriggered
    requires f.form1040Line11bMinus14 == 100000 && f.schedule1ALine37SeniorDed == 6000
    ensures Clause_1116_Line18(f, Policy(AddBackSeniorDeduction, FourDigitInstructionFactors, ExactRationalProduct, DEFAULT_MAX_US_RATE_BPS))
            != Clause_1116_Line18(f, Policy(LiteralTaxableIncomeNoAddBack, FourDigitInstructionFactors, ExactRationalProduct, DEFAULT_MAX_US_RATE_BPS))
  {}

  lemma SeniorDedRuleAgreesWhenZero(f: Facts, qm: QdcgFactorMode, lm: Line19RatioMode, rate: BasisPoints)
    requires f.schedule1ALine37SeniorDed == 0
    ensures Clause_1116_Line18(f, Policy(AddBackSeniorDeduction, qm, lm, rate))
            == Clause_1116_Line18(f, Policy(LiteralTaxableIncomeNoAddBack, qm, lm, rate))
  {}

  // Conflict 2 (904-QDCG-FACTOR-ROUND): Diverges at $100,000 of 15% QDCG (40540 vs 40541); agrees at $0
  lemma QdcgFactorRuleDivergesAt100k()
    ensures Clause_904_b2_Adjust15(100000, FourDigitInstructionFactors) == 40540
    ensures Clause_904_b2_Adjust15(100000, Exact37RateRatio) == 40541
    ensures Clause_904_b2_Adjust15(100000, FourDigitInstructionFactors)
            != Clause_904_b2_Adjust15(100000, Exact37RateRatio)
  {}

  lemma QdcgFactorRuleAgreesWhenZeroOrExempt(f: Facts, q: ForeignQdcgBreakdown)
    requires (q.rate15Amount == 0 && q.rate20Amount == 0 && q.rate25Amount == 0 && q.rate28Amount == 0) || !Clause_904_b2_MustAdjustQdcg(f)
    ensures Clause_904_b2_Line1aQdcg(f, q, Policy(AddBackSeniorDeduction, FourDigitInstructionFactors, ExactRationalProduct, DEFAULT_MAX_US_RATE_BPS))
            == Clause_904_b2_Line1aQdcg(f, q, Policy(AddBackSeniorDeduction, Exact37RateRatio, ExactRationalProduct, DEFAULT_MAX_US_RATE_BPS))
  {}

  // Conflict 3 (904-LINE19-RATIO-ROUND): Diverges on 1/3 of $100,000 ($33,333 vs $33,330); agrees at 0 and 1
  lemma Line19RatioRuleDivergesOnThirds()
    ensures Clause_904_a_LimitationForMode(100000, 1, 3, ExactRationalProduct) == 33333
    ensures Clause_904_a_LimitationForMode(100000, 1, 3, FourDecimalRatio) == 33330
    ensures Clause_904_a_LimitationForMode(100000, 1, 3, ExactRationalProduct)
            != Clause_904_a_LimitationForMode(100000, 1, 3, FourDecimalRatio)
  {}

  lemma Line19RatioRuleAgreesAtBoundaries(regularTax: Dollars, netForeign: Dollars, worldwide: Dollars)
    requires regularTax >= 0
    requires netForeign <= 0 || worldwide <= 0 || netForeign >= worldwide
    ensures Clause_904_a_LimitationForMode(regularTax, netForeign, worldwide, ExactRationalProduct)
            == Clause_904_a_LimitationForMode(regularTax, netForeign, worldwide, FourDecimalRatio)
  {
    if netForeign >= worldwide && worldwide > 0 {
      RoundRatioMulSelf(regularTax, worldwide);
      RoundRatioMulSelf(10000, worldwide);
      RoundRatioMulSelf(regularTax, 10000);
    }
  }

  // =========================================================================
  // 9. Statutory Subdivision Coverage Manifest (§§ 901, 904)
  // =========================================================================

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_901_a_RegularTaxBase", [IrsSourceIds.USC_s901__a, IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_iii__b02]),
      ClauseCitation("Clause_901_b_EligibleTaxpayerClass", [
        IrsSourceIds.USC_s901__b, IrsSourceIds.USC_s901__b_1, IrsSourceIds.USC_s901__b_2,
        IrsSourceIds.USC_s901__b_3, IrsSourceIds.USC_s901__b_4, IrsSourceIds.USC_s901__b_5
      ]),
      ClauseCitation("Clause_904_j_2B_Threshold", [IrsSourceIds.USC_s904__j_2, IrsSourceIds.CORPUS_irs_1116_inst_2025__publications_see_pub_514_foreign_tax_credit_for__b02]),
      ClauseCitation("Clause_904_j_Eligible", [IrsSourceIds.USC_s904__j_2, IrsSourceIds.USC_s904__j_3]),
      ClauseCitation("Clause_904_j_1_DirectCredit", [IrsSourceIds.USC_s904__j_1, IrsSourceIds.CORPUS_irs_1116_inst_2025__publications_see_pub_514_foreign_tax_credit_for__b03]),
      ClauseCitation("Clause_904_b2_ExceptionThreshold", [IrsSourceIds.CORPUS_irs_1116_inst_2025__qualified_dividends_and_capital_gain_tax__b01, IrsSourceIds.CORPUS_irs_1116_inst_2025__qualified_dividends_and_capital_gain_tax__b02, IrsSourceIds.CORPUS_irs_1116_inst_2025__schedule_d_filers__b02]),
      ClauseCitation("Clause_904_b2_TotalForeignQdcgForException", [IrsSourceIds.USC_s904__b_3, IrsSourceIds.USC_s904__b_3_A, IrsSourceIds.USC_s904__b_3_B, IrsSourceIds.CORPUS_irs_1116_inst_2025__schedule_d_filers__b03]),
      ClauseCitation("Clause_904_b2_TotalForeignQdcgAllBaskets", [IrsSourceIds.USC_s904__b_2, IrsSourceIds.CORPUS_irs_1116_inst_2025__qualified_dividends_and_capital_gain_tax__b02]),
      ClauseCitation("Clause_904_b2_QualifiesForException", [IrsSourceIds.CORPUS_irs_1116_inst_2025__qualified_dividends_and_capital_gain_tax__b01, IrsSourceIds.CORPUS_irs_1116_inst_2025__qualified_dividends_and_capital_gain_tax__b02, IrsSourceIds.CORPUS_irs_1116_inst_2025__schedule_d_filers__b02]),
      ClauseCitation("Clause_904_b2_MustAdjustQdcg", [IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.USC_s904__b_3_D, IrsSourceIds.CORPUS_irs_1116_inst_2025__qualified_dividends_and_capital_gain_tax__b01]),
      ClauseCitation("Clause_904_b2_Adjust15", [IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.USC_s904__b_3_E, IrsSourceIds.CORPUS_irs_1116_inst_2025__qualified_dividends_and_capital_gain_tax__b02]),
      ClauseCitation("Clause_904_b2_Adjust20", [IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.USC_s904__b_3_E, IrsSourceIds.CORPUS_irs_1116_inst_2025__qualified_dividends_and_capital_gain_tax__b02]),
      ClauseCitation("Clause_904_b2_Adjust25", [IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.USC_s904__b_2_C, IrsSourceIds.USC_s904__b_3_E]),
      ClauseCitation("Clause_904_b2_Adjust28", [IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.USC_s904__b_2_C, IrsSourceIds.USC_s904__b_3_E]),
      ClauseCitation("Clause_904_b2_Line1aQdcg", [IrsSourceIds.USC_s904__b_2_A, IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.CORPUS_irs_1116_inst_2025__qualified_dividends_and_capital_gain_tax__b03, IrsSourceIds.CORPUS_irs_1116_inst_2025__schedule_d_filers__b03]),
      ClauseCitation("Clause_904_b2_Line18_Reduction28", [IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.USC_s904__b_3_E]),
      ClauseCitation("Clause_904_b2_Line18_Reduction25", [IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.USC_s904__b_3_E]),
      ClauseCitation("Clause_904_b2_Line18_Reduction20", [IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.USC_s904__b_3_E]),
      ClauseCitation("Clause_904_b2_Line18_Reduction15", [IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.USC_s904__b_3_E]),
      ClauseCitation("Clause_904_b2_Line18_QdcgReduction", [IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.USC_s904__b_2_C]),
      ClauseCitation("Clause_1116_Line1a", [IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_1116_Line3g", [IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_1116_Line6", [IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_1116_Line7", [IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_904_d2_IsHighTaxedIncome", [IrsSourceIds.USC_s904__d_2_F, IrsSourceIds.CORPUS_irs_1116_inst_2025__categories_of_income__b03]),
      ClauseCitation("Clause_960_d4_Disallowance", [IrsSourceIds.CORPUS_irs_1116_inst_2025__what_s_new__b01]),
      ClauseCitation("Clause_904_c_AllowedLine10", [IrsSourceIds.USC_s904__c, IrsSourceIds.USC_s904__c_p2, IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_1116_Line11", [IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_1116_Line14", [IrsSourceIds.USC_s901__j_1, IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_1116_inst_2025__categories_of_income__b04]),
      ClauseCitation("Clause_1116_Line17", [IrsSourceIds.USC_s904__d_1, IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_1116_Line18", [IrsSourceIds.USC_s904__b_1, IrsSourceIds.USC_s904__b_2_B, IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_iii__b02, IrsSourceIds.CORPUS_irs_1116_inst_2025__what_s_new__b01]),
      ClauseCitation("Clause_904_a_LimitationForMode", [IrsSourceIds.USC_s904__a, IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_iii__b02]),
      ClauseCitation("Clause_1116_Line21", [IrsSourceIds.USC_s904__a, IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_iii__b02]),
      ClauseCitation("Clause_1116_Line23", [IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_iii__b02]),
      ClauseCitation("Clause_1116_Line24", [IrsSourceIds.USC_s901__j_1, IrsSourceIds.USC_s904__a, IrsSourceIds.CORPUS_irs_1116_face_2025__face_part_iii__b02]),
      ClauseCitation("Clause_904_c_ExcessTaxPool", [IrsSourceIds.USC_s904__c, IrsSourceIds.USC_s904__c_p2])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      // IRC § 901 out-of-scope subdivisions
      OutOfScopeBlock(IrsSourceIds.USC_s901__c, "Presidential reciprocity proclamation for alien residents is an executive-action determination outside Form 1116 arithmetic."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__c_1, "Presidential reciprocity factual finding regarding foreign country credit allowance is outside Form 1116 computation."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__c_2, "Presidential reciprocity diplomatic request condition is outside individual Form 1116 computation."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__c_3, "Presidential public-interest finding for alien resident reciprocity is outside Form 1116 computation."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__c_cont, "Presidential proclamation operative effect for alien residents is outside individual Form 1116 arithmetic."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__d, "DISC and former DISC dividend sourcing rules are specialized corporate export rules outside individual Form 1116 scope."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__e_1, "Foreign mineral income tax reduction is supplied upstream via Form 1116 Line 12 tax reduction."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__e_2, "Foreign mineral income statutory definition is handled upstream when populating Line 12 reductions."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__f, "Oil and gas extraction non-tax payment characterization is an upstream tax-eligibility determination."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__g_1, "Possessions corporation distribution tax disallowance is a corporate-level rule outside individual Form 1116 scope."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__g_2, "Possessions corporation definition applies only to corporate distributions under § 901(g)(1)."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__h, "IRC § 901(h) was repealed by P.L. 110-172 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__i, "Foreign tax subsidy disqualification is determined upstream before populating creditable Line 9 taxes."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__j_2, "Sanctioned-country designation criteria are determined upstream and passed as BasketCategory.Sec901j."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__j_3, "Deduction allowance under §§ 275/78 for § 901(j) denied taxes belongs to Schedule A / corporate deduction modules."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__j_4, "Treasury regulatory authority under § 901(j)(4) contains no self-executing return arithmetic."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__j_5, "Presidential waiver of § 901(j) sanctioned-country denial is an upstream country-classification input."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__k_1, "Dividend minimum holding-period disallowance is computed upstream and reflected in Line 12 reductions."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__k_2, "Deemed-paid tax holding-period rule under §§ 853/960 applies upstream to corporate/RIC pass-throughs."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__k_3, "45-day holding-period rule for preference dividends is an upstream Line 12 disallowance input."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__k_4_A, "Securities dealer exception to § 901(k) holding-period disallowance is an upstream trade-level rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__k_4_B, "Qualified tax definition for securities dealer exception applies only to § 901(k)(4)(A)."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__k_4_C, "Regulatory authority for securities dealer exception contains no direct Form 1116 computation."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__k_5, "Cross-reference to § 246(c)(3)-(4) holding-period suspension rules is an upstream transaction-level rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__k_6, "Bona fide sale exception to § 901(k) holding-period rules is determined at the transaction level upstream."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__k_7, "Deduction allowance under §§ 275/78 for § 901(k) disallowed taxes belongs to deduction modules."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__l_1, "Minimum holding-period disallowance for non-dividend withholding taxes is an upstream Line 12 input."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__l_2_A, "Dealer exception to § 901(l) holding-period disallowance is an upstream trade-level rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__l_2_B, "Qualified tax definition for § 901(l)(2) dealer exception is an upstream transaction-level rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__l_2_C, "Dealer definition for § 901(l)(2) exception is outside individual Form 1116 arithmetic."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__l_2_D, "Regulatory authority for § 901(l)(2) dealer exception contains no direct Form 1116 formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__l_3, "Regulatory exceptions under § 901(l)(3) are not self-executing Form 1116 formulas."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__l_4, "Cross-reference to § 901(k)(5)-(7) for § 901(l) applies at transaction-level intake."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__l_5, "Holding-period computation under § 901(l)(5) is determined at the transaction level upstream."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__m_1, "Covered asset acquisition (CAA) FTC denial under § 901(m) is a specialized M&A basis-difference regime."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__m_2, "Covered asset acquisition definition applies only to corporate/partnership § 901(m) M&A basis rules."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__m_3, "Disqualified portion heading for § 901(m) covered asset acquisitions is outside individual Form 1116."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__m_3_A, "Disqualified portion ratio formula applies only to § 901(m) covered asset acquisitions."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__m_3_B, "Basis difference allocation rules apply only to § 901(m) covered asset acquisitions."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__m_3_C, "Basis difference definition applies only to § 901(m) covered asset acquisitions."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__m_4, "Relevant foreign asset definition applies only to § 901(m) covered asset acquisitions."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__m_5, "Foreign income tax definition under § 901(m)(5) applies only to covered asset acquisitions."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__m_6, "Deduction treatment under § 901(m)(6) for CAA-disqualified taxes belongs to deduction modules."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__m_7, "Regulatory authority under § 901(m)(7) contains no self-executing individual Form 1116 formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s901__n, "Cross-reference list in § 901(n) contains no operative computation rules."),
      // IRC § 904 out-of-scope subdivisions
      OutOfScopeBlock(IrsSourceIds.USC_s904__b_3_C, "Section 1231 gain inclusion in capital gains is classified upstream on Schedule D / Form 4797."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__b_4, "Section 245A dividends-received deduction exclusion applies only to domestic C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__b_5, "Deduction allocation to CFC tested income under § 904(b)(5) is computed upstream before Line 6."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__b_6, "Inventory sourcing for US-produced goods sold through a foreign branch is an upstream sourcing rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2, "Section 904(d)(2) introductory heading contains no standalone operative formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_A, "Basket category definitions for passive and general income are classified upstream into BasketCategory."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_B_cont, "FSC cross-reference continuation text under § 904(d)(2)(B) applies to legacy corporate export structures."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_B_i, "Passive income general definition is applied upstream when assigning income to BasketCategory.Passive."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_B_ii, "Passive income inclusions (commodity/PFIC/etc.) are classified upstream into BasketCategory.Passive."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_B_iii, "Exceptions excluding export financing interest and high-taxed income are reflected via basket assignment and Line 13."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_B_iv, "Clarification of § 864(d)(6) related-person factoring income is an upstream corporate basket-classification rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_B_v, "Specified passive category income (DISC/FSC dividends) is a legacy corporate basket rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_C_i, "Financial services income active-entity rule applies to financial services groups, not individual Form 1116."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_C_ii, "Financial services group definition applies to affiliated corporate groups outside individual Form 1116."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_C_iii, "Regulatory authority for pass-through financial services income contains no self-executing Form 1116 formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_D, "Financial services income definition applies to financial institutions outside individual Form 1116."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_E, "Noncontrolled § 902 (10/50) corporation definition is a corporate look-through basket rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_G, "Export financing interest definition is an upstream trade-classification rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_H, "Income tax base difference assignment rules are applied upstream when assigning taxes to baskets."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_I, "Related person cross-reference to § 954(d)(3) is an upstream classification definition."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_J, "Foreign branch income definition is applied upstream when assigning income to BasketCategory.ForeignBranch."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_2_K, "Transitional rules for 2007 basket restructuring are expired legacy provisions for TY 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_3_A, "CFC look-through general rule applies upstream at the CFC/Form 5471 basket-assignment stage."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_3_B, "CFC look-through for Subpart F inclusions is handled upstream on Form 5471 / Schedule K-3."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_3_C, "CFC look-through for interest, rents, and royalties is handled upstream at basket assignment."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_3_D, "CFC look-through for dividends is handled upstream at basket assignment."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_3_E, "CFC look-through Subpart F coordination rule is handled upstream at basket assignment."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_3_F, "CFC look-through coordination with high-taxed income is handled upstream at basket assignment."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_3_G, "Dividend definition for CFC look-through applies only within § 904(d)(3)."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_3_H, "PFIC QEF inclusion look-through rule is handled upstream with Form 8621 / basket assignment."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_4_A, "10/50 noncontrolled foreign corporation look-through applies to corporate 10%-owned foreign stock."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_4_B, "CFC E&P ordering for 10/50 look-through applies only to corporate § 904(d)(4) determinations."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_4_C, "Special rules heading for 10/50 look-through contains no standalone Form 1116 formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_4_C_i, "E&P rules under § 316 for 10/50 look-through are upstream corporate accounting rules."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_4_C_ii, "Inadequate substantiation rule for 10/50 dividends is an upstream corporate audit rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_4_C_iii, "High-tax coordination for 10/50 dividends is an upstream corporate look-through rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_4_C_iv, "Carryover look-through for 10/50 dividends is an upstream corporate carryover rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_5, "CFC and US shareholder cross-references to §§ 957 and 951(b) are upstream entity definitions."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_6, "Treaty-resourced income basket segregation is represented by BasketCategory.TreatyResourced."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__d_7, "Treasury regulatory authority under § 904(d)(7) contains no self-executing return arithmetic."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__e, "IRC § 904(e) was repealed by P.L. 101-508 and has no operative effect in tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_1, "Overall foreign loss (OFL) recapture multi-year account tracking is supplied via Form 1116 Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_2, "Overall foreign loss definition is tracked in multi-year OFL accounts feeding Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_3_A, "OFL recapture on foreign property dispositions is an upstream recognition rule feeding Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_3_B, "Disposition definition for OFL recapture applies only to § 904(f)(3)(A) transactions."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_3_C, "Disposition exceptions for OFL recapture apply only to § 904(f)(3)(A) transactions."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_3_D_i, "CFC stock disposition OFL recapture is a corporate/international transaction-level rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_3_D_ii, "Applicable disposition definition applies only to § 904(f)(3)(D) CFC stock dispositions."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_3_D_iii, "Retained-ownership exchange exception applies only to § 904(f)(3)(D) CFC stock dispositions."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_3_D_iv, "Asset acquisition exception applies only to § 904(f)(3)(D) CFC stock dispositions."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_3_D_v, "CFC definition under § 904(f)(3)(D)(v) applies only to CFC stock disposition recapture."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_3_D_vi, "Stock ownership attribution rules apply only to § 904(f)(3)(D) CFC stock dispositions."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_4, "Foreign trust accumulation distribution OFL rule belongs to Form 3520/4970 foreign trust compliance."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_5_A, "Separate limitation loss (SLL) multi-basket netting is reflected upstream via Form 1116 Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_5_B, "Separate limitation loss proportionate allocation across baskets feeds Form 1116 Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_5_C, "Separate limitation loss subsequent-year recharacterization feeds Form 1116 Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_5_D, "US-source loss allocation across foreign baskets feeds Form 1116 Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_5_E, "Income category definitions for SLL tracking apply within § 904(f)(5) multi-year ledgers."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__f_5_F, "SLL disposition rules mirror § 904(f)(3) and feed Form 1116 Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__g_1, "Overall domestic loss (ODL) recharacterization multi-year account feeds Form 1116 Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__g_2, "Overall domestic loss definition is tracked in multi-year ODL accounts feeding Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__g_3, "Subsequent domestic-source income recharacterization under ODL feeds Form 1116 Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__g_4, "Regulatory coordination of ODL with OFL/SLL contains no standalone individual return formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__g_5, "Election to increase ODL recharacterization percentage is a multi-year account election feeding Line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_1, "Resourcing rules for US-owned foreign corporations are upstream corporate sourcing rules."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_2, "Subpart F and PFIC resourcing for US-owned foreign corporations is an upstream sourcing rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_3, "Interest resourcing for US-owned foreign corporations is an upstream corporate sourcing rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_4, "Dividend resourcing ratio for US-owned foreign corporations is an upstream corporate sourcing rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_5, "10% de minimis exception for US-owned foreign corporations applies within § 904(h) sourcing."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_6, "US-owned foreign corporation definition applies only within § 904(h) sourcing."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_7, "Dividend definition for § 904(h) resourcing applies only to US-owned foreign corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_8, "Ordering of § 904(h) before § 904(f) applies at the upstream sourcing and OFL stage."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_9, "Certain domestic corporations treated as foreign for § 904(h) is a corporate sourcing rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_10_A, "Treaty coordination for § 904(h) US-owned foreign corporations is an upstream treaty-resourcing rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_10_B, "Subpart F special rule for § 904(h)(10) treaty coordination is an upstream corporate rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__h_11, "Regulatory authority under § 904(h)(11) contains no self-executing individual Form 1116 formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__i, "Anti-deconsolidation limitation applies solely to affiliated corporate groups under § 1504."),
      OutOfScopeBlock(IrsSourceIds.USC_s904__k, "Cross-references in § 904(k) contain no operative Form 1116 computation rules.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      "IRC_901_904_ForeignTaxCredit",
      [IrsSourceIds.SEC_USC_s901, IrsSourceIds.SEC_USC_s904],
      ClauseCitations(),
      OutOfScopeBlocks()
    )
  }
}
