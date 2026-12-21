/*
 * Strictly Blind Pass-1 Dafny 4.11 Formalization:
 * California R&TC § 17052.10 — Pass-Through Entity Elective Tax Credit
 * (FTB Form 3804-CR, TY 2025; AB 150 / SB 113)
 *
 * NOTE: Module/file name follows the packet's target path (`CA_RTC_17053_98_PteCredit`),
 * while the substantive statutory section in the blind packet is R&TC § 17052.10
 * (cross-referencing Part 10.4, §§ 19900, 19902, 19904, and §§ 17004, 17039, 18001, 18002,
 * 18566, 23038). Exact statutory text of §§ 19900–19904, 17039, and any SB 132 / post-2025
 * extension or penalty reduction is NOT included in the blind packet.
 *
 * Every clause cites its verbatim `block_id` from `formal/dafny/packets/ca/CA_RTC_17053_98_PteCredit.md`.
 * Pure exact integer arithmetic (`Dollars = int`, `RoundRatio`). Zero `real`, `assume`, `expect`, or `{:verify false}`.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17053_98_PteCredit {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // Constants & Conflict Annotations (single source of truth)
  // =========================================================================

  const PTE_RATE_NUMERATOR: int := 93      // 9.3% (ca-rtc-2025::sec::s17052.10::b-2)
  const PTE_RATE_DENOMINATOR: int := 1000
  const CREDIT_CODE: int := 242            // ca-3804cr-inst-2025::sec::line-4-credit-claimed::b01
  const STATUTORY_START_YEAR: int := 2021  // ca-rtc-2025::sec::s17052.10::a
  const STATUTORY_END_YEAR: int := 2025    // ca-rtc-2025::sec::s17052.10::a (before Jan 1, 2026)
  const FISCAL_OVERRIDE_YEAR: int := 2026  // ca-rtc-2025::sec::s17052.10::d, ::j
  const OSTC_ADDBACK_START: int := 2022    // ca-rtc-2025::sec::s17052.10::f
  const OSTC_ADDBACK_END: int := 2026      // ca-rtc-2025::sec::s17052.10::f
  const CREDIT_LIMIT_EXEMPT_START: int := 2024 // ca-3804cr-inst-2025::sec::general-information::b03
  const CREDIT_LIMIT_EXEMPT_END: int := 2026   // ca-3804cr-inst-2025::sec::general-information::b03
  const BUSINESS_CREDIT_CAP: Dollars := 5000000

  datatype SmllcCapMode =
    | StatuteNoSmllcCap      // Literal R&TC § 17052.10(a), (b)(3)(C), (c): no SMLLC incremental tax cap
    | InstructionSmllcCap    // FTB Form 3804-CR inst e-limitations::b01: cap SMLLC credit at tax with - without SMLLC

  datatype OverpaymentDisallowanceMode =
    | DisallowExcessOnly     // Allow valid 9.3% credit; disallow only overpayment excess above computed elective tax
    | DisallowEntireCredit   // Literal reading of s17052.10::e(1)(B): disallow entire entity credit if payments > elective tax

  const ACTIVE_SMLLC_CAP_RULE: RuleChoice<SmllcCapMode> := RuleChoice(
    "CA-3804CR-SMLLC-CAP",
    InstructionSmllcCap,
    StatuteNoSmllcCap,
    "Cal. R&TC § 17039(g)(1)-(3); Cal. R&TC § 23038(b)(2)(B)(iii); " + CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01,
    CaSourceIds.CA_RTC_s17052_10__a + " (read in isolation without § 17039(g))",
    "Neon High web adjudication (FLIP_DEFAULT): Cal. R&TC § 23038(b)(2)(B)(iii) carves § 17039 out of disregarded-entity conformity, and Cal. R&TC § 17039(g)(1)-(3) explicitly caps any Part 10 credit attributable to a disregarded SMLLC at the owner's incremental regular tax (tax with SMLLC minus tax without SMLLC), matching 2025 FTB Form 3804-CR Instructions General Information E."
  )

  const ACTIVE_OVERPAYMENT_DISALLOWANCE_RULE: RuleChoice<OverpaymentDisallowanceMode> := RuleChoice(
    "CA-3804CR-OVERPAY-DISALLOW",
    DisallowExcessOnly,
    DisallowEntireCredit,
    CaSourceIds.CA_RTC_s17052_10__e,
    CaSourceIds.CA_RTC_s17052_10__e,
    "Ambiguous wording in § 17052.10(e)(1)(B): 'Any disallowance of a credit ... due to ... Payments made for the taxable year exceed the elective tax computed under Part 10.4.' DisallowExcessOnly preserves the valid 9.3% qualified amount (consistent with § 17052.10(b)(2) and Form 3804-CR e-limitations::b01), rather than forfeiting the entire credit on an overpayment."
  )

  const FISCAL_YEAR_2026_OVERRIDE: RuleOverride := RuleOverride(
    "CA-3804CR-FISCAL-2026",
    CaSourceIds.CA_RTC_s17052_10__a + ", " + CaSourceIds.CORPUS_ca_3804cr_inst_2025__general_information__b01 + ", " + CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_1_column_c_pte_elective_tax_credit_s__b01,
    CaSourceIds.CA_RTC_s17052_10__d + ", " + CaSourceIds.CA_RTC_s17052_10__j,
    "Electing qualified PTE files on a fiscal-year basis (§ 18566) for its taxable year beginning in 2025, and the qualified taxpayer's taxable year begins in 2026.",
    "§ 17052.10(d) begins 'Notwithstanding subdivision (a)' and expressly allows the credit in the owner's TY 2026 despite the general TY 2021-2025 sunset in § 17052.10(a) and the Form 3804-CR same-year instruction."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_SMLLC_CAP_RULE.id,
        "CA_RTC_17053_98_PteCredit",
        "partial_conflict",
        "InstructionSmllcCap",
        "StatuteNoSmllcCap",
        ACTIVE_SMLLC_CAP_RULE.chosenSource,
        ACTIVE_SMLLC_CAP_RULE.rejectedSource,
        "Taxpayer claims PTE credit through a disregarded SMLLC exceeding (regularTaxWithSmllc - regularTaxWithoutSmllc).",
        ACTIVE_SMLLC_CAP_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_OVERPAYMENT_DISALLOWANCE_RULE.id,
        "CA_RTC_17053_98_PteCredit",
        "choice",
        "DisallowExcessOnly",
        "DisallowEntireCredit",
        ACTIVE_OVERPAYMENT_DISALLOWANCE_RULE.chosenSource,
        ACTIVE_OVERPAYMENT_DISALLOWANCE_RULE.rejectedSource,
        "Electing PTE paymentsMade exceed computed elective tax (9.3% of QNI).",
        ACTIVE_OVERPAYMENT_DISALLOWANCE_RULE.reason
      ),
      RuleConflictRecord(
        FISCAL_YEAR_2026_OVERRIDE.id,
        "CA_RTC_17053_98_PteCredit",
        "effective_date",
        "AllowCreditInOwnerTY2026ForFiscal2025Pte",
        "SameYearTY2021To2025Only",
        FISCAL_YEAR_2026_OVERRIDE.overrideSource,
        FISCAL_YEAR_2026_OVERRIDE.baseSource,
        FISCAL_YEAR_2026_OVERRIDE.whenDesc,
        FISCAL_YEAR_2026_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // Types: Policy, Inputs (`Facts`), Carryover Aging, and `ReturnSnapshot`
  // =========================================================================

  datatype Policy = Policy(
    smllcCapMode: SmllcCapMode,
    overpaymentMode: OverpaymentDisallowanceMode
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_SMLLC_CAP_RULE.chosen,
    ACTIVE_OVERPAYMENT_DISALLOWANCE_RULE.chosen
  )

  datatype EntityTaxType =
    | Partnership
    | SCorp
    | OtherEntityType

  datatype OwnerEntityKind =
    | Individual
    | Fiduciary
    | EstateOrTrust
    | PartnershipOwner
    | CorporationOwner
    | DisregardedNonLlc
    | DisregardedSmllc

  datatype SmllcOwnerKind =
    | NoSmllcOwner
    | SmllcOwnedByIndividual
    | SmllcOwnedByFiduciary
    | SmllcOwnedByEstateOrTrust
    | SmllcOwnedByPartnership
    | SmllcOwnedByOther

  datatype MfsCreditSplit =
    | NoSplit
    | FullToTaxpayer
    | EqualHalf
    | FullToOtherSpouse

  datatype PteEntry = PteEntry(
    entityTaxType: EntityTaxType,
    isPubliclyTradedPartnership: bool,
    inCombinedReportingGroup: bool,
    allOwnersCorporationsOrPitTaxpayers: bool,
    electionMadeOnOriginalTimelyReturn: bool,
    entityTaxYearBeginYear: int,
    isFiscalYearFiler: bool,
    ownerKind: OwnerEntityKind,
    smllcOwnerKind: SmllcOwnerKind,
    ownerConsented: bool,
    guaranteedPayments: Dollars,         // IRC § 707(c) guaranteed payments
    distributiveOrProRataShare: Dollars, // Pro rata or distributive share of income
    timelyPaymentMade: bool,             // R&TC § 19904(b) (upstream fact; § 19904 omitted from packet)
    paymentsMade: Dollars                // Total elective tax payments made for the taxable year
  )

  /*
   * Unexpired carryover vintages entering the current taxable year.
   * Under R&TC § 17052.10(c), unused credit carries over for the following
   * taxable year and succeeding four years (5 carryover years total):
   *   - `age5`: credit originating in T-5 (final eligible year; unused portion expires after T)
   *   - `age4`: credit originating in T-4
   *   - `age3`: credit originating in T-3
   *   - `age2`: credit originating in T-2
   *   - `age1`: credit originating in T-1
   */
  datatype CarryoverVintages = CarryoverVintages(
    age5: Dollars,
    age4: Dollars,
    age3: Dollars,
    age2: Dollars,
    age1: Dollars
  )

  function SumVintages(v: CarryoverVintages): Dollars {
    v.age5 + v.age4 + v.age3 + v.age2 + v.age1
  }

  predicate VintagesNonNeg(v: CarryoverVintages) {
    v.age5 >= 0 && v.age4 >= 0 && v.age3 >= 0 && v.age2 >= 0 && v.age1 >= 0
  }

  datatype Facts = Facts(
    taxYear: int,
    filingStatus: FilingStatus,
    mfsSplit: MfsCreditSplit,
    isTrustTaxpayer: bool,
    trustCreditPassedToBeneficiaries: Dollars,
    pteEntries: seq<PteEntry>,
    priorCarryoverVintages: CarryoverVintages,
    regularTaxBeforePte: Dollars,        // Regular tax (after exemption / higher-priority credits) before Form 3804-CR
    otherCreditsBeforePte: Dollars,      // Additional non-PTE credits reducing regular tax before Form 3804-CR
    tentativeMinTax: Dollars,            // Schedule P Tentative Minimum Tax (TMT)
    regularTaxWithSmllc: Dollars,        // Regular tax figured with disregarded SMLLC income (Form 3804-CR inst)
    regularTaxWithoutSmllc: Dollars      // Regular tax figured without disregarded SMLLC income (Form 3804-CR inst)
  )

  predicate ValidFacts(f: Facts) {
    VintagesNonNeg(f.priorCarryoverVintages)
    && f.trustCreditPassedToBeneficiaries >= 0
    && f.regularTaxBeforePte >= 0
    && f.otherCreditsBeforePte >= 0
    && f.tentativeMinTax >= 0
    && f.regularTaxWithSmllc >= 0
    && f.regularTaxWithoutSmllc >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    partITotalCredit: Dollars,           // Form 3804-CR Part I, Line 2
    currentCredit: Dollars,              // Form 3804-CR Part II, Line 1
    priorCarryover: Dollars,             // Form 3804-CR Part II, Line 2
    totalAvailableCredit: Dollars,       // Form 3804-CR Part II, Line 3
    creditUsed: Dollars,                 // Form 3804-CR Part II, Line 4 (credit code 242)
    carryforward: Dollars,               // Form 3804-CR Part II, Line 5 (Line 3 - Line 4)
    expiringUnusedAge5: Dollars,         // Unused age-5 carryover expiring at end of current year
    endingVintages: CarryoverVintages,   // Unexpired carryover vintages entering year T+1
    regularTaxAfterPte: Dollars,         // Regular tax remaining after PTE credit (may be < TMT)
    amtAfterPte: Dollars,                // AMT remaining (cannot be reduced by PTE credit)
    ostcNetTaxAddBack: Dollars,          // R&TC § 17052.10(f) add-back for §§ 18001/18002 OSTC
    creditAssigned: Dollars,             // Must be 0 (non-assignable)
    creditCarriedBack: Dollars,          // Must be 0 (no carryback)
    hasMathErrorDisallowance: bool       // R&TC § 17052.10(e)(1) math-error flag
  )

  // =========================================================================
  // Clause-Atomic Statutory Rules (citing exact packet `block_id`s)
  // =========================================================================

  // `ca-rtc-2025::sec::s17052.10::a`
  // General taxable-year window: beginning on or after Jan 1, 2021, and before Jan 1, 2026.
  predicate Clause_17052_10_a_GeneralTaxYearWindow(taxYear: int) {
    STATUTORY_START_YEAR <= taxYear && taxYear <= STATUTORY_END_YEAR
  }

  // `ca-rtc-2025::sec::s17052.10::d`, `ca-rtc-2025::sec::s17052.10::j`
  // Fiscal-year PTE override: notwithstanding (a), a fiscal-year PTE electing for TY 2025
  // yields credit in the qualified taxpayer's TY 2026.
  predicate Clause_17052_10_d_FiscalYearOverride(taxYear: int, e: PteEntry) {
    |FISCAL_YEAR_2026_OVERRIDE.id| > 0
    && taxYear == FISCAL_OVERRIDE_YEAR
    && e.isFiscalYearFiler
    && e.entityTaxYearBeginYear == STATUTORY_END_YEAR
  }

  // `ca-rtc-2025::sec::s17052.10::a`, `::d`, `::j` & `ca-3804cr-inst-2025::sec::line-1-column-c-pte-elective-tax-credit-s::b01`
  predicate Clause_17052_10_ad_EntryTaxYearEligible(taxYear: int, e: PteEntry) {
    (Clause_17052_10_a_GeneralTaxYearWindow(taxYear) && e.entityTaxYearBeginYear == taxYear)
    || Clause_17052_10_d_FiscalYearOverride(taxYear, e)
  }

  // `ca-rtc-2025::sec::s17052.10::b-1` & `ca-3804cr-inst-2025::sec::b-definitions::b01`
  // Electing qualified entity criteria (referencing § 19902 and Part 10.4).
  predicate Clause_17052_10_b1_EntityIsQualified(e: PteEntry) {
    (e.entityTaxType == Partnership || e.entityTaxType == SCorp)
    && !e.isPubliclyTradedPartnership
    && !e.inCombinedReportingGroup
    && e.allOwnersCorporationsOrPitTaxpayers
    && e.electionMadeOnOriginalTimelyReturn
  }

  // `ca-rtc-2025::sec::s17052.10::b-3-A`
  // Direct qualified taxpayer: § 17004 taxpayer (excluding partnerships) that consented.
  // (`CorporationOwner` excluded per Form 3804-CR `b-definitions::b02`: individual, fiduciary, estate, or trust.)
  predicate Clause_17052_10_b3A_DirectQualifiedOwner(e: PteEntry) {
    (e.ownerKind == Individual || e.ownerKind == Fiduciary || e.ownerKind == EstateOrTrust)
    && e.ownerConsented
  }

  // `ca-rtc-2025::sec::s17052.10::b-3-B`
  // General exclusion: disregarded business entities and their partners/members are excluded.
  predicate Clause_17052_10_b3B_DisregardedExcluded(e: PteEntry) {
    e.ownerKind == DisregardedNonLlc || e.ownerKind == DisregardedSmllc
  }

  // `ca-rtc-2025::sec::s17052.10::b-3-C`
  // Exception to (B): disregarded LLC (SMLLC) owned by a consenting § 17004 PIT taxpayer (excl. partnership).
  predicate Clause_17052_10_b3C_SmllcException(e: PteEntry) {
    e.ownerKind == DisregardedSmllc
    && (e.smllcOwnerKind == SmllcOwnedByIndividual
        || e.smllcOwnerKind == SmllcOwnedByFiduciary
        || e.smllcOwnerKind == SmllcOwnedByEstateOrTrust)
    && e.ownerConsented
  }

  // Combined owner eligibility: if disregarded under `(b)(3)(B)`, only the `(b)(3)(C)` SMLLC
  // exception qualifies; otherwise direct `(b)(3)(A)` eligibility governs.
  predicate Clause_17052_10_b3_OwnerIsQualified(e: PteEntry) {
    if Clause_17052_10_b3B_DisregardedExcluded(e) then
      Clause_17052_10_b3C_SmllcException(e)
    else
      Clause_17052_10_b3A_DirectQualifiedOwner(e)
  }

  // `ca-rtc-2025::sec::s17052.10::b-2`
  // Qualified income base: guaranteed payments (§ 707(c)) + pro rata / distributive share, floored at 0.
  function Clause_17052_10_b2_QualifiedIncomeBase(e: PteEntry): Dollars {
    Pos(e.guaranteedPayments + e.distributiveOrProRataShare)
  }

  // `ca-rtc-2025::sec::s17052.10::b-2`
  // Qualified amount: 9.3% of qualified income base, exact whole-dollar half-up rounding.
  function Clause_17052_10_b2_QualifiedAmount(e: PteEntry): Dollars {
    RoundRatio(Clause_17052_10_b2_QualifiedIncomeBase(e) * PTE_RATE_NUMERATOR, PTE_RATE_DENOMINATOR)
  }

  // `ca-rtc-2025::sec::s17052.10::e` (subparagraph (1)(A))
  predicate Clause_17052_10_e1A_TimelyPaymentFailed(e: PteEntry) {
    !e.timelyPaymentMade
  }

  // `ca-rtc-2025::sec::s17052.10::e` (subparagraph (1)(B))
  predicate Clause_17052_10_e1B_PaymentsExceedElectiveTax(e: PteEntry) {
    e.paymentsMade > Clause_17052_10_b2_QualifiedAmount(e)
  }

  // `ca-rtc-2025::sec::s17052.10::e` (subparagraph (1)(C))
  predicate Clause_17052_10_e1C_NoValidElection(e: PteEntry) {
    !Clause_17052_10_b1_EntityIsQualified(e)
  }

  // `ca-rtc-2025::sec::s17052.10::e` (paragraph (1))
  predicate Clause_17052_10_e1_EntryHasMathError(e: PteEntry) {
    Clause_17052_10_e1A_TimelyPaymentFailed(e)
    || Clause_17052_10_e1B_PaymentsExceedElectiveTax(e)
    || Clause_17052_10_e1C_NoValidElection(e)
  }

  predicate Clause_17052_10_e1_AnyMathError(entries: seq<PteEntry>) {
    if |entries| == 0 then false
    else Clause_17052_10_e1_EntryHasMathError(entries[0])
         || Clause_17052_10_e1_AnyMathError(entries[1..])
  }

  // Effective allowed credit for a single electing qualified PTE row (Form 3804-CR Part I, Col (c)).
  // Applies `ACTIVE_OVERPAYMENT_DISALLOWANCE_RULE` via `policy.overpaymentMode`.
  function Clause_17052_10_EntryCredit(taxYear: int, e: PteEntry, policy: Policy): Dollars {
    if !Clause_17052_10_ad_EntryTaxYearEligible(taxYear, e) then 0
    else if !Clause_17052_10_b1_EntityIsQualified(e) then 0
    else if !Clause_17052_10_b3_OwnerIsQualified(e) then 0
    else if Clause_17052_10_e1A_TimelyPaymentFailed(e) then 0
    else if policy.overpaymentMode == DisallowEntireCredit && Clause_17052_10_e1B_PaymentsExceedElectiveTax(e) then 0
    else Clause_17052_10_b2_QualifiedAmount(e)
  }

  // `ca-3804cr-face-2025::sec::face-part-i::b01`
  // Sum of Part I, column (c) credits across all electing qualified PTEs.
  function Clause_Inst_PartI_Line2_Total(taxYear: int, entries: seq<PteEntry>, policy: Policy): Dollars {
    if |entries| == 0 then 0
    else Clause_17052_10_EntryCredit(taxYear, entries[0], policy)
         + Clause_Inst_PartI_Line2_Total(taxYear, entries[1..], policy)
  }

  // Subset sum of Part I credits attributable to qualifying disregarded SMLLCs.
  function Clause_Inst_PartI_SmllcSubtotal(taxYear: int, entries: seq<PteEntry>, policy: Policy): Dollars {
    if |entries| == 0 then 0
    else
      (if entries[0].ownerKind == DisregardedSmllc
       then Clause_17052_10_EntryCredit(taxYear, entries[0], policy)
       else 0)
      + Clause_Inst_PartI_SmllcSubtotal(taxYear, entries[1..], policy)
  }

  // `ca-3804cr-inst-2025::sec::b-definitions::b02`
  // Trust pass-through to beneficiaries (reduces trust's retained credit).
  function Clause_Inst_b02_RetainedAfterTrustPassThrough(f: Facts, partITotal: Dollars): Dollars {
    if f.isTrustTaxpayer then
      partITotal - Min(Pos(f.trustCreditPassedToBeneficiaries), Pos(partITotal))
    else
      partITotal
  }

  // `ca-3804cr-inst-2025::sec::e-limitations::b01`
  // Spouse/RDP separate return split rule: either taken entirely by one spouse/RDP or divided equally.
  function Clause_Inst_e_ApplyMfsSplit(fs: FilingStatus, split: MfsCreditSplit, amount: Dollars): Dollars {
    if fs != MFS then amount
    else match split {
      case NoSplit => amount
      case FullToTaxpayer => amount
      case EqualHalf => RoundRatio(amount, 2)
      case FullToOtherSpouse => 0
    }
  }

  // `ca-3804cr-face-2025::sec::face-part-ii::b01` & `ca-3804cr-inst-2025::sec::line-1-total-credit-from-electing-qualified-ptes::b01`
  function Clause_Inst_PartII_Line1_CurrentCredit(f: Facts, policy: Policy): Dollars {
    var partITotal := Clause_Inst_PartI_Line2_Total(f.taxYear, f.pteEntries, policy);
    var retained := Clause_Inst_b02_RetainedAfterTrustPassThrough(f, partITotal);
    Clause_Inst_e_ApplyMfsSplit(f.filingStatus, f.mfsSplit, retained)
  }

  // SMLLC portion of current credit, bounded by current credit after trust pass-through & MFS split.
  function Clause_Inst_CurrentSmllcCredit(f: Facts, policy: Policy): Dollars {
    var current := Clause_Inst_PartII_Line1_CurrentCredit(f, policy);
    var rawSmllc := Clause_Inst_PartI_SmllcSubtotal(f.taxYear, f.pteEntries, policy);
    var splitSmllc := Clause_Inst_e_ApplyMfsSplit(f.filingStatus, f.mfsSplit, rawSmllc);
    Min(Pos(splitSmllc), Pos(current))
  }

  // `ca-3804cr-face-2025::sec::face-part-ii::b01` & `ca-3804cr-inst-2025::sec::line-2-credit-carryover-from-prior-year::b01`
  function Clause_Inst_PartII_Line2_PriorCarryover(f: Facts): Dollars {
    SumVintages(f.priorCarryoverVintages)
  }

  // `ca-3804cr-face-2025::sec::face-part-ii::b01`
  // Line 3 = Line 1 + Line 2.
  function Clause_Inst_PartII_Line3_TotalAvailable(f: Facts, policy: Policy): Dollars {
    Clause_Inst_PartII_Line1_CurrentCredit(f, policy) + Clause_Inst_PartII_Line2_PriorCarryover(f)
  }

  // `ca-3804cr-inst-2025::sec::general-information::b03`
  // For TY 2024-2026, the $5,000,000 business credit limitation does NOT apply to the PTE credit.
  predicate Clause_Inst_GenInfo_b03_CreditLimitExempt(taxYear: int) {
    CREDIT_LIMIT_EXEMPT_START <= taxYear && taxYear <= CREDIT_LIMIT_EXEMPT_END
  }

  // `ca-rtc-2025::sec::s17052.10::a`, `ca-3804cr-inst-2025::sec::general-information::b03`, `::e-limitations::b01`
  // Net regular tax available to be offset by the PTE credit.
  // Crucially, NOT floored at Tentative Minimum Tax (credit CAN reduce regular tax below TMT).
  function Clause_17052_10_a_NetTaxForPte(f: Facts): Dollars {
    Pos(f.regularTaxBeforePte - f.otherCreditsBeforePte)
  }

  // `ca-3804cr-inst-2025::sec::e-limitations::b01`
  // Alternative Minimum Tax (AMT) payable before PTE credit — CANNOT be reduced by PTE credit.
  function Clause_Inst_e_AmtLiability(f: Facts): Dollars {
    Pos(f.tentativeMinTax - f.regularTaxBeforePte)
  }

  // `ca-3804cr-inst-2025::sec::e-limitations::b01`
  // Incremental regular tax attributable to disregarded SMLLC income.
  function Clause_Inst_e_SmllcIncrementalRegularTax(f: Facts): Dollars {
    Pos(f.regularTaxWithSmllc - f.regularTaxWithoutSmllc)
  }

  // `ca-3804cr-inst-2025::sec::e-limitations::b01` & `ACTIVE_SMLLC_CAP_RULE`
  // Effective available credit after optional SMLLC with-and-without cap.
  function Clause_17052_10_EffectiveAvailableCredit(f: Facts, policy: Policy): Dollars {
    var totalAvailable := Clause_Inst_PartII_Line3_TotalAvailable(f, policy);
    if policy.smllcCapMode == StatuteNoSmllcCap then
      totalAvailable
    else
      var smllcCredit := Clause_Inst_CurrentSmllcCredit(f, policy);
      var smllcCap := Clause_Inst_e_SmllcIncrementalRegularTax(f);
      var excessSmllc := Pos(smllcCredit - smllcCap);
      totalAvailable - excessSmllc
  }

  // `ca-rtc-2025::sec::s17052.10::a`, `::c`, `ca-3804cr-face-2025::sec::face-part-ii::b01`,
  // `ca-3804cr-inst-2025::sec::a-purpose::b01`, `::e-limitations::b02`
  // Non-refundable credit claimed (Form 3804-CR Part II, Line 4).
  // Does NOT apply the $5,000,000 cap during TY 2024-2026 (`general-information::b03`).
  function Clause_Inst_PartII_Line4_CreditUsed(f: Facts, policy: Policy): Dollars {
    var effectiveAvail := Clause_17052_10_EffectiveAvailableCredit(f, policy);
    var netTaxCap := Clause_17052_10_a_NetTaxForPte(f);
    var rawUsed := Min(effectiveAvail, netTaxCap);
    if Clause_Inst_GenInfo_b03_CreditLimitExempt(f.taxYear) then
      rawUsed
    else
      Min(rawUsed, BUSINESS_CREDIT_CAP)
  }

  // `ca-3804cr-face-2025::sec::face-part-ii::b01` & `ca-rtc-2025::sec::s17052.10::c`
  // Line 5 = Line 3 - Line 4.
  function Clause_Inst_PartII_Line5_Carryforward(f: Facts, policy: Policy): Dollars {
    Clause_Inst_PartII_Line3_TotalAvailable(f, policy) - Clause_Inst_PartII_Line4_CreditUsed(f, policy)
  }

  // `ca-rtc-2025::sec::s17052.10::c` & `ca-3804cr-inst-2025::sec::f-carryover::b01`
  // FIFO consumption of carryover vintages (earliest taxable year first; unused age5 expires).
  function Clause_17052_10_c_FifoAging(
    v: CarryoverVintages,
    currentCredit: Dollars,
    creditUsed: Dollars
  ): (Dollars, CarryoverVintages) {
    var used5 := Min(Pos(creditUsed), Pos(v.age5));
    var rem4 := Pos(creditUsed) - used5;
    var used4 := Min(rem4, Pos(v.age4));
    var rem3 := rem4 - used4;
    var used3 := Min(rem3, Pos(v.age3));
    var rem2 := rem3 - used3;
    var used2 := Min(rem2, Pos(v.age2));
    var rem1 := rem2 - used2;
    var used1 := Min(rem1, Pos(v.age1));
    var rem0 := rem1 - used1;
    var usedCurr := Min(rem0, Pos(currentCredit));

    var expiringAge5 := Pos(v.age5) - used5;
    var nextVintages := CarryoverVintages(
      Pos(v.age4) - used4,
      Pos(v.age3) - used3,
      Pos(v.age2) - used2,
      Pos(v.age1) - used1,
      Pos(currentCredit) - usedCurr
    );
    (expiringAge5, nextVintages)
  }

  // `ca-rtc-2025::sec::s17052.10::f`
  // For TY 2022-2026, OSTC "net tax" (§§ 18001/18002) is increased by the PTE credit reducing net tax.
  function Clause_17052_10_f_OstcNetTaxAddBack(taxYear: int, creditUsed: Dollars): Dollars {
    if OSTC_ADDBACK_START <= taxYear && taxYear <= OSTC_ADDBACK_END then creditUsed else 0
  }

  // =========================================================================
  // Declarative Statute Predicate & Runtime Checker
  // =========================================================================

  predicate ReturnObeys_CA_PteCredit(f: Facts, r: ReturnSnapshot, policy: Policy)
    requires ValidFacts(f)
  {
    var expectedPartI := Clause_Inst_PartI_Line2_Total(f.taxYear, f.pteEntries, policy);
    var expectedCurrent := Clause_Inst_PartII_Line1_CurrentCredit(f, policy);
    var expectedPrior := Clause_Inst_PartII_Line2_PriorCarryover(f);
    var expectedAvail := Clause_Inst_PartII_Line3_TotalAvailable(f, policy);
    var expectedUsed := Clause_Inst_PartII_Line4_CreditUsed(f, policy);
    var expectedCarry := Clause_Inst_PartII_Line5_Carryforward(f, policy);
    var fifo := Clause_17052_10_c_FifoAging(f.priorCarryoverVintages, expectedCurrent, expectedUsed);
    var expectedRegAfter := Clause_17052_10_a_NetTaxForPte(f) - expectedUsed;
    var expectedAmtAfter := Clause_Inst_e_AmtLiability(f);
    var expectedOstc := Clause_17052_10_f_OstcNetTaxAddBack(f.taxYear, expectedUsed);
    var expectedMathErr := Clause_17052_10_e1_AnyMathError(f.pteEntries);

    r.partITotalCredit == expectedPartI
    && r.currentCredit == expectedCurrent
    && r.priorCarryover == expectedPrior
    && r.totalAvailableCredit == expectedAvail
    && r.creditUsed == expectedUsed
    && r.carryforward == expectedCarry
    && r.expiringUnusedAge5 == fifo.0
    && r.endingVintages == fifo.1
    && r.regularTaxAfterPte == expectedRegAfter
    && r.amtAfterPte == expectedAmtAfter
    && r.ostcNetTaxAddBack == expectedOstc
    && r.creditAssigned == 0
    && r.creditCarriedBack == 0
    && r.hasMathErrorDisallowance == expectedMathErr
  }

  // Typed violation helpers (keeps Z3 context crisp and clean)
  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("CA R&TC § 17052.10 (Form 3804-CR)", clause, reason, expected, actual)]
  }

  function CheckBool(
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation(
      "CA R&TC § 17052.10 (Form 3804-CR)",
      clause,
      reason,
      if expected then 1 else 0,
      if actual then 1 else 0
    )]
  }

  function Check_CA_PteCredit(f: Facts, r: ReturnSnapshot, policy: Policy): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_CA_PteCredit(f, r, policy)| == 0 <==> ReturnObeys_CA_PteCredit(f, r, policy)
  {
    var expectedPartI := Clause_Inst_PartI_Line2_Total(f.taxYear, f.pteEntries, policy);
    var expectedCurrent := Clause_Inst_PartII_Line1_CurrentCredit(f, policy);
    var expectedPrior := Clause_Inst_PartII_Line2_PriorCarryover(f);
    var expectedAvail := Clause_Inst_PartII_Line3_TotalAvailable(f, policy);
    var expectedUsed := Clause_Inst_PartII_Line4_CreditUsed(f, policy);
    var expectedCarry := Clause_Inst_PartII_Line5_Carryforward(f, policy);
    var fifo := Clause_17052_10_c_FifoAging(f.priorCarryoverVintages, expectedCurrent, expectedUsed);
    var expectedRegAfter := Clause_17052_10_a_NetTaxForPte(f) - expectedUsed;
    var expectedAmtAfter := Clause_Inst_e_AmtLiability(f);
    var expectedOstc := Clause_17052_10_f_OstcNetTaxAddBack(f.taxYear, expectedUsed);
    var expectedMathErr := Clause_17052_10_e1_AnyMathError(f.pteEntries);

    CheckEq("Part I Line 2", "Part I total PTE credit mismatch", expectedPartI, r.partITotalCredit)
    + CheckEq("Part II Line 1", "Current-year PTE credit mismatch (after trust pass-through / MFS split)", expectedCurrent, r.currentCredit)
    + CheckEq("Part II Line 2", "Prior-year carryover mismatch", expectedPrior, r.priorCarryover)
    + CheckEq("Part II Line 3", "Total available credit (Line 1 + Line 2) mismatch", expectedAvail, r.totalAvailableCredit)
    + CheckEq("Part II Line 4", "Credit claimed mismatch (non-refundable / TMT / SMLLC cap)", expectedUsed, r.creditUsed)
    + CheckEq("Part II Line 5", "Carryforward (Line 3 - Line 4) mismatch", expectedCarry, r.carryforward)
    + CheckEq("§ 17052.10(c) FIFO exp", "Expiring unused age-5 carryover mismatch", fifo.0, r.expiringUnusedAge5)
    + CheckEq("§ 17052.10(c) FIFO age5", "Ending age-5 carryover vintage mismatch", fifo.1.age5, r.endingVintages.age5)
    + CheckEq("§ 17052.10(c) FIFO age4", "Ending age-4 carryover vintage mismatch", fifo.1.age4, r.endingVintages.age4)
    + CheckEq("§ 17052.10(c) FIFO age3", "Ending age-3 carryover vintage mismatch", fifo.1.age3, r.endingVintages.age3)
    + CheckEq("§ 17052.10(c) FIFO age2", "Ending age-2 carryover vintage mismatch", fifo.1.age2, r.endingVintages.age2)
    + CheckEq("§ 17052.10(c) FIFO age1", "Ending age-1 carryover vintage mismatch", fifo.1.age1, r.endingVintages.age1)
    + CheckEq("§ 17052.10(a) RegTax", "Regular tax after PTE credit mismatch", expectedRegAfter, r.regularTaxAfterPte)
    + CheckEq("Form 3804-CR E AMT", "AMT cannot be reduced by PTE credit", expectedAmtAfter, r.amtAfterPte)
    + CheckEq("§ 17052.10(f) OSTC", "OSTC net-tax add-back mismatch", expectedOstc, r.ostcNetTaxAddBack)
    + CheckEq("Form 3804-CR E Assign", "PTE credit cannot be assigned", 0, r.creditAssigned)
    + CheckEq("Form 3804-CR F Carryback", "PTE credit cannot be carried back", 0, r.creditCarriedBack)
    + CheckBool("§ 17052.10(e)(1) MathErr", "Math-error disallowance flag mismatch", expectedMathErr, r.hasMathErrorDisallowance)
  }

  // Convenience entry point using `DEFAULT_POLICY`.
  function Check_CA_PteCredit_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_CA_PteCredit_Default(f, r)| == 0 <==> ReturnObeys_CA_PteCredit(f, r, DEFAULT_POLICY)
  {
    Check_CA_PteCredit(f, r, DEFAULT_POLICY)
  }

  // =========================================================================
  // Statutory Subdivision Coverage & Compiled Citations
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17052_10_a_GeneralTaxYearWindow", [CaSourceIds.CA_RTC_s17052_10__a]),
      ClauseCitation("Clause_17052_10_d_FiscalYearOverride", [CaSourceIds.CA_RTC_s17052_10__d, CaSourceIds.CA_RTC_s17052_10__j]),
      ClauseCitation("Clause_17052_10_ad_EntryTaxYearEligible", [
        CaSourceIds.CA_RTC_s17052_10__a,
        CaSourceIds.CA_RTC_s17052_10__d,
        CaSourceIds.CA_RTC_s17052_10__j,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_1_column_c_pte_elective_tax_credit_s__b01
      ]),
      ClauseCitation("Clause_17052_10_b1_EntityIsQualified", [
        CaSourceIds.CA_RTC_s17052_10__b_1,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__b_definitions__b01
      ]),
      ClauseCitation("Clause_17052_10_b3A_DirectQualifiedOwner", [
        CaSourceIds.CA_RTC_s17052_10__b_3_A,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__b_definitions__b02
      ]),
      ClauseCitation("Clause_17052_10_b3B_DisregardedExcluded", [CaSourceIds.CA_RTC_s17052_10__b_3_B]),
      ClauseCitation("Clause_17052_10_b3C_SmllcException", [CaSourceIds.CA_RTC_s17052_10__b_3_C]),
      ClauseCitation("Clause_17052_10_b3_OwnerIsQualified", [
        CaSourceIds.CA_RTC_s17052_10__b_3_A,
        CaSourceIds.CA_RTC_s17052_10__b_3_B,
        CaSourceIds.CA_RTC_s17052_10__b_3_C
      ]),
      ClauseCitation("Clause_17052_10_b2_QualifiedIncomeBase", [CaSourceIds.CA_RTC_s17052_10__b_2]),
      ClauseCitation("Clause_17052_10_b2_QualifiedAmount", [CaSourceIds.CA_RTC_s17052_10__b_2]),
      ClauseCitation("Clause_17052_10_e1A_TimelyPaymentFailed", [CaSourceIds.CA_RTC_s17052_10__e]),
      ClauseCitation("Clause_17052_10_e1B_PaymentsExceedElectiveTax", [CaSourceIds.CA_RTC_s17052_10__e]),
      ClauseCitation("Clause_17052_10_e1C_NoValidElection", [CaSourceIds.CA_RTC_s17052_10__e]),
      ClauseCitation("Clause_17052_10_e1_EntryHasMathError", [CaSourceIds.CA_RTC_s17052_10__e]),
      ClauseCitation("Clause_17052_10_e1_AnyMathError", [CaSourceIds.CA_RTC_s17052_10__e]),
      ClauseCitation("Clause_17052_10_EntryCredit", [
        CaSourceIds.CA_RTC_s17052_10__a,
        CaSourceIds.CA_RTC_s17052_10__b_1,
        CaSourceIds.CA_RTC_s17052_10__b_2,
        CaSourceIds.CA_RTC_s17052_10__e
      ]),
      ClauseCitation("Clause_Inst_PartI_Line2_Total", [CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_Inst_PartI_SmllcSubtotal", [CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01]),
      ClauseCitation("Clause_Inst_b02_RetainedAfterTrustPassThrough", [CaSourceIds.CORPUS_ca_3804cr_inst_2025__b_definitions__b02]),
      ClauseCitation("Clause_Inst_e_ApplyMfsSplit", [CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01]),
      ClauseCitation("Clause_Inst_PartII_Line1_CurrentCredit", [
        CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_1_total_credit_from_electing_qualified_ptes__b01
      ]),
      ClauseCitation("Clause_Inst_CurrentSmllcCredit", [CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01]),
      ClauseCitation("Clause_Inst_PartII_Line2_PriorCarryover", [
        CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_2_credit_carryover_from_prior_year__b01
      ]),
      ClauseCitation("Clause_Inst_PartII_Line3_TotalAvailable", [CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_Inst_GenInfo_b03_CreditLimitExempt", [CaSourceIds.CORPUS_ca_3804cr_inst_2025__general_information__b03]),
      ClauseCitation("Clause_17052_10_a_NetTaxForPte", [
        CaSourceIds.CA_RTC_s17052_10__a,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__general_information__b03,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01
      ]),
      ClauseCitation("Clause_Inst_e_AmtLiability", [CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01]),
      ClauseCitation("Clause_Inst_e_SmllcIncrementalRegularTax", [CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01]),
      ClauseCitation("Clause_17052_10_EffectiveAvailableCredit", [CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01]),
      ClauseCitation("Clause_Inst_PartII_Line4_CreditUsed", [
        CaSourceIds.CA_RTC_s17052_10__a,
        CaSourceIds.CA_RTC_s17052_10__c,
        CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__a_purpose__b01,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_4_credit_claimed__b01
      ]),
      ClauseCitation("Clause_Inst_PartII_Line5_Carryforward", [
        CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_ii__b01,
        CaSourceIds.CA_RTC_s17052_10__c
      ]),
      ClauseCitation("Clause_17052_10_c_FifoAging", [
        CaSourceIds.CA_RTC_s17052_10__c,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__f_carryover__b01
      ]),
      ClauseCitation("Clause_17052_10_f_OstcNetTaxAddBack", [CaSourceIds.CA_RTC_s17052_10__f])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17053_98_PteCredit",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17052_10],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__b, "Lead-in definitions header ('For purposes of this section:'); operative definitions are in (b)(1)-(3)."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__b_3, "Lead-in header for 'Qualified taxpayer'; operative rules are formalized in (b)(3)(A)-(C)."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__g, "FTB regulatory rulemaking authority and APA exemption are administrative provisions outside return arithmetic."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__h, "Legislative goal findings under R&TC § 41 for COVID-19 small business relief have no return calculation."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__i, "Historical applicability clause for Chapter 3 of Statutes of 2022 amendments (TY 2021-2026) already reflected in TY 2025 rules."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__k, "Statutory December 1, 2027 repeal date sunset clause has no numeric effect on TY 2025 returns.")
      ]
    )
  }

  // =========================================================================
  // Supporting Non-Negativity Helper Lemmas
  // =========================================================================

  lemma EntryCreditNonNeg(taxYear: int, e: PteEntry, policy: Policy)
    ensures Clause_17052_10_EntryCredit(taxYear, e, policy) >= 0
  {
    var base := Clause_17052_10_b2_QualifiedIncomeBase(e);
    assert base >= 0;
    RoundRatioNonNeg(base * PTE_RATE_NUMERATOR, PTE_RATE_DENOMINATOR);
  }

  lemma PartITotalNonNeg(taxYear: int, entries: seq<PteEntry>, policy: Policy)
    ensures Clause_Inst_PartI_Line2_Total(taxYear, entries, policy) >= 0
  {
    if |entries| > 0 {
      EntryCreditNonNeg(taxYear, entries[0], policy);
      PartITotalNonNeg(taxYear, entries[1..], policy);
    }
  }

  lemma SmllcSubtotalBounds(taxYear: int, entries: seq<PteEntry>, policy: Policy)
    ensures 0 <= Clause_Inst_PartI_SmllcSubtotal(taxYear, entries, policy)
    ensures Clause_Inst_PartI_SmllcSubtotal(taxYear, entries, policy) <= Clause_Inst_PartI_Line2_Total(taxYear, entries, policy)
  {
    if |entries| > 0 {
      EntryCreditNonNeg(taxYear, entries[0], policy);
      SmllcSubtotalBounds(taxYear, entries[1..], policy);
    }
  }

  lemma CurrentCreditNonNeg(f: Facts, policy: Policy)
    requires ValidFacts(f)
    ensures Clause_Inst_PartII_Line1_CurrentCredit(f, policy) >= 0
  {
    PartITotalNonNeg(f.taxYear, f.pteEntries, policy);
    var partI := Clause_Inst_PartI_Line2_Total(f.taxYear, f.pteEntries, policy);
    var retained := Clause_Inst_b02_RetainedAfterTrustPassThrough(f, partI);
    assert retained >= 0;
    RoundRatioNonNeg(retained, 2);
  }

  lemma EffectiveAvailableBounds(f: Facts, policy: Policy)
    requires ValidFacts(f)
    ensures 0 <= Clause_17052_10_EffectiveAvailableCredit(f, policy)
    ensures Clause_17052_10_EffectiveAvailableCredit(f, policy) <= Clause_Inst_PartII_Line3_TotalAvailable(f, policy)
  {
    CurrentCreditNonNeg(f, policy);
    var current := Clause_Inst_PartII_Line1_CurrentCredit(f, policy);
    var prior := Clause_Inst_PartII_Line2_PriorCarryover(f);
    assert prior >= 0;
    var smllc := Clause_Inst_CurrentSmllcCredit(f, policy);
    assert 0 <= smllc <= current;
  }

  // =========================================================================
  // Machine-Checked Z3 Theorems (Soundness, Uniqueness, Conservation, Bounds,
  // TMT Reduction, Exceptions, Monotonicity, and Conflict Divergence/Boundary)
  // =========================================================================

  // 1. Soundness Theorem
  lemma Soundness(f: Facts, r: ReturnSnapshot, policy: Policy)
    requires ValidFacts(f)
    requires |Check_CA_PteCredit(f, r, policy)| == 0
    ensures ReturnObeys_CA_PteCredit(f, r, policy)
  {}

  // 2. Uniqueness Theorem (no loophole: valid return snapshot is uniquely determined)
  lemma Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, policy: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_CA_PteCredit(f, r1, policy)
    requires ReturnObeys_CA_PteCredit(f, r2, policy)
    ensures r1 == r2
  {}

  // 3. Form 3804-CR Part II Conservation Theorem
  //    `creditUsed + carryforward == currentCredit + priorCarryover`
  lemma CreditConservation(f: Facts, r: ReturnSnapshot, policy: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_CA_PteCredit(f, r, policy)
    ensures r.creditUsed + r.carryforward == r.currentCredit + r.priorCarryover
    ensures r.totalAvailableCredit == r.currentCredit + r.priorCarryover
  {}

  // 4. Non-Refundability & Statutory Bounds Theorem
  lemma NonRefundabilityAndBounds(f: Facts, r: ReturnSnapshot, policy: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_CA_PteCredit(f, r, policy)
    ensures 0 <= r.currentCredit
    ensures 0 <= r.priorCarryover
    ensures 0 <= r.creditUsed
    ensures 0 <= r.carryforward
    ensures r.creditUsed <= Clause_17052_10_a_NetTaxForPte(f)
    ensures r.creditUsed <= r.totalAvailableCredit
    ensures r.regularTaxAfterPte >= 0
    ensures r.amtAfterPte == Clause_Inst_e_AmtLiability(f)
    ensures r.creditAssigned == 0
    ensures r.creditCarriedBack == 0
  {
    CurrentCreditNonNeg(f, policy);
    EffectiveAvailableBounds(f, policy);
  }

  // 5. 5-Year FIFO Carryover Conservation & Expiration Theorem
  lemma FifoCarryoverConservation(f: Facts, r: ReturnSnapshot, policy: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_CA_PteCredit(f, r, policy)
    ensures VintagesNonNeg(r.endingVintages)
    ensures r.expiringUnusedAge5 == Pos(f.priorCarryoverVintages.age5 - r.creditUsed)
    ensures r.expiringUnusedAge5 + SumVintages(r.endingVintages) == r.carryforward
  {
    CurrentCreditNonNeg(f, policy);
    EffectiveAvailableBounds(f, policy);
  }

  // 6. TMT-Reduction Allowance & AMT Protection Theorem
  //    Proves that the PTE credit CAN reduce regular tax below Tentative Minimum Tax (TMT),
  //    while leaving AMT payable completely untouched.
  lemma TmtReductionAllowedAndAmtPreserved(f: Facts, r: ReturnSnapshot, policy: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_CA_PteCredit(f, r, policy)
    requires Clause_Inst_GenInfo_b03_CreditLimitExempt(f.taxYear)
    requires policy.smllcCapMode == StatuteNoSmllcCap
    requires f.otherCreditsBeforePte == 0
    requires 0 < f.tentativeMinTax < f.regularTaxBeforePte
    requires r.totalAvailableCredit > f.regularTaxBeforePte - f.tentativeMinTax
    ensures r.creditUsed > f.regularTaxBeforePte - f.tentativeMinTax
    ensures r.regularTaxAfterPte < f.tentativeMinTax
    ensures r.amtAfterPte == 0
  {}

  // 7. $5,000,000 Business Credit Limitation Exemption Theorem (TY 2024-2026)
  lemma CreditLimitExemptionAbove5M(f: Facts, r: ReturnSnapshot, policy: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_CA_PteCredit(f, r, policy)
    requires Clause_Inst_GenInfo_b03_CreditLimitExempt(f.taxYear)
    requires Clause_17052_10_EffectiveAvailableCredit(f, policy) > BUSINESS_CREDIT_CAP
    requires Clause_17052_10_a_NetTaxForPte(f) > BUSINESS_CREDIT_CAP
    ensures r.creditUsed > BUSINESS_CREDIT_CAP
  {}

  // 8. Disregarded Entity Exclusion & SMLLC Exception Theorem (`s17052.10::b-3-B` vs `::b-3-C`)
  lemma DisregardedAndSmllcRules(taxYear: int, e: PteEntry, policy: Policy)
    ensures e.ownerKind == PartnershipOwner ==> Clause_17052_10_EntryCredit(taxYear, e, policy) == 0
    ensures e.ownerKind == DisregardedNonLlc ==> Clause_17052_10_EntryCredit(taxYear, e, policy) == 0
    ensures (e.ownerKind == DisregardedSmllc && e.smllcOwnerKind == SmllcOwnedByPartnership)
            ==> Clause_17052_10_EntryCredit(taxYear, e, policy) == 0
    ensures (Clause_17052_10_ad_EntryTaxYearEligible(taxYear, e)
             && Clause_17052_10_b1_EntityIsQualified(e)
             && e.timelyPaymentMade
             && policy.overpaymentMode == DisallowExcessOnly
             && e.ownerKind == DisregardedSmllc
             && e.smllcOwnerKind == SmllcOwnedByIndividual
             && e.ownerConsented)
            ==> Clause_17052_10_EntryCredit(taxYear, e, policy) == Clause_17052_10_b2_QualifiedAmount(e)
  {}

  // 9. Fiscal-Year 2025-2026 Override Theorem (`s17052.10::d` & `::j` overriding `::a`)
  lemma FiscalYear2026OverrideTheorem(e: PteEntry, policy: Policy)
    requires e.entityTaxYearBeginYear == 2025
    requires Clause_17052_10_b1_EntityIsQualified(e)
    requires Clause_17052_10_b3_OwnerIsQualified(e)
    requires e.timelyPaymentMade
    requires policy.overpaymentMode == DisallowExcessOnly
    ensures e.isFiscalYearFiler ==>
            Clause_17052_10_EntryCredit(2026, e, policy) == Clause_17052_10_b2_QualifiedAmount(e)
    ensures !e.isFiscalYearFiler ==>
            Clause_17052_10_EntryCredit(2026, e, policy) == 0
  {}

  // 10. Monotonicity Theorem: higher distributive share => >= qualified amount
  lemma QualifiedAmountMonotone(e1: PteEntry, e2: PteEntry)
    requires e1.guaranteedPayments <= e2.guaranteedPayments
    requires e1.distributiveOrProRataShare <= e2.distributiveOrProRataShare
    ensures Clause_17052_10_b2_QualifiedAmount(e1) <= Clause_17052_10_b2_QualifiedAmount(e2)
  {
    var b1 := Clause_17052_10_b2_QualifiedIncomeBase(e1);
    var b2 := Clause_17052_10_b2_QualifiedIncomeBase(e2);
    assert b1 <= b2;
    RoundRatioMonotone(b1 * PTE_RATE_NUMERATOR, b2 * PTE_RATE_NUMERATOR, PTE_RATE_DENOMINATOR);
  }

  lemma PartIIndependentOfSmllcMode(taxYear: int, entries: seq<PteEntry>, overpay: OverpaymentDisallowanceMode)
    ensures Clause_Inst_PartI_Line2_Total(taxYear, entries, Policy(StatuteNoSmllcCap, overpay))
            == Clause_Inst_PartI_Line2_Total(taxYear, entries, Policy(InstructionSmllcCap, overpay))
    ensures Clause_Inst_PartI_SmllcSubtotal(taxYear, entries, Policy(StatuteNoSmllcCap, overpay))
            == Clause_Inst_PartI_SmllcSubtotal(taxYear, entries, Policy(InstructionSmllcCap, overpay))
  {
    if |entries| > 0 {
      PartIIndependentOfSmllcMode(taxYear, entries[1..], overpay);
    }
  }

  // 11. RuleChoice #1 Divergence & Conflict-Zone Boundary (`ACTIVE_SMLLC_CAP_RULE`)
  lemma SmllcCapPoliciesDiverge()
    ensures exists f: Facts ::
      ValidFacts(f)
      && Clause_Inst_PartII_Line4_CreditUsed(f, Policy(StatuteNoSmllcCap, DisallowExcessOnly))
         != Clause_Inst_PartII_Line4_CreditUsed(f, Policy(InstructionSmllcCap, DisallowExcessOnly))
  {
    var e := PteEntry(
      Partnership, false, false, true, true, 2025, false,
      DisregardedSmllc, SmllcOwnedByIndividual, true,
      0, 100000, true, 9300
    );
    var f := Facts(
      2025, Single, NoSplit, false, 0,
      [e], CarryoverVintages(0, 0, 0, 0, 0),
      50000, 0, 0,
      2000, 1000  // incremental SMLLC regular tax = 1000 < credit 9300
    );
    var pStat := Policy(StatuteNoSmllcCap, DisallowExcessOnly);
    var pInst := Policy(InstructionSmllcCap, DisallowExcessOnly);
    assert ValidFacts(f);
    assert [e][1..] == [];
    assert Clause_17052_10_b2_QualifiedAmount(e) == 9300;
    assert Clause_17052_10_EntryCredit(2025, e, pStat) == 9300;
    assert Clause_17052_10_EntryCredit(2025, e, pInst) == 9300;
    assert Clause_Inst_PartI_Line2_Total(2025, [e], pStat) == 9300;
    assert Clause_Inst_PartI_Line2_Total(2025, [e], pInst) == 9300;
    assert Clause_Inst_PartI_SmllcSubtotal(2025, [e], pInst) == 9300;
    assert Clause_Inst_CurrentSmllcCredit(f, pInst) == 9300;
    assert Clause_Inst_e_SmllcIncrementalRegularTax(f) == 1000;
    assert Clause_Inst_PartII_Line4_CreditUsed(f, pStat) == 9300;
    assert Clause_Inst_PartII_Line4_CreditUsed(f, pInst) == 1000;
  }

  lemma SmllcCapPoliciesAgreeOutsideZone(f: Facts, overpay: OverpaymentDisallowanceMode)
    requires ValidFacts(f)
    requires Clause_Inst_CurrentSmllcCredit(f, Policy(StatuteNoSmllcCap, overpay))
             <= Clause_Inst_e_SmllcIncrementalRegularTax(f)
    ensures Clause_Inst_PartII_Line4_CreditUsed(f, Policy(StatuteNoSmllcCap, overpay))
            == Clause_Inst_PartII_Line4_CreditUsed(f, Policy(InstructionSmllcCap, overpay))
  {
    PartIIndependentOfSmllcMode(f.taxYear, f.pteEntries, overpay);
  }

  // 12. RuleChoice #2 Divergence & Conflict-Zone Boundary (`ACTIVE_OVERPAYMENT_DISALLOWANCE_RULE`)
  lemma OverpaymentPoliciesDiverge()
    ensures exists e: PteEntry ::
      Clause_17052_10_EntryCredit(2025, e, Policy(StatuteNoSmllcCap, DisallowExcessOnly))
      != Clause_17052_10_EntryCredit(2025, e, Policy(StatuteNoSmllcCap, DisallowEntireCredit))
  {
    var e := PteEntry(
      SCorp, false, false, true, true, 2025, false,
      Individual, NoSmllcOwner, true,
      0, 100000, true, 9500  // paymentsMade 9500 > computed 9300
    );
    assert Clause_17052_10_b2_QualifiedAmount(e) == 9300;
    assert Clause_17052_10_EntryCredit(2025, e, Policy(StatuteNoSmllcCap, DisallowExcessOnly)) == 9300;
    assert Clause_17052_10_EntryCredit(2025, e, Policy(StatuteNoSmllcCap, DisallowEntireCredit)) == 0;
  }

  lemma OverpaymentPoliciesAgreeOutsideZone(taxYear: int, e: PteEntry, smllcMode: SmllcCapMode)
    requires !Clause_17052_10_e1B_PaymentsExceedElectiveTax(e)
    ensures Clause_17052_10_EntryCredit(taxYear, e, Policy(smllcMode, DisallowExcessOnly))
            == Clause_17052_10_EntryCredit(taxYear, e, Policy(smllcMode, DisallowEntireCredit))
  {}
}
