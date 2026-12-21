/*
 * IRC § 163(h)(3) — Qualified Residence / Mortgage Interest Cap
 * (Schedule A Line 8a, Tax Year 2025)
 *
 * Strictly independent formalization from:
 *   formal/dafny/packets/IRC_163h3_MortgageInterest.md
 *
 * Exact integer arithmetic via TaxCore (`Dollars = int`, `RoundRatio`).
 * Zero floating-point numbers (`real`), zero `assume`, zero `{:verify false}`,
 * zero `expect`.
 *
 * Statutory conflict / ambiguity notes (encoded below per CONFLICTS.md):
 *   1. `163H3-MIP-EFFDATE-2025` (kind: "effective_date"):
 *      `usc-26-2025::sec::s163::h-3-F-i-III` disables the Dec 31, 2021 MIP
 *      termination in `(E)(iv)` for taxable years beginning after 2017,
 *      whereas the 2025 Schedule A face (`irs-1040sa-face-2025::sec::face-page-1::b02`)
 *      keeps line 8d "Reserved for future use" and the 2025 instructions omit
 *      MIP entirely. Active TY 2025 rule follows the 2025 form face (`$0` MIP).
 *   2. `163H3-F2-SCRIVENER` (kind: "scrivener"):
 *      `usc-26-2025::sec::s163::h-3-F-ii` cross-references "clause (i)(III)"
 *      for the refinancing date rule, but after insertion of MIP at `(i)(III)`,
 *      the Dec 15, 2017 grandfathering rule moved to `clause (i)(IV)`.
 *      Refinancing date retention applies to `(i)(IV)`.
 *
 * Scope notes (non-algorithmic / Pub 936 items noted in packet):
 *   - `qualifyingInterestPaid` is the taxpayer's share of Form 1098 home
 *     mortgage interest and deductible points on acquisition debt
 *     (buy, build, or substantially improve the securing home).
 *   - Proportional disallowance uses exact whole-dollar half-up rounding
 *     `RoundRatio(qualifyingInterestPaid * eligibleDebt, avgTotalDebt)` when
 *     `avgTotalDebt > debtLimit`.
 *   - Loans exceeding fair market value (FMV) are cross-referenced to Pub 936
 *     (`irs-1040sa-inst-2025::sec::line-8::b04`) and not reproduced in packet.
 *   - IRC § 163(h)(3) dollar caps are statutory fixed amounts (no 2025 COLA).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_163h3_MortgageInterest {
  import opened TaxCore
  import IrsSourceIds

  // --- Statutory Dollar Constants (TY 2025; not indexed for inflation) ---

  // `usc-26-2025::sec::s163::h-3-B`
  const PRE_DEC2017_CAP_DEFAULT: Dollars := 1_000_000
  const PRE_DEC2017_CAP_MFS: Dollars := 500_000

  // `usc-26-2025::sec::s163::h-3-F-i-II`
  const POST_DEC2017_CAP_DEFAULT: Dollars := 750_000
  const POST_DEC2017_CAP_MFS: Dollars := 375_000

  // `usc-26-2025::sec::s163::h-3-E`
  const MIP_PHASEOUT_START_DEFAULT: Dollars := 100_000
  const MIP_PHASEOUT_START_MFS: Dollars := 50_000
  const MIP_PHASEOUT_STEP_DEFAULT: Dollars := 1_000
  const MIP_PHASEOUT_STEP_MFS: Dollars := 500
  const MIP_PHASEOUT_RATE_PCT: int := 10

  // --- Conflict & Ambiguity Annotations (per CONFLICTS.md) ---

  datatype MipTreatment =
    | MipDisallowedTY2025     // 2025 Schedule A line 8d is "Reserved for future use"
    | MipAllowedPerSnapshot   // Literal `federal.db` reading of § 163(h)(3)(F)(i)(III)

  const ACTIVE_MIP_RULE: RuleChoice<MipTreatment> := RuleChoice(
    id := "163H3-MIP-EFFDATE-2025",
    chosen := MipDisallowedTY2025,
    rejected := MipAllowedPerSnapshot,
    chosenSource := IrsSourceIds.CORPUS_irs_1040sa_face_2025__face_page_1__b02,
    rejectedSource := IrsSourceIds.USC_s163__h_3_F_i_III,
    reason := "Effective-date amendment lag in federal.db snapshot: the 2025 Schedule A face keeps line 8d 'Reserved for future use' and the 2025 Schedule A instructions (what-s-new, line-8) omit mortgage insurance premiums entirely. TY 2025 checks enforce $0 MIP while preserving the (E)(ii) phaseout formula for the alternate reading."
  )

  const REFI_CROSSREF_OVERRIDE: RuleOverride := RuleOverride(
    id := "163H3-F2-SCRIVENER",
    baseSource := IrsSourceIds.USC_s163__h_3_F_ii,
    overrideSource := IrsSourceIds.USC_s163__h_3_F_i_IV,
    whenDesc := "Any refinancing of grandfathered pre-December 16, 2017 acquisition indebtedness (within original principal and term limits).",
    reason := "Scrivener's error: after insertion of new subclause (i)(III) (mortgage insurance premiums), § 163(h)(3)(F)(ii)(I) still cross-references 'clause (i)(III)' instead of renumbered 'clause (i)(IV)' (the December 15, 2017 grandfathering rule). Refinancing date retention governs (i)(IV)."
  )

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id := ACTIVE_MIP_RULE.id,
      moduleName := "IRC_163h3_MortgageInterest",
      kind := "effective_date",
      chosenLabel := "MipDisallowedTY2025 ($0 MIP; line 8d reserved)",
      rejectedLabel := "MipAllowedPerSnapshot (MIP allowed with (E)(ii) AGI phaseout)",
      chosenSource := ACTIVE_MIP_RULE.chosenSource,
      rejectedSource := ACTIVE_MIP_RULE.rejectedSource,
      whenScope := "qualifiedMortgageInsurancePaid > 0 and AGI below full phaseout ($110,000 / $55,000 MFS)",
      reason := ACTIVE_MIP_RULE.reason
    )
  }

  function RefiScrivenerConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id := REFI_CROSSREF_OVERRIDE.id,
      moduleName := "IRC_163h3_MortgageInterest",
      kind := "scrivener",
      chosenLabel := "Apply (F)(ii)(I) refinancing date rule to clause (i)(IV)",
      rejectedLabel := "Literal cross-reference to clause (i)(III) (MIP termination)",
      chosenSource := REFI_CROSSREF_OVERRIDE.overrideSource,
      rejectedSource := REFI_CROSSREF_OVERRIDE.baseSource,
      whenScope := REFI_CROSSREF_OVERRIDE.whenDesc,
      reason := REFI_CROSSREF_OVERRIDE.reason
    )
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [ConflictRecord(), RefiScrivenerConflictRecord()]
  }

  // --- Policy, Input Facts, and Return Snapshot ---

  datatype Policy = Policy(
    mipTreatment: MipTreatment
  )

  const DEFAULT_POLICY: Policy := Policy(mipTreatment := ACTIVE_MIP_RULE.chosen)

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    isCorporation: bool,
    // Average balance of debt incurred on or before Oct 13, 1987 (incl. qualifying refis)
    preOct1987Balance: Dollars,
    // Average balance of acquisition debt incurred Oct 14, 1987 – Dec 15, 2017
    // (incl. written binding contracts meeting § 163(h)(3)(F)(i)(V) and qualifying refis)
    grandfatheredBalance: Dollars,
    // Average balance of acquisition debt incurred after Dec 15, 2017
    // (incl. HELOC/cash-out amounts used to buy, build, or substantially improve)
    postDec2017Balance: Dollars,
    // Taxpayer's share of Form 1098 interest + deductible points on qualifying acquisition debt
    qualifyingInterestPaid: Dollars,
    // Interest on home mortgage proceeds NOT used to buy, build, or substantially improve
    // (and not pre-Oct 13, 1987 debt)
    homeEquityNonQualInterest: Dollars,
    // Qualified mortgage insurance premiums on post-2006 contracts for acquisition debt
    qualifiedMortgageInsurancePaid: Dollars,
    // Adjusted gross income (used only under MipAllowedPerSnapshot reading of § 163(h)(3)(E)(ii))
    agi: Dollars,
    // Mortgage interest credit from Form 8396, line 3 (reduces Schedule A line 8a)
    form8396Line3Credit: Dollars
  )

  // `usc-26-2025::sec::s163::h-1`: personal interest disallowance applies to non-corporate taxpayers.
  predicate Clause_163h1_PersonalInterestApplies(f: Facts) {
    !f.isCorporation
  }

  predicate ValidFacts(f: Facts) {
    Clause_163h1_PersonalInterestApplies(f) &&
    f.preOct1987Balance >= 0 &&
    f.grandfatheredBalance >= 0 &&
    f.postDec2017Balance >= 0 &&
    f.qualifyingInterestPaid >= 0 &&
    f.homeEquityNonQualInterest >= 0 &&
    f.qualifiedMortgageInsurancePaid >= 0 &&
    f.form8396Line3Credit >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    debtLimit: Dollars,
    eligibleDebt: Dollars,
    deductibleAcquisitionInterest: Dollars,
    disallowedAcquisitionInterest: Dollars,
    disallowedHomeEquityInterest: Dollars,
    deductibleMip: Dollars,
    line8aAmount: Dollars,
    line8BoxChecked: bool
  )

  // --- Atomic Statutory Clauses (with exact packet `block_id` citations) ---

  // `usc-26-2025::sec::s163::h-3-B`:
  // "(ii) $1,000,000 limitation.—The aggregate amount treated as acquisition
  //  indebtedness for any period shall not exceed $1,000,000 ($500,000 in the
  //  case of a married individual filing a separate return)."
  function Clause_163h3Bii_OldAcquisitionCap(fs: FilingStatus): Dollars {
    if fs == MFS then PRE_DEC2017_CAP_MFS else PRE_DEC2017_CAP_DEFAULT
  }

  // `usc-26-2025::sec::s163::h-3-F-i-II`:
  // "(II) Limitation on acquisition indebtedness.—Subparagraph (B)(ii) shall be
  //  applied by substituting '$750,000 ($375,000' for '$1,000,000 ($500,000'."
  function Clause_163h3FiII_NewAcquisitionCap(fs: FilingStatus): Dollars {
    if fs == MFS then POST_DEC2017_CAP_MFS else POST_DEC2017_CAP_DEFAULT
  }

  // `usc-26-2025::sec::s163::h-3-D-i`:
  // Pre-October 13, 1987 indebtedness is treated as acquisition indebtedness
  // and is exempt from the subparagraph (B)(ii) dollar limitation.
  function Clause_163h3Di_PreOct1987EligibleDebt(f: Facts): Dollars
    requires ValidFacts(f)
  {
    f.preOct1987Balance
  }

  // `usc-26-2025::sec::s163::h-3-D-ii`:
  // "(ii) Reduction in $1,000,000 limitation.—The limitation of subparagraph
  //  (B)(ii) shall be reduced (but not below zero) by the aggregate amount of
  //  outstanding pre-October 13, 1987, indebtedness."
  function Clause_163h3Dii_RemainingOldCap(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Pos(Clause_163h3Bii_OldAcquisitionCap(f.filingStatus) - f.preOct1987Balance)
  }

  // Grandfathered pre-December 16, 2017 acquisition debt is subject to the
  // $1,000,000 ($500,000 MFS) cap as reduced by pre-October 13, 1987 debt.
  // Governed by REFI_CROSSREF_OVERRIDE (§ 163(h)(3)(F)(ii) refinancing date rule applies to (i)(IV)).
  function Clause_163h3FiIV_EligibleGrandfatheredDebt(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var _ := REFI_CROSSREF_OVERRIDE;
    Min(f.grandfatheredBalance, Clause_163h3Dii_RemainingOldCap(f))
  }

  // `usc-26-2025::sec::s163::h-3-F-i-IV`:
  // In applying the $750,000 ($375,000 MFS) cap to post-December 15, 2017 debt,
  // the limitation is reduced (but not below zero) by pre-December 16, 2017 debt
  // treated as acquisition indebtedness for the taxable year.
  function Clause_163h3FiIV_RemainingNewCap(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Pos(
      Clause_163h3FiII_NewAcquisitionCap(f.filingStatus)
      - (Clause_163h3Di_PreOct1987EligibleDebt(f) + Clause_163h3FiIV_EligibleGrandfatheredDebt(f))
    )
  }

  // `usc-26-2025::sec::s163::h-3-F-i-II` & `irs-1040sa-inst-2025::sec::line-8::b03`:
  // Eligible post-December 15, 2017 acquisition debt capped at remaining $750k ($375k MFS) room.
  function Clause_163h3FiII_EligiblePostDec2017Debt(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Min(f.postDec2017Balance, Clause_163h3FiIV_RemainingNewCap(f))
  }

  // `usc-26-2025::sec::s163::h-3-A`:
  // Total average qualifying acquisition indebtedness across all three date buckets.
  function Clause_163h3_AvgTotalAcquisitionDebt(f: Facts): Dollars
    requires ValidFacts(f)
  {
    f.preOct1987Balance + f.grandfatheredBalance + f.postDec2017Balance
  }

  // `usc-26-2025::sec::s163::h-3-F-i-IV` & `irs-1040sa-inst-2025::sec::line-8::b03`:
  // Effective combined acquisition debt limit across grandfathered and post-Dec 15, 2017 buckets.
  function Clause_163h3_CombinedDebtLimit(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Max(
      Clause_163h3FiII_NewAcquisitionCap(f.filingStatus),
      Clause_163h3Di_PreOct1987EligibleDebt(f) + Clause_163h3FiIV_EligibleGrandfatheredDebt(f)
    )
  }

  // `usc-26-2025::sec::s163::h-3-B`, `h-3-D-i`, `h-3-F-i-II`, `h-3-F-i-IV`:
  // Total eligible acquisition debt across all three date buckets.
  function Clause_163h3_TotalEligibleDebt(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Clause_163h3Di_PreOct1987EligibleDebt(f)
    + Clause_163h3FiIV_EligibleGrandfatheredDebt(f)
    + Clause_163h3FiII_EligiblePostDec2017Debt(f)
  }

  // `usc-26-2025::sec::s163::h-3-A` & `irs-1040sa-inst-2025::sec::line-8::b03`:
  // Deductible qualified acquisition interest after proportional limitation:
  // full interest if avgTotalDebt <= debtLimit (or avgTotalDebt == 0), otherwise
  // `RoundRatio(qualifyingInterestPaid * eligibleDebt, avgTotalDebt)`.
  function Clause_163h3_DeductibleAcquisitionInterest(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var avgDebt := Clause_163h3_AvgTotalAcquisitionDebt(f);
    var debtLimit := Clause_163h3_CombinedDebtLimit(f);
    var eligible := Clause_163h3_TotalEligibleDebt(f);
    if avgDebt == 0 || avgDebt <= debtLimit then
      f.qualifyingInterestPaid
    else
      RoundRatio(f.qualifyingInterestPaid * eligible, avgDebt)
  }

  // `usc-26-2025::sec::s163::h-3-F-i-II` & `irs-1040sa-inst-2025::sec::line-8::b03`:
  // Excess acquisition interest disallowed due to exceeding the statutory debt cap.
  function Clause_163h3_DisallowedAcquisitionInterest(f: Facts): Dollars
    requires ValidFacts(f)
  {
    f.qualifyingInterestPaid - Clause_163h3_DeductibleAcquisitionInterest(f)
  }

  // `usc-26-2025::sec::s163::h-3-F-i-I` & `irs-1040sa-inst-2025::sec::line-8::b01`:
  // "(I) Disallowance of home equity indebtedness interest.—Subparagraph (A)(ii)
  //  shall not apply." Proceeds not used to buy, build, or substantially improve
  // the home (and not pre-Oct 13, 1987 debt) are completely disallowed on Schedule A.
  function Clause_163h3FiI_DisallowedHomeEquityInterest(f: Facts): Dollars
    requires ValidFacts(f)
  {
    f.homeEquityNonQualInterest
  }

  // `usc-26-2025::sec::s163::h-3-E`:
  // MIP AGI phaseout threshold: $100,000 ($50,000 MFS).
  function Clause_163h3Eii_MipPhaseoutStart(fs: FilingStatus): Dollars {
    if fs == MFS then MIP_PHASEOUT_START_MFS else MIP_PHASEOUT_START_DEFAULT
  }

  // `usc-26-2025::sec::s163::h-3-E`:
  // MIP AGI phaseout step: $1,000 ($500 MFS).
  function Clause_163h3Eii_MipPhaseoutStep(fs: FilingStatus): Dollars {
    if fs == MFS then MIP_PHASEOUT_STEP_MFS else MIP_PHASEOUT_STEP_DEFAULT
  }

  // `usc-26-2025::sec::s163::h-3-E`:
  // "(ii) Phaseout.—The amount otherwise treated as interest under clause (i)
  //  shall be reduced (but not below zero) by 10 percent of such amount for each
  //  $1,000 ($500 in the case of a married individual filing a separate return)
  //  (or fraction thereof) that the taxpayer's adjusted gross income for the
  //  taxable year exceeds $100,000 ($50,000 in the case of a married individual
  //  filing a separate return)."
  function Clause_163h3Eii_MipAllowance(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var start := Clause_163h3Eii_MipPhaseoutStart(f.filingStatus);
    var step := Clause_163h3Eii_MipPhaseoutStep(f.filingStatus);
    var excess := Pos(f.agi - start);
    var steps := CeilDiv(excess, step);
    var reductionPct := Min(100, MIP_PHASEOUT_RATE_PCT * steps);
    var reduction := RoundRatio(f.qualifiedMortgageInsurancePaid * reductionPct, 100);
    Pos(f.qualifiedMortgageInsurancePaid - reduction)
  }

  // `irs-1040sa-face-2025::sec::face-page-1::b02` vs `usc-26-2025::sec::s163::h-3-F-i-III`:
  // Active TY 2025 rule follows Schedule A line 8d ("Reserved for future use").
  function Clause_163h3E_DeductibleMip(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    match p.mipTreatment
      case MipDisallowedTY2025 => 0
      case MipAllowedPerSnapshot => Clause_163h3Eii_MipAllowance(f)
  }

  // `irs-1040sa-inst-2025::sec::line-8a::b01` & `irs-1040sa-inst-2025::sec::line-8a::b02`:
  // Schedule A Line 8a = deductible Form 1098 acquisition interest (+ MIP if active),
  // reduced (not below zero) by Form 8396 line 3 (mortgage interest credit).
  function Clause_1040SA_Line8a_Amount(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    Pos(
      Clause_163h3_DeductibleAcquisitionInterest(f)
      + Clause_163h3E_DeductibleMip(f, p)
      - f.form8396Line3Credit
    )
  }

  // `irs-1040sa-inst-2025::sec::line-8::b01`:
  // "Check the box on line 8 if you had one or more home mortgages in 2025 with
  //  an outstanding balance and you didn't use all of your home mortgage proceeds
  //  from those loans to buy, build, or substantially improve your home."
  predicate Clause_1040SA_Line8_BoxRequired(f: Facts) {
    f.homeEquityNonQualInterest > 0
  }

  // --- Declarative Compliance Predicate ---

  predicate ReturnObeys_IRC_163h3(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY)
    requires ValidFacts(f)
  {
    r.debtLimit == Clause_163h3_CombinedDebtLimit(f) &&
    r.eligibleDebt == Clause_163h3_TotalEligibleDebt(f) &&
    r.deductibleAcquisitionInterest == Clause_163h3_DeductibleAcquisitionInterest(f) &&
    r.disallowedAcquisitionInterest == Clause_163h3_DisallowedAcquisitionInterest(f) &&
    r.disallowedHomeEquityInterest == Clause_163h3FiI_DisallowedHomeEquityInterest(f) &&
    r.deductibleMip == Clause_163h3E_DeductibleMip(f, p) &&
    r.line8aAmount == Clause_1040SA_Line8a_Amount(f, p) &&
    (Clause_1040SA_Line8_BoxRequired(f) ==> r.line8BoxChecked)
  }

  // --- Sound Runtime Checker ---

  function Check_IRC_163h3(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_163h3(f, r, p)| == 0 ==> ReturnObeys_IRC_163h3(f, r, p)
  {
    var expLimit := Clause_163h3_CombinedDebtLimit(f);
    var expEligible := Clause_163h3_TotalEligibleDebt(f);
    var expDedAcq := Clause_163h3_DeductibleAcquisitionInterest(f);
    var expDisAcq := Clause_163h3_DisallowedAcquisitionInterest(f);
    var expDisHe := Clause_163h3FiI_DisallowedHomeEquityInterest(f);
    var expMip := Clause_163h3E_DeductibleMip(f, p);
    var expLine8a := Clause_1040SA_Line8a_Amount(f, p);

    (if r.debtLimit == expLimit then [] else
      [ClauseViolation("IRC § 163(h)(3)", "F-i-IV",
        "Combined acquisition debt limit mismatch", expLimit, r.debtLimit)]) +
    (if r.eligibleDebt == expEligible then [] else
      [ClauseViolation("IRC § 163(h)(3)", "B/D/F-i-II/F-i-IV",
        "Eligible acquisition debt mismatch", expEligible, r.eligibleDebt)]) +
    (if r.deductibleAcquisitionInterest == expDedAcq then [] else
      [ClauseViolation("IRC § 163(h)(3)", "A/F-i-II",
        "Deductible acquisition interest mismatch after proportional cap", expDedAcq, r.deductibleAcquisitionInterest)]) +
    (if r.disallowedAcquisitionInterest == expDisAcq then [] else
      [ClauseViolation("IRC § 163(h)(3)", "F-i-II",
        "Disallowed excess acquisition interest mismatch", expDisAcq, r.disallowedAcquisitionInterest)]) +
    (if r.disallowedHomeEquityInterest == expDisHe then [] else
      [ClauseViolation("IRC § 163(h)(3)", "F-i-I",
        "Disallowed non-qualifying home equity interest mismatch", expDisHe, r.disallowedHomeEquityInterest)]) +
    (if r.deductibleMip == expMip then [] else
      [ClauseViolation("IRC § 163(h)(3)", "E/F-i-III",
        "Mortgage insurance premium (MIP) deduction mismatch", expMip, r.deductibleMip)]) +
    (if r.line8aAmount == expLine8a then [] else
      [ClauseViolation("IRC § 163(h)(3)", "SchA-8a",
        "Schedule A Line 8a deductible mortgage interest mismatch", expLine8a, r.line8aAmount)]) +
    (if !Clause_1040SA_Line8_BoxRequired(f) || r.line8BoxChecked then [] else
      [ClauseViolation("IRC § 163(h)(3)", "SchA-8-box",
        "Schedule A Line 8 box must be checked when non-qualifying home mortgage proceeds exist", 1, 0)])
  }

  // --- Statutory Subdivision Coverage & Citation Manifest ---

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      TaxCore.ClauseCitation("Clause_163h1_PersonalInterestApplies", [
        IrsSourceIds.USC_s163__h_1
      ]),
      TaxCore.ClauseCitation("Clause_163h3Bii_OldAcquisitionCap", [
        IrsSourceIds.USC_s163__h_3_B
      ]),
      TaxCore.ClauseCitation("Clause_163h3FiII_NewAcquisitionCap", [
        IrsSourceIds.USC_s163__h_3_F_i_II
      ]),
      TaxCore.ClauseCitation("Clause_163h3Di_PreOct1987EligibleDebt", [
        IrsSourceIds.USC_s163__h_3_D_i
      ]),
      TaxCore.ClauseCitation("Clause_163h3Dii_RemainingOldCap", [
        IrsSourceIds.USC_s163__h_3_D_ii
      ]),
      TaxCore.ClauseCitation("Clause_163h3FiIV_EligibleGrandfatheredDebt", [
        IrsSourceIds.USC_s163__h_3_F_i_IV,
        IrsSourceIds.USC_s163__h_3_F_i_V,
        IrsSourceIds.USC_s163__h_3_F_ii
      ]),
      TaxCore.ClauseCitation("Clause_163h3FiIV_RemainingNewCap", [
        IrsSourceIds.USC_s163__h_3_F_i_IV
      ]),
      TaxCore.ClauseCitation("Clause_163h3FiII_EligiblePostDec2017Debt", [
        IrsSourceIds.USC_s163__h_3_F_i_II,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_8__b03
      ]),
      TaxCore.ClauseCitation("Clause_163h3_AvgTotalAcquisitionDebt", [
        IrsSourceIds.USC_s163__h_3_A
      ]),
      TaxCore.ClauseCitation("Clause_163h3_CombinedDebtLimit", [
        IrsSourceIds.USC_s163__h_3_F_i_IV,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_8__b03
      ]),
      TaxCore.ClauseCitation("Clause_163h3_TotalEligibleDebt", [
        IrsSourceIds.USC_s163__h_3_B,
        IrsSourceIds.USC_s163__h_3_D_i,
        IrsSourceIds.USC_s163__h_3_F_i_II,
        IrsSourceIds.USC_s163__h_3_F_i_IV
      ]),
      TaxCore.ClauseCitation("Clause_163h3_DeductibleAcquisitionInterest", [
        IrsSourceIds.USC_s163__h_3_A,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_8__b03
      ]),
      TaxCore.ClauseCitation("Clause_163h3_DisallowedAcquisitionInterest", [
        IrsSourceIds.USC_s163__h_3_F_i_II,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_8__b03
      ]),
      TaxCore.ClauseCitation("Clause_163h3FiI_DisallowedHomeEquityInterest", [
        IrsSourceIds.USC_s163__h_3_F_i_I,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_8__b01
      ]),
      TaxCore.ClauseCitation("Clause_163h3Eii_MipPhaseoutStart", [
        IrsSourceIds.USC_s163__h_3_E
      ]),
      TaxCore.ClauseCitation("Clause_163h3Eii_MipPhaseoutStep", [
        IrsSourceIds.USC_s163__h_3_E
      ]),
      TaxCore.ClauseCitation("Clause_163h3Eii_MipAllowance", [
        IrsSourceIds.USC_s163__h_3_E
      ]),
      TaxCore.ClauseCitation("Clause_163h3E_DeductibleMip", [
        IrsSourceIds.USC_s163__h_3_F_i_III,
        IrsSourceIds.CORPUS_irs_1040sa_face_2025__face_page_1__b02
      ]),
      TaxCore.ClauseCitation("Clause_1040SA_Line8a_Amount", [
        IrsSourceIds.USC_s163__g,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_8a__b01,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_8a__b02
      ]),
      TaxCore.ClauseCitation("Clause_1040SA_Line8_BoxRequired", [
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_8__b01
      ])
    ]
  }

  function OutOfScopeSubdivisions(): seq<TaxCore.OutOfScopeBlock> {
    [
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__a, "General interest deduction allowance under § 163(a) is upstream; this module models the § 163(h)(3) mortgage cap."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__b_1, "Unstated carrying charges on installment purchases under § 163(b) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__b_2, "Unstated carrying charges on installment purchases under § 163(b) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__c, "Redeemable ground rents under § 163(c) are determined upstream before Schedule A line 8a."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__d_1, "Investment interest limitation under § 163(d) is formally modeled in IRC_163d_InvestmentInterest."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__d_2, "Investment interest limitation under § 163(d) is formally modeled in IRC_163d_InvestmentInterest."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__d_3, "Investment interest limitation under § 163(d) is formally modeled in IRC_163d_InvestmentInterest."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__d_4, "Investment interest limitation under § 163(d) is formally modeled in IRC_163d_InvestmentInterest."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__d_4_A, "Investment interest limitation under § 163(d) is formally modeled in IRC_163d_InvestmentInterest."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__d_4_B, "Investment interest limitation under § 163(d) is formally modeled in IRC_163d_InvestmentInterest."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__d_4_C, "Investment interest limitation under § 163(d) is formally modeled in IRC_163d_InvestmentInterest."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__d_4_D, "Investment interest limitation under § 163(d) is formally modeled in IRC_163d_InvestmentInterest."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__d_5, "Investment interest limitation under § 163(d) is formally modeled in IRC_163d_InvestmentInterest."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_1, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_2, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_3_A, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_3_B, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_3_C, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_4, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_A, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_B, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_C, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_D, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_E, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_F_i, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_F_ii, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_F_iii, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_G, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__e_6, "Original issue discount (OID) deduction rules under § 163(e) are outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__f_1, "Registration-required obligation interest denial under § 163(f) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__f_2, "Registration-required obligation interest denial under § 163(f) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__f_3, "Registration-required obligation interest denial under § 163(f) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_2, "Categories of non-personal interest (trade/business, investment, passive, estate) under § 163(h)(2) are classified upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_3, "IRC § 163(h-3) is outside Schedule A line 8a qualified residence interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_C, "Home equity indebtedness $100k definition under § 163(h)(3)(C) is suspended for TY 2025 by § 163(h)(3)(F)(i)(I)."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_D_iii, "Pre-October 13, 1987 debt refinancing and term-limit qualification under § 163(h)(3)(D)(iii)-(iv) is an upstream fact."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_D_iv, "Pre-October 13, 1987 debt refinancing and term-limit qualification under § 163(h)(3)(D)(iii)-(iv) is an upstream fact."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_F_i, "IRC § 163(h-3-F-i) is outside Schedule A line 8a qualified residence interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_F_iii, "Post-2025 / special transitional rules under § 163(h)(3)(F) are outside TY 2025 Schedule A line 8a scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_4_A, "Qualified residence definitions (2-home limit, estates, coop housing, car loan interest) under § 163(h)(4) are upstream or in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_4_B, "Qualified residence definitions (2-home limit, estates, coop housing, car loan interest) under § 163(h)(4) are upstream or in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_4_C, "Qualified residence definitions (2-home limit, estates, coop housing, car loan interest) under § 163(h)(4) are upstream or in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_4_D, "Qualified residence definitions (2-home limit, estates, coop housing, car loan interest) under § 163(h)(4) are upstream or in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_4_E, "Qualified residence definitions (2-home limit, estates, coop housing, car loan interest) under § 163(h)(4) are upstream or in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_5, "Cross-reference for qualified passenger vehicle loan interest under § 163(h)(5) is modeled in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_A, "Cross-reference for qualified passenger vehicle loan interest under § 163(h)(5) is modeled in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_B, "Cross-reference for qualified passenger vehicle loan interest under § 163(h)(5) is modeled in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_C, "Cross-reference for qualified passenger vehicle loan interest under § 163(h)(5) is modeled in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_D, "Cross-reference for qualified passenger vehicle loan interest under § 163(h)(5) is modeled in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_E, "Cross-reference for qualified passenger vehicle loan interest under § 163(h)(5) is modeled in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_F, "Cross-reference for qualified passenger vehicle loan interest under § 163(h)(5) is modeled in IRC_OBBBA_Schedule1A."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__i_1, "Corporate AHYDO interest rules under § 163(i) are outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__i_2, "Corporate AHYDO interest rules under § 163(i) are outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__i_3, "Corporate AHYDO interest rules under § 163(i) are outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__i_4, "Corporate AHYDO interest rules under § 163(i) are outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__i_5, "Corporate AHYDO interest rules under § 163(i) are outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_1, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_10_A, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_10_B, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_10_C, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_10_D, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_11, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_12_A_i, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_12_A_ii, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_12_A_iii, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_12_B, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_13, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_2, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_3, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_A, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_B_cont, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_B_i, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_B_ii, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_B_iii, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_C, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_D, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_5, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_6, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_7, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_7_A, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_7_B, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_7_C, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_8, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__j_9, "Business interest limitation (Form 8990) under § 163(j) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__k, "Estate tax installment payment interest denial (§ 6166) under § 163(k) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__l_1, "Corporate equity-linked debt interest disallowance under § 163(l) is outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__l_2, "Corporate equity-linked debt interest disallowance under § 163(l) is outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__l_3, "Corporate equity-linked debt interest disallowance under § 163(l) is outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__l_4, "Corporate equity-linked debt interest disallowance under § 163(l) is outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__l_5, "Corporate equity-linked debt interest disallowance under § 163(l) is outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__l_6, "Corporate equity-linked debt interest disallowance under § 163(l) is outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__l_7, "Corporate equity-linked debt interest disallowance under § 163(l) is outside individual Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__m, "Interest denial on nondisclosed reportable transactions under § 163(m) is outside Schedule A mortgage interest scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s163__n, "Statutory cross-references under § 163(n) contain no independent Schedule A line 8a computational rules.")
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    TaxCore.ModuleCoverage(
      moduleName := "IRC_163h3_MortgageInterest",
      coveredSections := [IrsSourceIds.SEC_USC_s163],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // --- Machine-Checked Z3 Theorems ---

  // Helper: RoundRatio(k * d, d) == k for all d > 0.
  lemma Lemma_RoundRatioSelf(k: int, d: int)
    requires d > 0
    ensures RoundRatio(k * d, d) == k
  {
    var m := 2 * d;
    var a := 2 * (k * d) + d;
    var q := a / m;
    var r := a % m;
    assert a == k * m + d;
    assert a == q * m + r;
    assert 0 <= r < m;
    assert (q - k) * m == d - r;
    if q > k {
      assert (q - k) >= 1;
      assert (q - k) * m >= m;
    } else if q < k {
      assert (k - q) >= 1;
      assert (k - q) * m >= m;
    }
  }

  // Theorem 1: Bucket-by-bucket eligible acquisition debt equals
  // `Min(avgTotalDebt, combinedDebtLimit)` identically across all inputs.
  lemma Lemma_EligibleDebtMatchesCombinedLimit(f: Facts)
    requires ValidFacts(f)
    ensures Clause_163h3_TotalEligibleDebt(f) ==
            Min(Clause_163h3_AvgTotalAcquisitionDebt(f), Clause_163h3_CombinedDebtLimit(f))
  {
    var p := f.preOct1987Balance;
    var g := f.grandfatheredBalance;
    var q := f.postDec2017Balance;
    var oldCap := Clause_163h3Bii_OldAcquisitionCap(f.filingStatus);
    var newCap := Clause_163h3FiII_NewAcquisitionCap(f.filingStatus);
    var eg := Clause_163h3FiIV_EligibleGrandfatheredDebt(f);
    var remNew := Clause_163h3FiIV_RemainingNewCap(f);
    var eq := Clause_163h3FiII_EligiblePostDec2017Debt(f);
    assert newCap < oldCap;
    if p + eg < newCap {
      assert p < oldCap;
      assert eg == g;
      assert remNew == newCap - (p + g);
      assert p + eg + eq == Min(p + g + q, newCap);
    } else {
      assert remNew == 0;
      assert eq == 0;
      assert eg <= g;
      assert p + eg <= p + g + q;
    }
  }

  // Theorem 2: Non-negativity, statutory bounds, and exact conservation of interest.
  lemma Lemma_DeductibleBounds(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures 0 <= Clause_163h3_TotalEligibleDebt(f) <= Clause_163h3_AvgTotalAcquisitionDebt(f)
    ensures 0 <= Clause_163h3_DeductibleAcquisitionInterest(f) <= f.qualifyingInterestPaid
    ensures 0 <= Clause_163h3_DisallowedAcquisitionInterest(f) <= f.qualifyingInterestPaid
    ensures Clause_163h3_DeductibleAcquisitionInterest(f) + Clause_163h3_DisallowedAcquisitionInterest(f)
            == f.qualifyingInterestPaid
    ensures 0 <= Clause_163h3E_DeductibleMip(f, p) <= f.qualifiedMortgageInsurancePaid
    ensures 0 <= Clause_1040SA_Line8a_Amount(f, p)
            <= f.qualifyingInterestPaid + Clause_163h3E_DeductibleMip(f, p)
  {
    Lemma_EligibleDebtMatchesCombinedLimit(f);
    var avgDebt := Clause_163h3_AvgTotalAcquisitionDebt(f);
    var debtLimit := Clause_163h3_CombinedDebtLimit(f);
    var eligible := Clause_163h3_TotalEligibleDebt(f);
    if avgDebt > 0 && avgDebt > debtLimit {
      RoundRatioNonNeg(f.qualifyingInterestPaid * eligible, avgDebt);
      assert f.qualifyingInterestPaid * eligible <= f.qualifyingInterestPaid * avgDebt;
      RoundRatioMonotone(f.qualifyingInterestPaid * eligible, f.qualifyingInterestPaid * avgDebt, avgDebt);
      Lemma_RoundRatioSelf(f.qualifyingInterestPaid, avgDebt);
    }
    if p.mipTreatment.MipAllowedPerSnapshot? {
      var start := Clause_163h3Eii_MipPhaseoutStart(f.filingStatus);
      var step := Clause_163h3Eii_MipPhaseoutStep(f.filingStatus);
      var steps := CeilDiv(Pos(f.agi - start), step);
      var reductionPct := Min(100, MIP_PHASEOUT_RATE_PCT * steps);
      assert 0 <= reductionPct <= 100;
      RoundRatioNonNeg(f.qualifiedMortgageInsurancePaid * reductionPct, 100);
    }
  }

  // Theorem 3: Zero excess disallowed when total acquisition debt is at or below the cap.
  lemma Lemma_ZeroExcessWhenBelowCap(f: Facts)
    requires ValidFacts(f)
    requires Clause_163h3_AvgTotalAcquisitionDebt(f) <= Clause_163h3_CombinedDebtLimit(f)
    ensures Clause_163h3_TotalEligibleDebt(f) == Clause_163h3_AvgTotalAcquisitionDebt(f)
    ensures Clause_163h3_DeductibleAcquisitionInterest(f) == f.qualifyingInterestPaid
    ensures Clause_163h3_DisallowedAcquisitionInterest(f) == 0
  {
    Lemma_EligibleDebtMatchesCombinedLimit(f);
  }

  // Theorem 4: Married Filing Separately receives exactly half of every statutory dollar cap & threshold.
  lemma Lemma_MfsHalfCap(fs: FilingStatus)
    requires fs != MFS
    ensures Clause_163h3Bii_OldAcquisitionCap(MFS) * 2 == Clause_163h3Bii_OldAcquisitionCap(fs)
    ensures Clause_163h3FiII_NewAcquisitionCap(MFS) * 2 == Clause_163h3FiII_NewAcquisitionCap(fs)
    ensures Clause_163h3Eii_MipPhaseoutStart(MFS) * 2 == Clause_163h3Eii_MipPhaseoutStart(fs)
    ensures Clause_163h3Eii_MipPhaseoutStep(MFS) * 2 == Clause_163h3Eii_MipPhaseoutStep(fs)
  {}

  // Theorem 5: Uniqueness (no loophole) — any two compliant returns agree on every dollar amount.
  lemma Lemma_ReturnObeysUnique(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_163h3(f, r1, p)
    requires ReturnObeys_IRC_163h3(f, r2, p)
    ensures r1.debtLimit == r2.debtLimit
    ensures r1.eligibleDebt == r2.eligibleDebt
    ensures r1.deductibleAcquisitionInterest == r2.deductibleAcquisitionInterest
    ensures r1.disallowedAcquisitionInterest == r2.disallowedAcquisitionInterest
    ensures r1.disallowedHomeEquityInterest == r2.disallowedHomeEquityInterest
    ensures r1.deductibleMip == r2.deductibleMip
    ensures r1.line8aAmount == r2.line8aAmount
    ensures Clause_1040SA_Line8_BoxRequired(f) ==> r1.line8BoxChecked && r2.line8BoxChecked
  {}

  // Theorem 6: Mixed-bucket exhaustion — pre-Dec 16, 2017 debt >= $750k ($375k MFS) leaves $0 room
  // for post-Dec 15, 2017 acquisition debt.
  lemma Lemma_MixedBucketExhaustsPostDec2017Room(f: Facts)
    requires ValidFacts(f)
    requires f.preOct1987Balance + f.grandfatheredBalance
             >= Clause_163h3FiII_NewAcquisitionCap(f.filingStatus)
    ensures Clause_163h3FiIV_RemainingNewCap(f) == 0
    ensures Clause_163h3FiII_EligiblePostDec2017Debt(f) == 0
  {}

  // Theorem 7: Home equity interest not used to buy/build/substantially improve is 100% excluded
  // and never increases Schedule A Line 8a.
  lemma Lemma_HomeEquityNonQualExcluded(f: Facts, extraNonQual: Dollars, p: Policy)
    requires ValidFacts(f)
    requires extraNonQual >= 0
    ensures var f2 := f.(homeEquityNonQualInterest := f.homeEquityNonQualInterest + extraNonQual);
            Clause_163h3FiI_DisallowedHomeEquityInterest(f2)
              == Clause_163h3FiI_DisallowedHomeEquityInterest(f) + extraNonQual &&
            Clause_1040SA_Line8a_Amount(f2, p) == Clause_1040SA_Line8a_Amount(f, p)
  {}

  // Theorem 8: Conflict divergence witness (CONFLICTS.md § 2) — the active TY 2025 MIP rule
  // and literal federal.db snapshot reading disagree at $90,000 AGI (MFJ) with $1,000 MIP.
  lemma Lemma_MipReadingsDivergeAt90kAgi()
    ensures var f := Facts(MFJ, false, 0, 0, 400_000, 24_000, 0, 1_000, 90_000, 0);
            Clause_163h3E_DeductibleMip(f, Policy(ACTIVE_MIP_RULE.chosen)) == 0 &&
            Clause_163h3E_DeductibleMip(f, Policy(ACTIVE_MIP_RULE.rejected)) == 1_000 &&
            Clause_163h3E_DeductibleMip(f, Policy(ACTIVE_MIP_RULE.chosen))
              != Clause_163h3E_DeductibleMip(f, Policy(ACTIVE_MIP_RULE.rejected))
  {}

  // Theorem 9: Conflict-zone boundary proof (CONFLICTS.md § 2) — both MIP readings agree
  // identically whenever MIP paid is $0 or AGI reaches full phaseout ($110k / $55k MFS).
  lemma Lemma_MipReadingsAgreeOutsideConflictZone(f: Facts)
    requires ValidFacts(f)
    requires f.qualifiedMortgageInsurancePaid == 0 ||
             f.agi >= Clause_163h3Eii_MipPhaseoutStart(f.filingStatus)
                      + 10 * Clause_163h3Eii_MipPhaseoutStep(f.filingStatus)
    ensures Clause_163h3E_DeductibleMip(f, Policy(ACTIVE_MIP_RULE.chosen))
            == Clause_163h3E_DeductibleMip(f, Policy(ACTIVE_MIP_RULE.rejected))
  {
    if f.qualifiedMortgageInsurancePaid == 0 {
      assert Clause_163h3Eii_MipAllowance(f) == 0;
    } else {
      var start := Clause_163h3Eii_MipPhaseoutStart(f.filingStatus);
      var step := Clause_163h3Eii_MipPhaseoutStep(f.filingStatus);
      var excess := Pos(f.agi - start);
      assert excess >= 10 * step;
      var steps := CeilDiv(excess, step);
      assert steps >= 10;
      assert Min(100, MIP_PHASEOUT_RATE_PCT * steps) == 100;
      Lemma_RoundRatioSelf(f.qualifiedMortgageInsurancePaid, 100);
      assert Clause_163h3Eii_MipAllowance(f) == 0;
    }
  }

  // Theorem 10: Monotonicity — increasing qualifying acquisition interest paid never decreases
  // deductible acquisition interest or Schedule A Line 8a.
  lemma Lemma_InterestMonotone(f1: Facts, f2: Facts, p: Policy)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires f1.filingStatus == f2.filingStatus
    requires f1.preOct1987Balance == f2.preOct1987Balance
    requires f1.grandfatheredBalance == f2.grandfatheredBalance
    requires f1.postDec2017Balance == f2.postDec2017Balance
    requires f1.qualifiedMortgageInsurancePaid == f2.qualifiedMortgageInsurancePaid
    requires f1.agi == f2.agi
    requires f1.form8396Line3Credit == f2.form8396Line3Credit
    requires f1.qualifyingInterestPaid <= f2.qualifyingInterestPaid
    ensures Clause_163h3_DeductibleAcquisitionInterest(f1)
            <= Clause_163h3_DeductibleAcquisitionInterest(f2)
    ensures Clause_1040SA_Line8a_Amount(f1, p) <= Clause_1040SA_Line8a_Amount(f2, p)
  {
    var avgDebt := Clause_163h3_AvgTotalAcquisitionDebt(f1);
    var debtLimit := Clause_163h3_CombinedDebtLimit(f1);
    var eligible := Clause_163h3_TotalEligibleDebt(f1);
    if avgDebt > 0 && avgDebt > debtLimit {
      assert f1.qualifyingInterestPaid * eligible <= f2.qualifyingInterestPaid * eligible;
      RoundRatioMonotone(
        f1.qualifyingInterestPaid * eligible,
        f2.qualifyingInterestPaid * eligible,
        avgDebt
      );
    }
  }
}
