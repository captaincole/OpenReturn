/*
 * Blind Pass-1 Dafny 4.11 Formalization:
 * California R&TC § 17201 (IRC § 163(d) Conformity)
 * California Investment Interest Expense Deduction (FTB Form 3526, TY 2025)
 *
 * Key California divergences from federal Form 4952 modeled explicitly:
 *   1. No preferential capital gain / qualified dividend rate in CA: all
 *      dividends are ordinary in CA, while under the active `CapGainElectionRule`
 *      choice (`RequireExplicitElection`, confirmed by Pass-3 Neon High web
 *      adjudication), R&TC § 17201(a) conforms to IRC § 163(d)(4)(B)(iii) and
 *      FTB Form 3526 Line 4e requires an affirmative, irrevocable election.
 *      `AutoIncludeAllCapGain` is retained as the rejected reading for auditability.
 *   2. CA still allows 2% miscellaneous itemized deductions on Schedule CA
 *      (Part II / Part III, lines 21–25). Qualifying investment advisory/misc
 *      expenses exceeding the 2% CA AGI floor reduce CA net investment income
 *      on Form 3526 Line 5 (nonresident military servicemembers exclude active
 *      duty military pay from AGI when recomputing the 2% floor).
 *   3. CA-exempt US Treasury interest and CA municipal bond interest are
 *      excluded from CA Line 4a, while non-CA municipal bond interest (exempt
 *      federally, taxable in CA) is included in CA Line 4a.
 *   4. Form 3526 Line 6 omits "If zero or less, enter -0-" (unlike Lines 2,
 *      4d, and 7). Modeled via `ACTIVE_LINE6_FLOOR_RULE` choosing
 *      `FloorLine6AtZero` to preserve IRC § 163(d) non-negativity and
 *      carryforward conservation.
 *
 * All dollar amounts are exact unbounded integers (`Dollars = int`).
 * Zero `assume`, `{:verify false}`, `expect`, or `real`.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17201_InvestmentInterest {
  import opened TaxCore
  import CaSourceIds

  // ---------------------------------------------------------------------------
  // Policy & Conflict Declarations
  // ---------------------------------------------------------------------------

  datatype CapGainElectionRule =
    | AutoIncludeAllCapGain
    | RequireExplicitElection

  datatype NetInvIncomeFloorRule =
    | FloorLine6AtZero
    | AllowNegativeLine6

  datatype CaAdjColumn =
    | NoAdjustment
    | ColumnB_Subtraction
    | ColumnC_Addition

  const ACTIVE_CAPGAIN_ELECTION_RULE: RuleChoice<CapGainElectionRule> := RuleChoice(
    "CA3526-CAPGAIN-AUTO",
    RequireExplicitElection,
    AutoIncludeAllCapGain,
    CaSourceIds.CA_RTC_s17201__a + "; " + CaSourceIds.CORPUS_ca_3526_inst_2025__line_4e__b01,
    CaSourceIds.CORPUS_ca_3526_inst_2025__a_purpose__b01,
    "Neon High web adjudication (FLIP_DEFAULT): Cal. R&TC § 17201(a) incorporates IRC § 163(d)(4)(B)(iii) without modification, and 2025 FTB Form 3526 Line 4e instructions require an affirmative, irrevocable election (warning filers to evaluate CA standard deduction, itemized phaseout, and AMT interactions). Auto-inclusion without taxpayer election violates both statute and FTB instructions."
  )

  const ACTIVE_LINE6_FLOOR_RULE: RuleChoice<NetInvIncomeFloorRule> := RuleChoice(
    "CA3526-LINE6-FLOOR",
    FloorLine6AtZero,
    AllowNegativeLine6,
    CaSourceIds.CA_RTC_s17201__a,
    CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01,
    "Form 3526 Line 6 omits 'If zero or less, enter -0-' (unlike Lines 2, 4d, and 7). Allowing negative Line 6 would produce a negative Line 8 deduction and inflate Line 7 carryforward above Line 3 total investment interest, breaking conservation. Flooring Line 6 at 0 preserves IRC § 163(d) non-negativity and exact carryforward conservation."
  )

  datatype Policy = Policy(
    capGainRule: CapGainElectionRule,
    line6FloorRule: NetInvIncomeFloorRule
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_CAPGAIN_ELECTION_RULE.chosen,
    ACTIVE_LINE6_FLOOR_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_CAPGAIN_ELECTION_RULE.id,
        "CA_RTC_17201_InvestmentInterest",
        "choice",
        "RequireExplicitElection",
        "AutoIncludeAllCapGain",
        ACTIVE_CAPGAIN_ELECTION_RULE.chosenSource,
        ACTIVE_CAPGAIN_ELECTION_RULE.rejectedSource,
        "Applies when Min(Line 4b, Line 4c) > 0 and taxpayer did not elect the full amount on Line 4e",
        ACTIVE_CAPGAIN_ELECTION_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LINE6_FLOOR_RULE.id,
        "CA_RTC_17201_InvestmentInterest",
        "scrivener",
        "FloorLine6AtZero",
        "AllowNegativeLine6",
        ACTIVE_LINE6_FLOOR_RULE.chosenSource,
        ACTIVE_LINE6_FLOOR_RULE.rejectedSource,
        "Applies when Line 5 investment expenses exceed Line 4f investment income",
        ACTIVE_LINE6_FLOOR_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    // Line 1: qualifying investment interest paid/accrued (incl. K-1s; excl. excluded categories)
    invInterestPaidOrAccrued: Dollars,
    bondPremiumAmort1986To1988: Dollars,
    electedOffsetBondPremium: bool,
    // Excluded interest categories documented for auditability (must NOT enter Line 1)
    excludedResidenceInterest: Dollars,
    excludedPassiveInterest: Dollars,
    excludedCapitalizedInterest: Dollars,
    excludedTaxExemptAllocInterest: Dollars,
    // Line 2: 2024 FTB 3526 Line 7 carryforward (negative clamped to 0)
    priorDisallowed2024: Dollars,
    // Line 4a: gross investment income components (CA taxability explicit)
    caTaxableInterest: Dollars,
    allDividends: Dollars,
    usTreasuryInterest: Dollars,
    nonCaMuniInterest: Dollars,
    caMuniInterest: Dollars,
    otherCaInvIncome: Dollars,
    // Lines 4b, 4c, 4e: disposition gains from property held for investment
    netGainDisp: Dollars,
    netCapGainDisp: Dollars,
    electedCapGainInclusion: Dollars,
    // Line 5: CA investment expenses (2% misc still allowed in CA!)
    isItemizingCa: bool,
    schedCaMiscInvExpenses: Dollars,
    otherMiscSubjectTo2Pct: Dollars,
    caAgi: Dollars,
    isNonresidentMilitary: bool,
    activeDutyMilitaryPay: Dollars,
    nonMiscInvExpenses: Dollars,
    // Line 8: Form 6198 at-risk reduction (CA amounts)
    atRiskReductionToForm6198: Dollars,
    // Lines 9–10: federal comparison (Form 541 stops at Line 8)
    isFiduciary541: bool,
    fedForm4952Line8: Dollars,
    // Royalty portion difference note for Schedule CA Part I / Part II Sec B Line 5
    royaltyInvInterestCa: Dollars,
    royaltyInvInterestFed: Dollars
  )

  predicate FactsValid(f: Facts) {
    f.invInterestPaidOrAccrued >= 0 &&
    f.bondPremiumAmort1986To1988 >= 0 &&
    f.excludedResidenceInterest >= 0 &&
    f.excludedPassiveInterest >= 0 &&
    f.excludedCapitalizedInterest >= 0 &&
    f.excludedTaxExemptAllocInterest >= 0 &&
    f.caTaxableInterest >= 0 &&
    f.allDividends >= 0 &&
    f.usTreasuryInterest >= 0 &&
    f.nonCaMuniInterest >= 0 &&
    f.caMuniInterest >= 0 &&
    f.otherCaInvIncome >= 0 &&
    f.electedCapGainInclusion >= 0 &&
    f.schedCaMiscInvExpenses >= 0 &&
    f.otherMiscSubjectTo2Pct >= 0 &&
    f.activeDutyMilitaryPay >= 0 &&
    f.nonMiscInvExpenses >= 0 &&
    f.atRiskReductionToForm6198 >= 0 &&
    f.fedForm4952Line8 >= 0 &&
    f.royaltyInvInterestCa >= 0 &&
    f.royaltyInvInterestFed >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    line1InvInterest: Dollars,
    line2PriorDisallowed: Dollars,
    line3TotalInvInterest: Dollars,
    line4aGrossInvIncome: Dollars,
    line4bNetGainDisp: Dollars,
    line4cNetCapGainDisp: Dollars,
    line4dExcessGain: Dollars,
    line4eCapGainIncluded: Dollars,
    line4fInvIncome: Dollars,
    line5InvExpenses: Dollars,
    line6NetInvIncome: Dollars,
    line7Carryforward: Dollars,
    line8Deduction: Dollars,
    line9FedDeduction: Dollars,
    line10CaAdjustment: Dollars,
    line10Column: CaAdjColumn,
    royaltyScheduleCaDiff: Dollars
  )

  // ---------------------------------------------------------------------------
  // Atomic Statutory Clauses (with exact packet block_id citations)
  // ---------------------------------------------------------------------------

  // Source: ca-3526-inst-2025::sec::line-1::b01
  // Amortizable bond premium on taxable bonds purchased after Oct 22, 1986
  // and before Jan 1, 1988, unless elected to offset bond interest payments.
  function Clause_17201_Line1_BondPremium(f: Facts): Dollars {
    if f.electedOffsetBondPremium then 0 else f.bondPremiumAmort1986To1988
  }

  // Source: ca-3526-inst-2025::sec::line-1::b01, ::b02, ::b03
  // Sum of interest categories explicitly excluded from investment interest
  // expense (residence, passive incl. CA-nonconforming real property business
  // rentals, IRC § 263A capitalized, and R&TC § 17280 tax-exempt allocable).
  function Clause_17201_Line1_ExcludedInterest(f: Facts): Dollars {
    f.excludedResidenceInterest +
    f.excludedPassiveInterest +
    f.excludedCapitalizedInterest +
    f.excludedTaxExemptAllocInterest
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b01, ::line-1::b01
  // Form 3526 Line 1: qualifying investment interest expense paid or accrued.
  function Clause_17201_Line1_InvInterest(f: Facts): Dollars {
    f.invInterestPaidOrAccrued + Clause_17201_Line1_BondPremium(f)
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b01
  // Form 3526 Line 2: disallowed investment interest from 2024 FTB 3526, line 7.
  // "If zero or less, enter -0-."
  function Clause_17201_Line2_PriorDisallowed(f: Facts): Dollars {
    Pos(f.priorDisallowed2024)
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b01
  // Form 3526 Line 3: total investment interest expense (Line 1 + Line 2).
  function Clause_17201_Line3_TotalInvInterest(f: Facts): Dollars {
    Clause_17201_Line1_InvInterest(f) + Clause_17201_Line2_PriorDisallowed(f)
  }

  // Source: ca-3526-inst-2025::sec::line-4a::b01
  // CA-exempt interest (US Treasury and CA municipal bonds) excluded from Line 4a.
  function Clause_17201_Line4a_ExcludedCaExemptInterest(f: Facts): Dollars {
    f.usTreasuryInterest + f.caMuniInterest
  }

  // Source: ca-3526-inst-2025::sec::line-4a::b01, ::general-information::b01
  // CA-taxable interest component of Line 4a: includes ordinary CA-taxable
  // interest and non-CA municipal bond interest; excludes CA-exempt US Treasury
  // interest and CA municipal bond interest.
  function Clause_17201_Line4a_CaTaxableInterest(f: Facts): Dollars {
    f.caTaxableInterest + f.nonCaMuniInterest
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b01, ::line-4a::b01, ::a-purpose::b01
  // Form 3526 Line 4a: gross income from property held for investment.
  // Includes ALL dividends (CA taxes all income at ordinary rates; no qualified
  // dividend exclusion/election needed) and other qualifying CA investment income.
  function Clause_17201_Line4a_GrossInvIncome(f: Facts): Dollars {
    Clause_17201_Line4a_CaTaxableInterest(f) +
    f.allDividends +
    f.otherCaInvIncome
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b01, ::line-4b::b01
  // Form 3526 Line 4b: net gain from disposition of property held for investment
  // (incl. mutual fund capital gain distributions). Clamped at 0 if net loss.
  function Clause_17201_Line4b_NetGainDisp(f: Facts): Dollars {
    Pos(f.netGainDisp)
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b01, ::line-4c::b01
  // Form 3526 Line 4c: net capital gain from disposition of property held for
  // investment (net LTCG over net STCL; mutual fund distributions are LTCG).
  function Clause_17201_Line4c_NetCapGainDisp(f: Facts): Dollars {
    Pos(f.netCapGainDisp)
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b01
  // Form 3526 Line 4d: subtract Line 4c from Line 4b; if zero or less, enter 0.
  function Clause_17201_Line4d_ExcessGain(f: Facts): Dollars {
    Pos(Clause_17201_Line4b_NetGainDisp(f) - Clause_17201_Line4c_NetCapGainDisp(f))
  }

  // Source: ca-3526-inst-2025::sec::line-4e::b01
  // Maximum Line 4e capital gain includible: cannot exceed Line 4b or Line 4c.
  function Clause_17201_Line4e_CapGainCap(f: Facts): Dollars {
    Min(Clause_17201_Line4c_NetCapGainDisp(f), Clause_17201_Line4b_NetGainDisp(f))
  }

  // Source: ca-3526-inst-2025::sec::a-purpose::b01 (chosen) vs ::line-4e::b01 (rejected)
  // Form 3526 Line 4e: net capital gain included in CA investment income.
  function Clause_17201_Line4e_CapGainIncluded(f: Facts, p: Policy): Dollars {
    var cap := Clause_17201_Line4e_CapGainCap(f);
    match p.capGainRule {
      case AutoIncludeAllCapGain => cap
      case RequireExplicitElection => Min(Pos(f.electedCapGainInclusion), cap)
    }
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b01
  // Form 3526 Line 4f: investment income = Line 4a + Line 4d + Line 4e.
  function Clause_17201_Line4f_InvIncome(f: Facts, p: Policy): Dollars {
    Clause_17201_Line4a_GrossInvIncome(f) +
    Clause_17201_Line4d_ExcessGain(f) +
    Clause_17201_Line4e_CapGainIncluded(f, p)
  }

  // Source: ca-3526-inst-2025::sec::line-5::b01
  // AGI base for Schedule CA 2% floor: nonresident military servicemembers
  // exclude active duty military pay when recalculating Schedule CA line 24.
  function Clause_17201_Line5_AgiForFloor(f: Facts): Dollars {
    if f.isNonresidentMilitary then Pos(f.caAgi - f.activeDutyMilitaryPay) else Pos(f.caAgi)
  }

  // Source: ca-3526-inst-2025::sec::line-5::b01
  // 2% AGI floor on Schedule CA (540) Part II line 24 / (540NR) Part III line 24.
  // Exact 200 basis points (2%) using IRS whole-dollar half-up rounding.
  function Clause_17201_Line5_TwoPercentFloor(f: Facts): Dollars {
    RoundRatio(Clause_17201_Line5_AgiForFloor(f) * 200, 10000)
  }

  // Source: ca-3526-inst-2025::sec::line-5::b01, ::b02
  // Schedule CA (540) Part II line 25 / (540NR) Part III line 25:
  // excess of 2%-limited misc itemized deductions over the 2% AGI floor.
  function Clause_17201_Line5_SchedCaLine25(f: Facts): Dollars {
    var totalMisc := Pos(f.schedCaMiscInvExpenses) + Pos(f.otherMiscSubjectTo2Pct);
    Pos(totalMisc - Clause_17201_Line5_TwoPercentFloor(f))
  }

  // Source: ca-3526-inst-2025::sec::line-5::b02
  // Smaller of investment expenses on Schedule CA line 21 or total on line 25.
  // Zero when taxpayer does not itemize on Schedule CA (not an allowed deduction).
  function Clause_17201_Line5_MiscInvExpenseAllowed(f: Facts): Dollars {
    if !f.isItemizingCa then 0
    else Min(Pos(f.schedCaMiscInvExpenses), Clause_17201_Line5_SchedCaLine25(f))
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b01, ::line-5::b01, ::b02
  // Form 3526 Line 5: allowed CA investment expenses (Schedule CA 2% misc
  // portion plus investment expenses deducted outside Schedule A / Line 21).
  function Clause_17201_Line5_InvExpenses(f: Facts): Dollars {
    Clause_17201_Line5_MiscInvExpenseAllowed(f) + Pos(f.nonMiscInvExpenses)
  }

  // Source: ca-rtc-2025::sec::s17201::a (chosen) vs ::face-page-1::b01 (rejected)
  // Form 3526 Line 6: net investment income = Line 4f - Line 5 (floored at 0
  // under active rule to preserve IRC § 163(d) non-negativity and conservation).
  function Clause_17201_Line6_NetInvIncome(f: Facts, p: Policy): Dollars {
    var raw := Clause_17201_Line4f_InvIncome(f, p) - Clause_17201_Line5_InvExpenses(f);
    match p.line6FloorRule {
      case FloorLine6AtZero => Pos(raw)
      case AllowNegativeLine6 => raw
    }
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b02
  // Form 3526 Line 7: disallowed investment interest expense carried forward
  // to 2026 = Pos(Line 3 - Line 6).
  function Clause_17201_Line7_Carryforward(f: Facts, p: Policy): Dollars {
    Pos(Clause_17201_Line3_TotalInvInterest(f) - Clause_17201_Line6_NetInvIncome(f, p))
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b02
  // Form 3526 Line 8 before Form 6198 at-risk reduction = Min(Line 3, Line 6).
  function Clause_17201_Line8_BeforeAtRisk(f: Facts, p: Policy): Dollars {
    Min(Clause_17201_Line3_TotalInvInterest(f), Clause_17201_Line6_NetInvIncome(f, p))
  }

  // Source: ca-3526-inst-2025::sec::line-8::b01
  // Portion of allowable Line 8 attributable to non-at-risk activity moved to
  // federal Form 6198, line 4 (using California amounts), capped at Line 8.
  function Clause_17201_Line8_AtRiskReduction(f: Facts, p: Policy): Dollars {
    Min(Pos(f.atRiskReductionToForm6198), Pos(Clause_17201_Line8_BeforeAtRisk(f, p)))
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b02, ::line-8::b01
  // Form 3526 Line 8: deductible CA investment interest expense after any
  // Form 6198 at-risk reduction.
  function Clause_17201_Line8_Deduction(f: Facts, p: Policy): Dollars {
    Clause_17201_Line8_BeforeAtRisk(f, p) - Clause_17201_Line8_AtRiskReduction(f, p)
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b02, ::line-8::b01
  // Form 3526 Line 9: federal Form 4952, line 8 (Form 541 filers stop at Line 8).
  function Clause_17201_Line9_FedDeduction(f: Facts): Dollars {
    if f.isFiduciary541 then 0 else f.fedForm4952Line8
  }

  // Source: ca-3526-inst-2025::sec::face-page-1::b02, ::line-10::b01
  // Form 3526 Line 10: unsigned difference between CA Line 8 and federal Line 9.
  function Clause_17201_Line10_CaAdjustment(f: Facts, p: Policy): Dollars {
    if f.isFiduciary541 then 0
    else
      var l8 := Clause_17201_Line8_Deduction(f, p);
      var l9 := Clause_17201_Line9_FedDeduction(f);
      if l8 >= l9 then l8 - l9 else l9 - l8
  }

  // Source: ca-3526-inst-2025::sec::line-10::b01
  // Schedule CA (540) Part II / (540NR) Part III, line 9 column placement:
  //   - Line 8 > Line 9 => Column C (addition to federal itemized deduction)
  //   - Line 9 > Line 8 => Column B (subtraction from federal itemized deduction)
  function Clause_17201_Line10_Column(f: Facts, p: Policy): CaAdjColumn {
    if f.isFiduciary541 then NoAdjustment
    else
      var l8 := Clause_17201_Line8_Deduction(f, p);
      var l9 := Clause_17201_Line9_FedDeduction(f);
      if l8 > l9 then ColumnC_Addition
      else if l9 > l8 then ColumnB_Subtraction
      else NoAdjustment
  }

  // Source: ca-3526-inst-2025::sec::write-ftb-3526-on-schedule-ca-540-part-ii::b01
  // Signed CA minus federal difference for royalty-related investment interest
  // reported on Schedule CA (540) Part I / (540NR) Part II, Section B, line 5.
  function Clause_17201_RoyaltyDiff(f: Facts): Dollars {
    if f.isFiduciary541 then 0
    else f.royaltyInvInterestCa - f.royaltyInvInterestFed
  }

  // Source: ca-3526-inst-2025::sec::b-who-must-file::b01
  // Exception: filer does not have to attach FTB 3526 if ALL four apply:
  //   1. Only investment income was from interest or dividends;
  //   2. No deductible expenses connected with producing interest or dividends;
  //   3. Investment interest expense <= investment income;
  //   4. No disallowed investment interest expense from 2024.
  predicate Clause_3526_FilingExceptionApplies(f: Facts) {
    f.otherCaInvIncome == 0 &&
    Clause_17201_Line4b_NetGainDisp(f) == 0 &&
    Clause_17201_Line5_InvExpenses(f) == 0 &&
    Clause_17201_Line1_InvInterest(f) <= Clause_17201_Line4a_GrossInvIncome(f) &&
    Clause_17201_Line2_PriorDisallowed(f) == 0
  }

  // ---------------------------------------------------------------------------
  // Canonical Expected Return, Declarative Specification, and Runtime Checker
  // ---------------------------------------------------------------------------

  function ExpectedReturn(f: Facts, p: Policy): ReturnSnapshot {
    ReturnSnapshot(
      Clause_17201_Line1_InvInterest(f),
      Clause_17201_Line2_PriorDisallowed(f),
      Clause_17201_Line3_TotalInvInterest(f),
      Clause_17201_Line4a_GrossInvIncome(f),
      Clause_17201_Line4b_NetGainDisp(f),
      Clause_17201_Line4c_NetCapGainDisp(f),
      Clause_17201_Line4d_ExcessGain(f),
      Clause_17201_Line4e_CapGainIncluded(f, p),
      Clause_17201_Line4f_InvIncome(f, p),
      Clause_17201_Line5_InvExpenses(f),
      Clause_17201_Line6_NetInvIncome(f, p),
      Clause_17201_Line7_Carryforward(f, p),
      Clause_17201_Line8_Deduction(f, p),
      Clause_17201_Line9_FedDeduction(f),
      Clause_17201_Line10_CaAdjustment(f, p),
      Clause_17201_Line10_Column(f, p),
      Clause_17201_RoyaltyDiff(f)
    )
  }

  predicate ReturnObeys_CaInvestmentInterest(f: Facts, p: Policy, r: ReturnSnapshot) {
    Clause_17201_Line1_ExcludedInterest(f) >= 0 &&
    Clause_17201_Line4a_ExcludedCaExemptInterest(f) >= 0 &&
    r.line1InvInterest == Clause_17201_Line1_InvInterest(f) &&
    r.line2PriorDisallowed == Clause_17201_Line2_PriorDisallowed(f) &&
    r.line3TotalInvInterest == Clause_17201_Line3_TotalInvInterest(f) &&
    r.line4aGrossInvIncome == Clause_17201_Line4a_GrossInvIncome(f) &&
    r.line4bNetGainDisp == Clause_17201_Line4b_NetGainDisp(f) &&
    r.line4cNetCapGainDisp == Clause_17201_Line4c_NetCapGainDisp(f) &&
    r.line4dExcessGain == Clause_17201_Line4d_ExcessGain(f) &&
    r.line4eCapGainIncluded == Clause_17201_Line4e_CapGainIncluded(f, p) &&
    r.line4fInvIncome == Clause_17201_Line4f_InvIncome(f, p) &&
    r.line5InvExpenses == Clause_17201_Line5_InvExpenses(f) &&
    r.line6NetInvIncome == Clause_17201_Line6_NetInvIncome(f, p) &&
    r.line7Carryforward == Clause_17201_Line7_Carryforward(f, p) &&
    r.line8Deduction == Clause_17201_Line8_Deduction(f, p) &&
    r.line9FedDeduction == Clause_17201_Line9_FedDeduction(f) &&
    r.line10CaAdjustment == Clause_17201_Line10_CaAdjustment(f, p) &&
    r.line10Column == Clause_17201_Line10_Column(f, p) &&
    r.royaltyScheduleCaDiff == Clause_17201_RoyaltyDiff(f)
  }

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("CA R&TC § 17201 / FTB 3526", clause, reason, expected, actual)]
  }

  function CheckCond(
    clause: string,
    reason: string,
    ok: bool,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if ok then []
    else [ClauseViolation("CA R&TC § 17201 / FTB 3526", clause, reason, expected, actual)]
  }

  function ColumnCode(c: CaAdjColumn): Dollars {
    match c {
      case NoAdjustment => 0
      case ColumnB_Subtraction => -1
      case ColumnC_Addition => 1
    }
  }

  function Check_CaInvestmentInterest(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CaInvestmentInterest(f, p, r)| == 0 ==> ReturnObeys_CaInvestmentInterest(f, p, r)
  {
    var filingExempt := Clause_3526_FilingExceptionApplies(f);
    CheckCond(CaSourceIds.CORPUS_ca_3526_inst_2025__line_1__b01 + "#excl", "Excluded interest categories must be non-negative",
      Clause_17201_Line1_ExcludedInterest(f) >= 0, 0, Clause_17201_Line1_ExcludedInterest(f)) +
    CheckCond(CaSourceIds.CORPUS_ca_3526_inst_2025__line_4a__b01 + "#exempt", "CA-exempt US Treasury and CA municipal interest must be non-negative",
      Clause_17201_Line4a_ExcludedCaExemptInterest(f) >= 0, 0, Clause_17201_Line4a_ExcludedCaExemptInterest(f)) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__line_1__b01, "FTB 3526 Line 1 investment interest expense mismatch",
      Clause_17201_Line1_InvInterest(f), r.line1InvInterest) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01 + "#line-2", "FTB 3526 Line 2 prior-year disallowed investment interest mismatch",
      Clause_17201_Line2_PriorDisallowed(f), r.line2PriorDisallowed) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01 + "#line-3", "FTB 3526 Line 3 total investment interest expense mismatch",
      Clause_17201_Line3_TotalInvInterest(f), r.line3TotalInvInterest) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__line_4a__b01, "FTB 3526 Line 4a CA gross investment income mismatch (US Treasury/CA muni excluded; non-CA muni and all dividends included)",
      Clause_17201_Line4a_GrossInvIncome(f), r.line4aGrossInvIncome) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01 + "#line-4b", "FTB 3526 Line 4b net gain from disposition mismatch",
      Clause_17201_Line4b_NetGainDisp(f), r.line4bNetGainDisp) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01 + "#line-4c", "FTB 3526 Line 4c net capital gain from disposition mismatch",
      Clause_17201_Line4c_NetCapGainDisp(f), r.line4cNetCapGainDisp) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01 + "#line-4d", "FTB 3526 Line 4d excess gain (Pos(4b - 4c)) mismatch",
      Clause_17201_Line4d_ExcessGain(f), r.line4dExcessGain) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__line_4e__b01, "FTB 3526 Line 4e net capital gain included mismatch",
      Clause_17201_Line4e_CapGainIncluded(f, p), r.line4eCapGainIncluded) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01 + "#line-4f", "FTB 3526 Line 4f total CA investment income mismatch",
      Clause_17201_Line4f_InvIncome(f, p), r.line4fInvIncome) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__line_5__b01, "FTB 3526 Line 5 CA investment expenses (incl. 2% misc above floor) mismatch",
      Clause_17201_Line5_InvExpenses(f), r.line5InvExpenses) +
    CheckEq(CaSourceIds.CA_RTC_s17201__a + "#line-6", "FTB 3526 Line 6 net investment income mismatch",
      Clause_17201_Line6_NetInvIncome(f, p), r.line6NetInvIncome) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b02 + (if filingExempt then "; " + CaSourceIds.CORPUS_ca_3526_inst_2025__b_who_must_file__b01 else ""),
      "FTB 3526 Line 7 disallowed investment interest carryforward mismatch",
      Clause_17201_Line7_Carryforward(f, p), r.line7Carryforward) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__line_8__b01, "FTB 3526 Line 8 CA investment interest expense deduction mismatch",
      Clause_17201_Line8_Deduction(f, p), r.line8Deduction) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b02 + "#line-9", "FTB 3526 Line 9 federal Form 4952 Line 8 mismatch",
      Clause_17201_Line9_FedDeduction(f), r.line9FedDeduction) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__line_10__b01, "FTB 3526 Line 10 CA adjustment magnitude mismatch",
      Clause_17201_Line10_CaAdjustment(f, p), r.line10CaAdjustment) +
    CheckCond(CaSourceIds.CORPUS_ca_3526_inst_2025__line_10__b01 + "#col", "FTB 3526 Line 10 Schedule CA column (B subtraction / C addition) mismatch",
      r.line10Column == Clause_17201_Line10_Column(f, p),
      ColumnCode(Clause_17201_Line10_Column(f, p)),
      ColumnCode(r.line10Column)) +
    CheckEq(CaSourceIds.CORPUS_ca_3526_inst_2025__write_ftb_3526_on_schedule_ca_540_part_ii__b01,
      "Schedule CA royalty-related investment interest difference mismatch",
      Clause_17201_RoyaltyDiff(f), r.royaltyScheduleCaDiff)
  }

  function Check_CaInvestmentInterest_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CaInvestmentInterest_Default(f, r)| == 0 ==> ReturnObeys_CaInvestmentInterest(f, DEFAULT_POLICY, r)
  {
    Check_CaInvestmentInterest(f, DEFAULT_POLICY, r)
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  lemma Lemma_CheckSoundAndComplete(f: Facts, p: Policy, r: ReturnSnapshot)
    ensures |Check_CaInvestmentInterest(f, p, r)| == 0 <==> ReturnObeys_CaInvestmentInterest(f, p, r)
  {}

  lemma Lemma_Uniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_CaInvestmentInterest(f, p, r1)
    requires ReturnObeys_CaInvestmentInterest(f, p, r2)
    ensures r1 == r2
  {}

  lemma Lemma_Conservation(f: Facts, p: Policy)
    requires FactsValid(f)
    requires p.line6FloorRule == FloorLine6AtZero
    ensures Clause_17201_Line8_BeforeAtRisk(f, p) + Clause_17201_Line7_Carryforward(f, p)
            == Clause_17201_Line3_TotalInvInterest(f)
    ensures Clause_17201_Line8_Deduction(f, p) +
            Clause_17201_Line8_AtRiskReduction(f, p) +
            Clause_17201_Line7_Carryforward(f, p)
            == Clause_17201_Line3_TotalInvInterest(f)
  {}

  lemma Lemma_StatutoryBounds(f: Facts, p: Policy)
    requires FactsValid(f)
    requires p.line6FloorRule == FloorLine6AtZero
    ensures 0 <= Clause_17201_Line4e_CapGainIncluded(f, p) <= Clause_17201_Line4e_CapGainCap(f)
    ensures 0 <= Clause_17201_Line5_InvExpenses(f) <= f.schedCaMiscInvExpenses + f.nonMiscInvExpenses
    ensures 0 <= Clause_17201_Line6_NetInvIncome(f, p)
    ensures 0 <= Clause_17201_Line8_Deduction(f, p)
    ensures Clause_17201_Line8_Deduction(f, p) <= Clause_17201_Line8_BeforeAtRisk(f, p)
    ensures Clause_17201_Line8_BeforeAtRisk(f, p) <= Clause_17201_Line6_NetInvIncome(f, p)
    ensures Clause_17201_Line8_BeforeAtRisk(f, p) <= Clause_17201_Line3_TotalInvInterest(f)
    ensures 0 <= Clause_17201_Line7_Carryforward(f, p) <= Clause_17201_Line3_TotalInvInterest(f)
    ensures 0 <= Clause_17201_Line10_CaAdjustment(f, p)
  {}

  // Because CA has no preferential capital gain rate, under AutoIncludeAllCapGain
  // Lines 4d + 4e recover 100% of Line 4b net gain automatically.
  lemma Lemma_AutoIncludeRecoversFullNetGain(f: Facts, p: Policy)
    requires p.capGainRule == AutoIncludeAllCapGain
    ensures Clause_17201_Line4d_ExcessGain(f) + Clause_17201_Line4e_CapGainIncluded(f, p)
            == Clause_17201_Line4b_NetGainDisp(f)
  {}

  // US Treasury and CA municipal bond interest are excluded from CA Line 4a,
  // while non-CA municipal bond interest is included dollar-for-dollar.
  lemma Lemma_CaInterestTaxabilityRules(f: Facts, p: Policy, dTreasury: Dollars, dCaMuni: Dollars, dNonCaMuni: Dollars)
    requires FactsValid(f)
    requires dTreasury >= 0 && dCaMuni >= 0 && dNonCaMuni >= 0
    ensures Clause_17201_Line4a_GrossInvIncome(f.(usTreasuryInterest := dTreasury, caMuniInterest := dCaMuni))
            == Clause_17201_Line4a_GrossInvIncome(f)
    ensures Clause_17201_Line6_NetInvIncome(f.(usTreasuryInterest := dTreasury, caMuniInterest := dCaMuni), p)
            == Clause_17201_Line6_NetInvIncome(f, p)
    ensures Clause_17201_Line8_Deduction(f.(usTreasuryInterest := dTreasury, caMuniInterest := dCaMuni), p)
            == Clause_17201_Line8_Deduction(f, p)
    ensures Clause_17201_Line4a_GrossInvIncome(f.(nonCaMuniInterest := f.nonCaMuniInterest + dNonCaMuni))
            == Clause_17201_Line4a_GrossInvIncome(f) + dNonCaMuni
  {}

  // Excluded interest categories (residence, passive, § 263A capitalized,
  // R&TC § 17280 tax-exempt allocable) never alter Line 1, 3, 7, or 8.
  lemma Lemma_ExcludedInterestInvariant(
    f: Facts,
    p: Policy,
    resInt: Dollars,
    passInt: Dollars,
    capInt: Dollars,
    taxExInt: Dollars
  )
    ensures var f2 := f.(
              excludedResidenceInterest := resInt,
              excludedPassiveInterest := passInt,
              excludedCapitalizedInterest := capInt,
              excludedTaxExemptAllocInterest := taxExInt
            );
            Clause_17201_Line1_InvInterest(f2) == Clause_17201_Line1_InvInterest(f) &&
            Clause_17201_Line3_TotalInvInterest(f2) == Clause_17201_Line3_TotalInvInterest(f) &&
            Clause_17201_Line7_Carryforward(f2, p) == Clause_17201_Line7_Carryforward(f, p) &&
            Clause_17201_Line8_Deduction(f2, p) == Clause_17201_Line8_Deduction(f, p)
  {}

  // CA 2% misc itemized investment expenses exceeding the 2% AGI floor reduce
  // Line 6 net investment income and weakly reduce Line 8 (weakly increasing Line 7).
  lemma Lemma_CaMiscExpensesReduceNetInvIncome(f: Facts, p: Policy, extraMisc: Dollars)
    requires FactsValid(f)
    requires f.isItemizingCa
    requires p.line6FloorRule == FloorLine6AtZero
    requires extraMisc >= 0
    ensures var f2 := f.(schedCaMiscInvExpenses := f.schedCaMiscInvExpenses + extraMisc);
            Clause_17201_Line5_InvExpenses(f2) >= Clause_17201_Line5_InvExpenses(f) &&
            Clause_17201_Line6_NetInvIncome(f2, p) <= Clause_17201_Line6_NetInvIncome(f, p) &&
            Clause_17201_Line7_Carryforward(f2, p) >= Clause_17201_Line7_Carryforward(f, p) &&
            Clause_17201_Line8_BeforeAtRisk(f2, p) <= Clause_17201_Line8_BeforeAtRisk(f, p)
  {}

  lemma Lemma_CaMiscExpensesAboveFloorStrictlyPositive(f: Facts)
    requires FactsValid(f)
    requires f.isItemizingCa
    requires f.schedCaMiscInvExpenses > Clause_17201_Line5_TwoPercentFloor(f)
    ensures Clause_17201_Line5_InvExpenses(f) > 0
  {}

  // Monotonicity: more qualifying investment interest paid weakly increases Line 8.
  lemma Lemma_Line8MonotoneInInvInterest(f: Facts, p: Policy, extraInt: Dollars)
    requires FactsValid(f)
    requires p.line6FloorRule == FloorLine6AtZero
    requires extraInt >= 0
    ensures var f2 := f.(invInterestPaidOrAccrued := f.invInterestPaidOrAccrued + extraInt);
            Clause_17201_Line8_BeforeAtRisk(f2, p) >= Clause_17201_Line8_BeforeAtRisk(f, p) &&
            Clause_17201_Line7_Carryforward(f2, p) >= Clause_17201_Line7_Carryforward(f, p)
  {}

  // When the Form 3526 filing exception applies, carryforward is 0 and full
  // investment interest expense is deductible (before any Form 6198 reduction).
  lemma Lemma_FilingExceptionZeroCarryforward(f: Facts, p: Policy)
    requires FactsValid(f)
    requires p.line6FloorRule == FloorLine6AtZero
    requires Clause_3526_FilingExceptionApplies(f)
    ensures Clause_17201_Line7_Carryforward(f, p) == 0
    ensures Clause_17201_Line8_BeforeAtRisk(f, p) == Clause_17201_Line1_InvInterest(f)
  {}

  // Schedule CA Line 10 reconciliation: signed difference matches column.
  lemma Lemma_Line10ScheduleCaReconciliation(f: Facts, p: Policy)
    requires !f.isFiduciary541
    ensures var diff := Clause_17201_Line8_Deduction(f, p) - Clause_17201_Line9_FedDeduction(f);
            var mag := Clause_17201_Line10_CaAdjustment(f, p);
            match Clause_17201_Line10_Column(f, p) {
              case ColumnC_Addition => diff > 0 && mag == diff
              case ColumnB_Subtraction => diff < 0 && mag == -diff
              case NoAdjustment => diff == 0 && mag == 0
            }
  {}

  // Conflict-zone divergence witness for ACTIVE_CAPGAIN_ELECTION_RULE:
  // $50,000 LTCG, $0 explicit election, $40,000 investment interest.
  lemma Lemma_CapGainRuleDiverges(f: Facts)
    requires FactsValid(f)
    requires f.invInterestPaidOrAccrued == 40000
    requires f.bondPremiumAmort1986To1988 == 0
    requires f.priorDisallowed2024 == 0
    requires f.caTaxableInterest == 0 && f.allDividends == 0
    requires f.nonCaMuniInterest == 0 && f.otherCaInvIncome == 0
    requires f.netGainDisp == 50000 && f.netCapGainDisp == 50000
    requires f.electedCapGainInclusion == 0
    requires f.schedCaMiscInvExpenses == 0 && f.nonMiscInvExpenses == 0
    requires f.atRiskReductionToForm6198 == 0
    ensures var pAuto := Policy(AutoIncludeAllCapGain, FloorLine6AtZero);
            var pElect := Policy(RequireExplicitElection, FloorLine6AtZero);
            Clause_17201_Line4e_CapGainIncluded(f, pAuto) == 50000 &&
            Clause_17201_Line4e_CapGainIncluded(f, pElect) == 0 &&
            Clause_17201_Line8_Deduction(f, pAuto) == 40000 &&
            Clause_17201_Line8_Deduction(f, pElect) == 0 &&
            Clause_17201_Line7_Carryforward(f, pAuto) == 0 &&
            Clause_17201_Line7_Carryforward(f, pElect) == 40000
  {}

  // Conflict-zone boundary proof for ACTIVE_CAPGAIN_ELECTION_RULE.
  lemma Lemma_CapGainRuleAgreesOnBoundary(f: Facts, floorRule: NetInvIncomeFloorRule)
    requires f.electedCapGainInclusion >= Clause_17201_Line4e_CapGainCap(f) ||
             Clause_17201_Line4e_CapGainCap(f) == 0
    ensures ExpectedReturn(f, Policy(AutoIncludeAllCapGain, floorRule)) ==
            ExpectedReturn(f, Policy(RequireExplicitElection, floorRule))
  {}

  // Conflict-zone divergence witness for ACTIVE_LINE6_FLOOR_RULE:
  // Line 4f = $5,000, Line 5 = $8,000, Line 3 = $10,000.
  lemma Lemma_Line6FloorRuleDiverges(f: Facts)
    requires FactsValid(f)
    requires f.invInterestPaidOrAccrued == 10000
    requires f.bondPremiumAmort1986To1988 == 0
    requires f.priorDisallowed2024 == 0
    requires f.caTaxableInterest == 5000 && f.allDividends == 0
    requires f.nonCaMuniInterest == 0 && f.otherCaInvIncome == 0
    requires f.netGainDisp == 0 && f.netCapGainDisp == 0
    requires f.isItemizingCa
    requires f.schedCaMiscInvExpenses == 8000 && f.otherMiscSubjectTo2Pct == 0
    requires f.caAgi == 0 && f.nonMiscInvExpenses == 0
    requires f.atRiskReductionToForm6198 == 0
    ensures var pFloor := Policy(AutoIncludeAllCapGain, FloorLine6AtZero);
            var pNeg := Policy(AutoIncludeAllCapGain, AllowNegativeLine6);
            Clause_17201_Line6_NetInvIncome(f, pFloor) == 0 &&
            Clause_17201_Line6_NetInvIncome(f, pNeg) == -3000 &&
            Clause_17201_Line8_Deduction(f, pFloor) == 0 &&
            Clause_17201_Line8_Deduction(f, pNeg) == -3000 &&
            Clause_17201_Line7_Carryforward(f, pFloor) == 10000 &&
            Clause_17201_Line7_Carryforward(f, pNeg) == 13000 &&
            Clause_17201_Line8_BeforeAtRisk(f, pNeg) + Clause_17201_Line7_Carryforward(f, pNeg)
              == Clause_17201_Line3_TotalInvInterest(f) &&
            Clause_17201_Line7_Carryforward(f, pNeg) > Clause_17201_Line3_TotalInvInterest(f)
  {
    assert Clause_17201_Line5_AgiForFloor(f) == 0;
    assert Clause_17201_Line5_TwoPercentFloor(f) == 0;
    assert Clause_17201_Line5_InvExpenses(f) == 8000;
  }

  // Conflict-zone boundary proof for ACTIVE_LINE6_FLOOR_RULE.
  lemma Lemma_Line6FloorRuleAgreesOnBoundary(f: Facts, capRule: CapGainElectionRule)
    requires Clause_17201_Line4f_InvIncome(f, Policy(capRule, FloorLine6AtZero)) >=
             Clause_17201_Line5_InvExpenses(f)
    ensures ExpectedReturn(f, Policy(capRule, FloorLine6AtZero)) ==
            ExpectedReturn(f, Policy(capRule, AllowNegativeLine6))
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17201_Line1_BondPremium", [CaSourceIds.CORPUS_ca_3526_inst_2025__line_1__b01]),
      ClauseCitation("Clause_17201_Line1_ExcludedInterest", [CaSourceIds.CORPUS_ca_3526_inst_2025__line_1__b01]),
      ClauseCitation("Clause_17201_Line1_InvInterest", [
        CaSourceIds.CA_RTC_s17201__a,
        CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01,
        CaSourceIds.CORPUS_ca_3526_inst_2025__line_1__b01
      ]),
      ClauseCitation("Clause_17201_Line2_PriorDisallowed", [CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01]),
      ClauseCitation("Clause_17201_Line3_TotalInvInterest", [CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01]),
      ClauseCitation("Clause_17201_Line4a_ExcludedCaExemptInterest", [CaSourceIds.CORPUS_ca_3526_inst_2025__line_4a__b01]),
      ClauseCitation("Clause_17201_Line4a_CaTaxableInterest", [CaSourceIds.CORPUS_ca_3526_inst_2025__line_4a__b01]),
      ClauseCitation("Clause_17201_Line4a_GrossInvIncome", [
        CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01,
        CaSourceIds.CORPUS_ca_3526_inst_2025__line_4a__b01,
        CaSourceIds.CORPUS_ca_3526_inst_2025__a_purpose__b01
      ]),
      ClauseCitation("Clause_17201_Line4e_CapGainIncluded", [
        CaSourceIds.CA_RTC_s17201__a,
        CaSourceIds.CORPUS_ca_3526_inst_2025__line_4e__b01
      ]),
      ClauseCitation("Clause_17201_Line5_InvExpenses", [
        CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01,
        CaSourceIds.CORPUS_ca_3526_inst_2025__line_5__b01,
        CaSourceIds.CORPUS_ca_3526_inst_2025__line_5__b02
      ]),
      ClauseCitation("Clause_17201_Line6_NetInvIncome", [
        CaSourceIds.CA_RTC_s17201__a,
        CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b01
      ]),
      ClauseCitation("Clause_17201_Line7_Carryforward", [CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b02]),
      ClauseCitation("Clause_17201_Line8_Deduction", [
        CaSourceIds.CA_RTC_s17201__a,
        CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b02,
        CaSourceIds.CORPUS_ca_3526_inst_2025__line_8__b01
      ]),
      ClauseCitation("Clause_17201_Line10_CaAdjustment", [
        CaSourceIds.CORPUS_ca_3526_inst_2025__face_page_1__b02,
        CaSourceIds.CORPUS_ca_3526_inst_2025__line_10__b01
      ]),
      ClauseCitation("Clause_17201_RoyaltyDiff", [CaSourceIds.CORPUS_ca_3526_inst_2025__write_ftb_3526_on_schedule_ca_540_part_ii__b01]),
      ClauseCitation("Clause_3526_FilingExceptionApplies", [CaSourceIds.CORPUS_ca_3526_inst_2025__b_who_must_file__b01])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17201_InvestmentInterest",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17201],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(
          CaSourceIds.CA_RTC_s17201__b,
          "IRC Subchapter B Part VII additional itemized deductions for individuals (§§ 211-224); investment interest (§ 163(d)) is governed by Part VI under R&TC § 17201(a)."
        ),
        OutOfScopeBlock(
          CaSourceIds.CA_RTC_s17201__c,
          "IRC Subchapter B Part IX nondeductible items (§§ 261-280H, e.g., §§ 263A/265); excluded interest categories are separated upstream prior to Form 3526 Line 1."
        )
      ]
    )
  }
}
