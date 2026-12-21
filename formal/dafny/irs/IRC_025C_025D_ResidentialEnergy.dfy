/*
 * IRC §§ 25C, 25D — Residential Energy Credits (Form 5695, TY 2025)
 *
 * Strictly blind Pass-1 Dafny 4.11 Statute-Up Return Checker.
 * Grounded solely in:
 *   - formal/dafny/packets/IRC_025C_025D_ResidentialEnergy.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * Part I  (§ 25D): Residential Clean Energy Credit (Form 5695 lines 1–16)
 *   - 30% credit on solar electric, solar water heating (certified per § 25D(b)(2)),
 *     small wind, geothermal heat pump, battery storage (>= 3 kWh), and fuel cell
 *     property (main home in US, capped at $500 per 0.5 kW).
 *   - Prior-year § 25D carryforward (line 12).
 *   - Tax liability limit (line 14) reduces Form 1040 line 18 by other credits
 *     INCLUDING Part II § 25C (line 32), preserving unused § 25D carryforward.
 *   - Unused § 25D credit carries forward to 2026 (line 16, § 25D(c)).
 *
 * Part II (§ 25C): Energy Efficient Home Improvement Credit (Form 5695 lines 17–32)
 *   - 30% credit with statutory sub-caps:
 *     - Section A (gates 17a, 17b, 17c): insulation/air sealing ($1,200),
 *       exterior doors ($250/door, $500 aggregate), exterior windows/skylights ($600).
 *     - Section B (gates 21a, 21b): central ACs ($600), gas/propane/oil water
 *       heaters ($600), gas/propane/oil furnaces or boilers ($600), enabling
 *       electrical property ($600, gated by line 25a).
 *     - Home energy audits (gate 26a): $150.
 *     - General annual cap (line 28): $1,200 across lines 18b, 19h, 20d, 22d–25e, 26c.
 *     - Separate annual cap (line 29h): $2,000 for heat pumps, heat pump water
 *       heaters, and biomass stoves/boilers (gated by 21a, 21b), yielding a
 *       combined statutory maximum of $3,200 (line 30).
 *   - Limited by tax liability limit (line 31, Energy Efficient Home Improvement
 *     Credit Limit Worksheet: Form 1040 line 18 minus Schedule 3 lines 6l, 1, 2,
 *     6d, 3, and 4).
 *   - NO carryforward for § 25C.
 *
 * Upstream facts assumed already adjusted before entry into Facts:
 *   - Nonbusiness use allocation (< 80% nonbusiness use rule,
 *     irs-5695-inst-2025::sec::who-can-take-the-credits::b02).
 *   - Exclusion of construction-related improvements from Part II Section A
 *     (irs-5695-face-2025::sec::face-part-ii::b02, line 17e).
 *   - Exclusion of subsidized energy financing from Part II
 *     (irs-5695-inst-2025::sec::energy-efficient-home-improvement::b02).
 *   - Inclusion of allocable onsite preparation, assembly, and installation labor.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_025C_025D_ResidentialEnergy {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Statutory & Form 5695 Constants (TY 2025)
  // ---------------------------------------------------------------------------

  const CREDIT_RATE_NUM: int := 30
  const CREDIT_RATE_DEN: int := 100

  // § 25D(b)(1) / Form 5695 line 10 fuel cell cap constants
  const FUEL_CELL_MIN_HUNDREDTHS_KW: int := 50        // 0.50 kW
  const FUEL_CELL_CAP_PER_HALF_KW: Dollars := 500     // $500 per 0.5 kW
  const FUEL_CELL_CAP_PER_FULL_KW: Dollars := 1000    // $1,000 per 1.0 kW
  const FUEL_CELL_JOINT_COST_CAP_PER_HALF_KW: Dollars := 1667 // irs-5695-inst-2025::sec::residential-clean-energy-credit::b05

  // § 25C(b) annual & category caps
  const CAP_25C_GENERAL: Dollars := 1200              // usc-26-2025::sec::s25c::b-1
  const CAP_25C_INSULATION: Dollars := 1200           // irs-5695-face-2025::sec::face-part-ii::b02 (line 18b)
  const CAP_25C_DOOR_EACH: Dollars := 250             // usc-26-2025::sec::s25c::b-4 (A)
  const CAP_25C_DOORS_AGG: Dollars := 500             // usc-26-2025::sec::s25c::b-4 (B)
  const CAP_25C_WINDOWS_AGG: Dollars := 600           // usc-26-2025::sec::s25c::b-3
  const CAP_25C_ENERGY_PROP: Dollars := 600           // usc-26-2025::sec::s25c::b-2
  const CAP_25C_AUDIT: Dollars := 150                 // usc-26-2025::sec::s25c::b-6 (A)
  const CAP_25C_HP_BIOMASS: Dollars := 2000           // usc-26-2025::sec::s25c::b-5
  const CAP_25C_COMBINED_MAX: Dollars := 3200         // $1,200 + $2,000

  // ---------------------------------------------------------------------------
  // Conflict & Ambiguity Policy (see formal/dafny/CONFLICTS.md)
  // ---------------------------------------------------------------------------

  /*
   * Conflict 1 (25C-B2-CATEGORY-VS-ITEM):
   *   Literal § 25C(b)(2) caps credit at $600 "with respect to any item of
   *   qualified energy property" (with no "in the aggregate" clause, unlike
   *   § 25C(b)(3) and § 25C(b)(4)(B)). Form 5695 lines 22–25 instead sum all
   *   items in each category (central AC, water heater, furnace/boiler,
   *   enabling electrical property) and apply one $600 cap per category.
   *   Both readings agree identically whenever at most 1 item is installed
   *   in each category. Because Form 5695 TY 2025 lines 22d/23d/24d/25e
   *   explicitly prohibit entering more than $600 per line, the checker
   *   defaults to `PerCategoryForm5695` while surfacing `PerItemStatute` for
   *   CPA escalation (none of the 4 override tests exempts the IRS from
   *   literal statute text).
   */
  datatype EnergyPropCapScope =
    | PerCategoryForm5695
    | PerItemStatute

  const ACTIVE_ENERGY_PROP_CAP_RULE: RuleChoice<EnergyPropCapScope> := RuleChoice(
    id := "25C-B2-CATEGORY-VS-ITEM",
    chosen := PerCategoryForm5695,
    rejected := PerItemStatute,
    chosenSource := IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b04,
    rejectedSource := IrsSourceIds.USC_s25c__b_2,
    reason := "Form 5695 TY 2025 lines 22d/23d/24d/25e aggregate all items in each category and forbid exceeding $600 per line; literal § 25C(b)(2) says 'any item of qualified energy property' without an aggregate clause. Escalate multi-item categories to CPA."
  )

  /*
   * Conflict 2 (25D-FUELCELL-CAP):
   *   § 25D(b)(1) caps fuel cell credit at "$500 with respect to each half
   *   kilowatt of capacity", which can be read as discrete 0.5 kW floor steps
   *   (`FloorDiv(capHundredths, 50) * $500`). Form 5695 line 10 instead
   *   multiplies continuous kW capacity (if >= 0.5 kW) by $1,000. Both
   *   readings agree when capacity < 0.5 kW or is an exact multiple of 0.5 kW.
   */
  datatype FuelCellCapReading =
    | ContinuousFormLine10
    | DiscreteHalfKwStatute

  const ACTIVE_FUEL_CELL_CAP_RULE: RuleChoice<FuelCellCapReading> := RuleChoice(
    id := "25D-FUELCELL-CAP",
    chosen := DiscreteHalfKwStatute,
    rejected := ContinuousFormLine10,
    chosenSource := IrsSourceIds.USC_s25d__b,
    rejectedSource := IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b02,
    reason := "Neon High web adjudication (FLIP_DEFAULT): 26 U.S.C. § 25D(b)(1) caps fuel cell credit at '$500 with respect to each half kilowatt of capacity' AND 2025 IRS Form 5695 Line 10 Instructions explicitly state that capacity 'may only be claimed in half kW increments'. Statute and official instructions agree on DiscreteHalfKwStatute."
  )

  datatype Policy = Policy(
    energyPropCapScope: EnergyPropCapScope,
    fuelCellCapReading: FuelCellCapReading
  )

  const DEFAULT_POLICY: Policy := Policy(
    energyPropCapScope := ACTIVE_ENERGY_PROP_CAP_RULE.chosen,
    fuelCellCapReading := ACTIVE_FUEL_CELL_CAP_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := ACTIVE_ENERGY_PROP_CAP_RULE.id,
        moduleName := "IRC_025C_025D_ResidentialEnergy",
        kind := "partial_conflict",
        chosenLabel := "PerCategoryForm5695",
        rejectedLabel := "PerItemStatute",
        chosenSource := ACTIVE_ENERGY_PROP_CAP_RULE.chosenSource,
        rejectedSource := ACTIVE_ENERGY_PROP_CAP_RULE.rejectedSource,
        whenScope := "More than 1 qualifying item in lines 22, 23, 24, or 25",
        reason := ACTIVE_ENERGY_PROP_CAP_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_FUEL_CELL_CAP_RULE.id,
        moduleName := "IRC_025C_025D_ResidentialEnergy",
        kind := "choice",
        chosenLabel := "DiscreteHalfKwStatute",
        rejectedLabel := "ContinuousFormLine10",
        chosenSource := ACTIVE_FUEL_CELL_CAP_RULE.chosenSource,
        rejectedSource := ACTIVE_FUEL_CELL_CAP_RULE.rejectedSource,
        whenScope := "Fuel cell capacity >= 0.5 kW and not an exact multiple of 0.5 kW",
        reason := ACTIVE_FUEL_CELL_CAP_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Completed Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    // --- Part I (§ 25D) facts ---
    solarElectricCosts: Dollars,                  // Line 1
    solarWaterCosts: Dollars,                     // Line 2
    solarWaterCertified: bool,                    // § 25D(b)(2) SRCC or comparable cert
    smallWindCosts: Dollars,                      // Line 3
    geothermalCosts: Dollars,                     // Line 4
    batteryAtLeast3kWh: bool,                     // Line 5a
    batteryStorageCosts: Dollars,                 // Line 5b
    fuelCellOnUsMainHome: bool,                   // Line 7a
    fuelCellCosts: Dollars,                       // Line 8 (taxpayer's paid amount)
    fuelCellCapacityHundredthsKw: int,            // Line 10 capacity in 0.01 kW (e.g. 500 = 5.00 kW)
    fuelCellJointOccupancy: bool,                 // Line 7c joint occupancy flag
    fuelCellTotalPaidAllOccupants: Dollars,       // Denominator when fuelCellJointOccupancy == true
    priorYear25DCarryforward: Dollars,            // Line 12 (from 2024 Form 5695 line 16)

    // --- Shared Credit Limit Worksheet inputs (Line 31 & Line 14) ---
    form1040Line18: Dollars,                      // Worksheet line 1: Form 1040/1040-SR/1040-NR line 18
    // Credits subtracted on BOTH Line 31 (§ 25C) and Line 14 (§ 25D) worksheets:
    sch3Line6l_Form8978: Dollars,                 // Schedule 3, line 6l
    sch3Line1_ForeignTax: Dollars,                // Schedule 3, line 1
    sch3Line2_DependentCare: Dollars,             // Schedule 3, line 2
    sch3Line6d_ElderlyDisabled: Dollars,          // Schedule 3, line 6d
    sch3Line3_Education: Dollars,                 // Schedule 3, line 3
    sch3Line4_Savers: Dollars,                    // Schedule 3, line 4
    // Additional credits subtracted ONLY on Line 14 (§ 25D) worksheet (after Form 5695 line 32):
    sch3Line6m_PrevOwnedCleanVeh: Dollars,        // Schedule 3, line 6m
    sch3Line6f_CleanVehicle: Dollars,             // Schedule 3, line 6f
    childTaxCreditOrWkshtB14: Dollars,            // Form 1040 line 19 (or Sch 8812 Credit Limit Wksht B, line 14)
    sch3Line6g_MortgageInterest: Dollars,         // Schedule 3, line 6g
    sch3Line6c_Adoption: Dollars,                 // Schedule 3, line 6c
    sch3Line6h_DcHomebuyer: Dollars,              // Schedule 3, line 6h

    // --- Part II (§ 25C) facts ---
    secA_UsMainHome: bool,                        // Line 17a
    secA_OriginalUser: bool,                      // Line 17b
    secA_FiveYearUse: bool,                       // Line 17c
    insulationCosts: Dollars,                     // Line 18a
    doorCosts: seq<Dollars>,                      // Line 19 individual exterior door costs
    windowSkylightCosts: Dollars,                 // Line 20c

    secB_UsResidence: bool,                       // Line 21a
    secB_OriginallyPlacedInService: bool,         // Line 21b
    centralAcItems: seq<Dollars>,                 // Line 22 individual AC costs
    gasWaterHeaterItems: seq<Dollars>,            // Line 23 individual water heater costs
    gasFurnaceBoilerItems: seq<Dollars>,          // Line 24 individual furnace/boiler costs
    panelEnablingQualifies: bool,                 // Line 25a (enabling + enabled in 2025, NEC, >= 200A)
    panelEnablingItems: seq<Dollars>,             // Line 25c individual enabling property costs

    homeEnergyAuditSubstantiated: bool,           // Line 26a (certified auditor + written report)
    homeEnergyAuditCosts: Dollars,                // Line 26b

    heatPumpCosts: Dollars,                       // Lines 29a + 29b
    heatPumpWaterHeaterCosts: Dollars,            // Lines 29c + 29d
    biomassStoveBoilerCosts: Dollars              // Lines 29e + 29f
  )

  predicate FactsValid(f: Facts) {
    f.solarElectricCosts >= 0 &&
    f.solarWaterCosts >= 0 &&
    f.smallWindCosts >= 0 &&
    f.geothermalCosts >= 0 &&
    f.batteryStorageCosts >= 0 &&
    f.fuelCellCosts >= 0 &&
    f.fuelCellCapacityHundredthsKw >= 0 &&
    f.fuelCellTotalPaidAllOccupants >= 0 &&
    (!f.fuelCellJointOccupancy || f.fuelCellTotalPaidAllOccupants >= f.fuelCellCosts) &&
    f.priorYear25DCarryforward >= 0 &&
    f.form1040Line18 >= 0 &&
    f.sch3Line6l_Form8978 >= 0 &&
    f.sch3Line1_ForeignTax >= 0 &&
    f.sch3Line2_DependentCare >= 0 &&
    f.sch3Line6d_ElderlyDisabled >= 0 &&
    f.sch3Line3_Education >= 0 &&
    f.sch3Line4_Savers >= 0 &&
    f.sch3Line6m_PrevOwnedCleanVeh >= 0 &&
    f.sch3Line6f_CleanVehicle >= 0 &&
    f.childTaxCreditOrWkshtB14 >= 0 &&
    f.sch3Line6g_MortgageInterest >= 0 &&
    f.sch3Line6c_Adoption >= 0 &&
    f.sch3Line6h_DcHomebuyer >= 0 &&
    f.insulationCosts >= 0 &&
    AllNonNeg(f.doorCosts) &&
    f.windowSkylightCosts >= 0 &&
    AllNonNeg(f.centralAcItems) &&
    AllNonNeg(f.gasWaterHeaterItems) &&
    AllNonNeg(f.gasFurnaceBoilerItems) &&
    AllNonNeg(f.panelEnablingItems) &&
    f.homeEnergyAuditCosts >= 0 &&
    f.heatPumpCosts >= 0 &&
    f.heatPumpWaterHeaterCosts >= 0 &&
    f.biomassStoveBoilerCosts >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    // Part I (§ 25D)
    line6a_NonFuelCellCosts: Dollars,
    line6b_NonFuelCellCredit: Dollars,
    line8_FuelCellQualifiedCosts: Dollars,
    line9_FuelCellTentativeCredit: Dollars,
    line10_FuelCellCapacityCap: Dollars,
    line11_FuelCellAllowedCredit: Dollars,
    line12_PriorYearCarryforward: Dollars,
    line13_Tentative25DCredit: Dollars,
    line14_TaxLiabilityLimit25D: Dollars,
    line15_Credit25DAllowed: Dollars,
    line16_Carryforward25DTo2026: Dollars,

    // Part II (§ 25C)
    line18b_InsulationCredit: Dollars,
    line19h_DoorsCredit: Dollars,
    line20d_WindowsCredit: Dollars,
    line22d_CentralAcCredit: Dollars,
    line23d_WaterHeaterCredit: Dollars,
    line24d_FurnaceBoilerCredit: Dollars,
    line25e_PanelEnablingCredit: Dollars,
    line26c_HomeEnergyAuditCredit: Dollars,
    line27_GeneralSubTotal: Dollars,
    line28_GeneralCappedCredit: Dollars,
    line29g_HpBiomassCosts: Dollars,
    line29h_HpBiomassCredit: Dollars,
    line30_Tentative25CCredit: Dollars,
    line31_TaxLiabilityLimit25C: Dollars,
    line32_Credit25CAllowed: Dollars
  )

  // ---------------------------------------------------------------------------
  // Shared Exact Integer Helpers
  // ---------------------------------------------------------------------------

  // 30% credit rounded to nearest whole dollar (half up).
  // Matches usc-26-2025::sec::s25c::a, usc-26-2025::sec::s25d::g, and Form 5695 lines.
  function Credit30Pct(cost: Dollars): Dollars {
    RoundRatio(cost * CREDIT_RATE_NUM, CREDIT_RATE_DEN)
  }

  // Sum of per-item min(30% * item, cap).
  function SumPerItemCapped30Pct(items: seq<Dollars>, itemCap: Dollars): Dollars
    decreases |items|
  {
    if |items| == 0 then 0
    else Min(Credit30Pct(items[0]), itemCap) + SumPerItemCapped30Pct(items[1..], itemCap)
  }

  lemma SumPerItemCapped30PctNonNeg(items: seq<Dollars>, itemCap: Dollars)
    requires AllNonNeg(items) && itemCap >= 0
    ensures SumPerItemCapped30Pct(items, itemCap) >= 0
    decreases |items|
  {
    if |items| > 0 {
      RoundRatioNonNeg(items[0] * CREDIT_RATE_NUM, CREDIT_RATE_DEN);
      SumPerItemCapped30PctNonNeg(items[1..], itemCap);
    }
  }

  lemma SumPerItemCapped30PctSingle(x: Dollars, itemCap: Dollars)
    ensures SumPerItemCapped30Pct([x], itemCap) == Min(Credit30Pct(x), itemCap)
  {
    assert [x][1..] == [];
  }

  // ---------------------------------------------------------------------------
  // Part II (§ 25C) — Clause-Atomic Rules (Evaluated First for Line 14 Ordering)
  // ---------------------------------------------------------------------------

  // irs-5695-face-2025::sec::face-part-ii::b01 (lines 17a, 17b, 17c)
  predicate Clause_25C_SecA_Eligible(f: Facts) {
    f.secA_UsMainHome && f.secA_OriginalUser && f.secA_FiveYearUse
  }

  // usc-26-2025::sec::s25c::a (1), irs-5695-face-2025::sec::face-part-ii::b02 (line 18b)
  function Clause_25C_Line18b_InsulationCredit(f: Facts): Dollars {
    if !Clause_25C_SecA_Eligible(f) then 0
    else Min(Credit30Pct(f.insulationCosts), CAP_25C_INSULATION)
  }

  // usc-26-2025::sec::s25c::b-4 (A) & (B)
  // Applies $250 per-door cap to each exterior door and $500 aggregate cap.
  function Clause_25C_Line19h_DoorsCredit(f: Facts): Dollars {
    if !Clause_25C_SecA_Eligible(f) then 0
    else Min(SumPerItemCapped30Pct(f.doorCosts, CAP_25C_DOOR_EACH), CAP_25C_DOORS_AGG)
  }

  // usc-26-2025::sec::s25c::b-3, irs-5695-face-2025::sec::face-part-ii::b03 (line 20d)
  function Clause_25C_Line20d_WindowsCredit(f: Facts): Dollars {
    if !Clause_25C_SecA_Eligible(f) then 0
    else Min(Credit30Pct(f.windowSkylightCosts), CAP_25C_WINDOWS_AGG)
  }

  // irs-5695-face-2025::sec::face-part-ii::b04 (lines 21a, 21b)
  predicate Clause_25C_SecB_Eligible(f: Facts) {
    f.secB_UsResidence && f.secB_OriginallyPlacedInService
  }

  // usc-26-2025::sec::s25c::b-2 vs irs-5695-face-2025::sec::face-part-ii::b04;b05;b06
  function Clause_25C_EnergyPropCategoryCredit(items: seq<Dollars>, scope: EnergyPropCapScope): Dollars {
    match scope
    case PerCategoryForm5695 => Min(Credit30Pct(SumSeq(items)), CAP_25C_ENERGY_PROP)
    case PerItemStatute => SumPerItemCapped30Pct(items, CAP_25C_ENERGY_PROP)
  }

  // irs-5695-face-2025::sec::face-part-ii::b04 (line 22d)
  function Clause_25C_Line22d_CentralAcCredit(f: Facts, p: Policy): Dollars {
    if !Clause_25C_SecB_Eligible(f) then 0
    else Clause_25C_EnergyPropCategoryCredit(f.centralAcItems, p.energyPropCapScope)
  }

  // irs-5695-face-2025::sec::face-part-ii::b05 (line 23d)
  function Clause_25C_Line23d_WaterHeaterCredit(f: Facts, p: Policy): Dollars {
    if !Clause_25C_SecB_Eligible(f) then 0
    else Clause_25C_EnergyPropCategoryCredit(f.gasWaterHeaterItems, p.energyPropCapScope)
  }

  // irs-5695-face-2025::sec::face-part-ii::b05 (line 24d)
  function Clause_25C_Line24d_FurnaceBoilerCredit(f: Facts, p: Policy): Dollars {
    if !Clause_25C_SecB_Eligible(f) then 0
    else Clause_25C_EnergyPropCategoryCredit(f.gasFurnaceBoilerItems, p.energyPropCapScope)
  }

  // irs-5695-face-2025::sec::face-part-ii::b05;b06 (lines 25a, 25e)
  function Clause_25C_Line25e_PanelEnablingCredit(f: Facts, p: Policy): Dollars {
    if !Clause_25C_SecB_Eligible(f) || !f.panelEnablingQualifies then 0
    else Clause_25C_EnergyPropCategoryCredit(f.panelEnablingItems, p.energyPropCapScope)
  }

  // usc-26-2025::sec::s25c::b-6 (A) & (B), irs-5695-face-2025::sec::face-part-ii::b07 (line 26a–26c)
  function Clause_25C_Line26c_HomeEnergyAuditCredit(f: Facts): Dollars {
    if !f.homeEnergyAuditSubstantiated then 0
    else Min(Credit30Pct(f.homeEnergyAuditCosts), CAP_25C_AUDIT)
  }

  // irs-5695-face-2025::sec::face-part-ii::b07 (line 27)
  function Clause_25C_Line27_GeneralSubTotal(f: Facts, p: Policy): Dollars {
    Clause_25C_Line18b_InsulationCredit(f) +
    Clause_25C_Line19h_DoorsCredit(f) +
    Clause_25C_Line20d_WindowsCredit(f) +
    Clause_25C_Line22d_CentralAcCredit(f, p) +
    Clause_25C_Line23d_WaterHeaterCredit(f, p) +
    Clause_25C_Line24d_FurnaceBoilerCredit(f, p) +
    Clause_25C_Line25e_PanelEnablingCredit(f, p) +
    Clause_25C_Line26c_HomeEnergyAuditCredit(f)
  }

  // usc-26-2025::sec::s25c::b-1, irs-5695-face-2025::sec::face-part-ii::b07 (line 28)
  function Clause_25C_Line28_GeneralCappedCredit(f: Facts, p: Policy): Dollars {
    Min(Clause_25C_Line27_GeneralSubTotal(f, p), CAP_25C_GENERAL)
  }

  // irs-5695-face-2025::sec::face-part-ii::b07;b08 (line 29g, gated by line 21a–21b)
  function Clause_25C_Line29g_HpBiomassCosts(f: Facts): Dollars {
    if !Clause_25C_SecB_Eligible(f) then 0
    else f.heatPumpCosts + f.heatPumpWaterHeaterCosts + f.biomassStoveBoilerCosts
  }

  // usc-26-2025::sec::s25c::b-5, irs-5695-face-2025::sec::face-part-ii::b08 (line 29h)
  function Clause_25C_Line29h_HpBiomassCredit(f: Facts): Dollars {
    Min(Credit30Pct(Clause_25C_Line29g_HpBiomassCosts(f)), CAP_25C_HP_BIOMASS)
  }

  // irs-5695-face-2025::sec::face-part-ii::b08 (line 30)
  function Clause_25C_Line30_TentativeCredit(f: Facts, p: Policy): Dollars {
    Clause_25C_Line28_GeneralCappedCredit(f, p) + Clause_25C_Line29h_HpBiomassCredit(f)
  }

  // irs-5695-inst-2025::sec::energy-efficient-home-improvement-credit-limit::b01 (worksheet line 2)
  function Clause_25C_Line31_PriorCredits(f: Facts): Dollars {
    f.sch3Line6l_Form8978 +
    f.sch3Line1_ForeignTax +
    f.sch3Line2_DependentCare +
    f.sch3Line6d_ElderlyDisabled +
    f.sch3Line3_Education +
    f.sch3Line4_Savers
  }

  // irs-5695-face-2025::sec::face-part-ii::b08 (line 31);
  // irs-5695-inst-2025::sec::energy-efficient-home-improvement-credit-limit::b01 (worksheet line 3)
  function Clause_25C_Line31_TaxLiabilityLimit(f: Facts): Dollars {
    Pos(f.form1040Line18 - Clause_25C_Line31_PriorCredits(f))
  }

  // irs-5695-face-2025::sec::face-part-ii::b08 (line 32) — NO carryforward for § 25C
  function Clause_25C_Line32_AllowedCredit(f: Facts, p: Policy): Dollars {
    Min(Clause_25C_Line30_TentativeCredit(f, p), Clause_25C_Line31_TaxLiabilityLimit(f))
  }

  // ---------------------------------------------------------------------------
  // Part I (§ 25D) — Clause-Atomic Rules
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s25d::b (2) — SRCC or comparable State-endorsed cert for solar water heating
  function Clause_25D_Line2_SolarWaterCosts(f: Facts): Dollars {
    if f.solarWaterCertified then f.solarWaterCosts else 0
  }

  // irs-5695-face-2025::sec::face-part-i::b01 (lines 5a–5b) — >= 3 kWh battery gate
  function Clause_25D_Line5b_BatteryCosts(f: Facts): Dollars {
    if f.batteryAtLeast3kWh then f.batteryStorageCosts else 0
  }

  // usc-26-2025::sec::s25d::a (1),(2),(4),(5),(6); irs-5695-face-2025::sec::face-part-i::b01 (line 6a)
  function Clause_25D_Line6a_NonFuelCellCosts(f: Facts): Dollars {
    f.solarElectricCosts +
    Clause_25D_Line2_SolarWaterCosts(f) +
    f.smallWindCosts +
    f.geothermalCosts +
    Clause_25D_Line5b_BatteryCosts(f)
  }

  // usc-26-2025::sec::s25d::g (3); irs-5695-face-2025::sec::face-part-i::b01 (line 6b)
  function Clause_25D_Line6b_NonFuelCellCredit(f: Facts): Dollars {
    Credit30Pct(Clause_25D_Line6a_NonFuelCellCosts(f))
  }

  // irs-5695-face-2025::sec::face-part-i::b01;b02 (line 7a & line 8)
  // Plus joint occupancy cost allocation (irs-5695-inst-2025::sec::residential-clean-energy-credit::b05;b06)
  function Clause_25D_Line8_FuelCellQualifiedCosts(f: Facts): Dollars {
    if !f.fuelCellOnUsMainHome then 0
    else if !f.fuelCellJointOccupancy then f.fuelCellCosts
    else if f.fuelCellTotalPaidAllOccupants <= 0 then 0
    else
      var halfKwUnits := FloorDiv(Max(0, f.fuelCellCapacityHundredthsKw), FUEL_CELL_MIN_HUNDREDTHS_KW);
      var maxAllOccupantCost := halfKwUnits * FUEL_CELL_JOINT_COST_CAP_PER_HALF_KW;
      var allocShare := RoundRatio(maxAllOccupantCost * f.fuelCellCosts, f.fuelCellTotalPaidAllOccupants);
      Min(f.fuelCellCosts, allocShare)
  }

  // irs-5695-face-2025::sec::face-part-i::b02 (line 9)
  function Clause_25D_Line9_FuelCellTentativeCredit(f: Facts): Dollars {
    Credit30Pct(Clause_25D_Line8_FuelCellQualifiedCosts(f))
  }

  // usc-26-2025::sec::s25d::b (1) vs irs-5695-face-2025::sec::face-part-i::b02 (line 10)
  function FuelCellCapacityCapAmount(capHundredthsKw: int, reading: FuelCellCapReading): Dollars {
    if capHundredthsKw < FUEL_CELL_MIN_HUNDREDTHS_KW then 0
    else match reading
      case ContinuousFormLine10 =>
        RoundRatio(capHundredthsKw * FUEL_CELL_CAP_PER_FULL_KW, 100)
      case DiscreteHalfKwStatute =>
        FloorDiv(capHundredthsKw, FUEL_CELL_MIN_HUNDREDTHS_KW) * FUEL_CELL_CAP_PER_HALF_KW
  }

  // irs-5695-face-2025::sec::face-part-i::b02 (line 10)
  function Clause_25D_Line10_FuelCellCapacityCap(f: Facts, p: Policy): Dollars {
    if !f.fuelCellOnUsMainHome then 0
    else FuelCellCapacityCapAmount(f.fuelCellCapacityHundredthsKw, p.fuelCellCapReading)
  }

  // irs-5695-face-2025::sec::face-part-i::b02 (line 11)
  function Clause_25D_Line11_FuelCellAllowedCredit(f: Facts, p: Policy): Dollars {
    Min(Clause_25D_Line9_FuelCellTentativeCredit(f), Clause_25D_Line10_FuelCellCapacityCap(f, p))
  }

  // usc-26-2025::sec::s25d::c; irs-5695-face-2025::sec::face-part-i::b02 (line 12)
  function Clause_25D_Line12_PriorYearCarryforward(f: Facts): Dollars {
    f.priorYear25DCarryforward
  }

  // irs-5695-face-2025::sec::face-part-i::b02 (line 13)
  function Clause_25D_Line13_TentativeCredit(f: Facts, p: Policy): Dollars {
    Clause_25D_Line6b_NonFuelCellCredit(f) +
    Clause_25D_Line11_FuelCellAllowedCredit(f, p) +
    Clause_25D_Line12_PriorYearCarryforward(f)
  }

  // irs-5695-inst-2025::sec::residential-clean-energy-credit-limit::b01;b02 (worksheet line 2)
  // NOTE: Line 32 (§ 25C allowed credit) is subtracted from Form 1040 line 18 BEFORE § 25D.
  function Clause_25D_Line14_PriorCredits(f: Facts, p: Policy): Dollars {
    Clause_25C_Line31_PriorCredits(f) +
    Clause_25C_Line32_AllowedCredit(f, p) +
    f.sch3Line6m_PrevOwnedCleanVeh +
    f.sch3Line6f_CleanVehicle +
    f.childTaxCreditOrWkshtB14 +
    f.sch3Line6g_MortgageInterest +
    f.sch3Line6c_Adoption +
    f.sch3Line6h_DcHomebuyer
  }

  // usc-26-2025::sec::s25d::c;
  // irs-5695-inst-2025::sec::residential-clean-energy-credit-limit::b01;b02 (line 14)
  function Clause_25D_Line14_TaxLiabilityLimit(f: Facts, p: Policy): Dollars {
    Pos(f.form1040Line18 - Clause_25D_Line14_PriorCredits(f, p))
  }

  // irs-5695-face-2025::sec::face-part-i::b02 (line 15)
  function Clause_25D_Line15_AllowedCredit(f: Facts, p: Policy): Dollars {
    Min(Clause_25D_Line13_TentativeCredit(f, p), Clause_25D_Line14_TaxLiabilityLimit(f, p))
  }

  // usc-26-2025::sec::s25d::c; irs-5695-face-2025::sec::face-part-i::b02 (line 16)
  function Clause_25D_Line16_CarryforwardTo2026(f: Facts, p: Policy): Dollars {
    Pos(Clause_25D_Line13_TentativeCredit(f, p) - Clause_25D_Line15_AllowedCredit(f, p))
  }

  // ---------------------------------------------------------------------------
  // Expected Snapshot, Declarative Specification & Sound Runtime Checker
  // ---------------------------------------------------------------------------

  function ComputeExpectedReturn(f: Facts, p: Policy): ReturnSnapshot {
    ReturnSnapshot(
      line6a_NonFuelCellCosts := Clause_25D_Line6a_NonFuelCellCosts(f),
      line6b_NonFuelCellCredit := Clause_25D_Line6b_NonFuelCellCredit(f),
      line8_FuelCellQualifiedCosts := Clause_25D_Line8_FuelCellQualifiedCosts(f),
      line9_FuelCellTentativeCredit := Clause_25D_Line9_FuelCellTentativeCredit(f),
      line10_FuelCellCapacityCap := Clause_25D_Line10_FuelCellCapacityCap(f, p),
      line11_FuelCellAllowedCredit := Clause_25D_Line11_FuelCellAllowedCredit(f, p),
      line12_PriorYearCarryforward := Clause_25D_Line12_PriorYearCarryforward(f),
      line13_Tentative25DCredit := Clause_25D_Line13_TentativeCredit(f, p),
      line14_TaxLiabilityLimit25D := Clause_25D_Line14_TaxLiabilityLimit(f, p),
      line15_Credit25DAllowed := Clause_25D_Line15_AllowedCredit(f, p),
      line16_Carryforward25DTo2026 := Clause_25D_Line16_CarryforwardTo2026(f, p),
      line18b_InsulationCredit := Clause_25C_Line18b_InsulationCredit(f),
      line19h_DoorsCredit := Clause_25C_Line19h_DoorsCredit(f),
      line20d_WindowsCredit := Clause_25C_Line20d_WindowsCredit(f),
      line22d_CentralAcCredit := Clause_25C_Line22d_CentralAcCredit(f, p),
      line23d_WaterHeaterCredit := Clause_25C_Line23d_WaterHeaterCredit(f, p),
      line24d_FurnaceBoilerCredit := Clause_25C_Line24d_FurnaceBoilerCredit(f, p),
      line25e_PanelEnablingCredit := Clause_25C_Line25e_PanelEnablingCredit(f, p),
      line26c_HomeEnergyAuditCredit := Clause_25C_Line26c_HomeEnergyAuditCredit(f),
      line27_GeneralSubTotal := Clause_25C_Line27_GeneralSubTotal(f, p),
      line28_GeneralCappedCredit := Clause_25C_Line28_GeneralCappedCredit(f, p),
      line29g_HpBiomassCosts := Clause_25C_Line29g_HpBiomassCosts(f),
      line29h_HpBiomassCredit := Clause_25C_Line29h_HpBiomassCredit(f),
      line30_Tentative25CCredit := Clause_25C_Line30_TentativeCredit(f, p),
      line31_TaxLiabilityLimit25C := Clause_25C_Line31_TaxLiabilityLimit(f),
      line32_Credit25CAllowed := Clause_25C_Line32_AllowedCredit(f, p)
    )
  }

  predicate ReturnObeys_IRC_025C_025D_WithPolicy(f: Facts, r: ReturnSnapshot, p: Policy) {
    FactsValid(f) &&
    r == ComputeExpectedReturn(f, p)
  }

  predicate ReturnObeys_IRC_025C_025D(f: Facts, r: ReturnSnapshot) {
    ReturnObeys_IRC_025C_025D_WithPolicy(f, r, DEFAULT_POLICY)
  }

  function CheckEq(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function CheckCond(
    ok: bool,
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if ok then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function CheckPartIFactsValid(f: Facts): seq<ClauseViolation> {
    CheckCond(f.solarElectricCosts >= 0, "IRC 25D", "s25d::a", "Line 1 solar electric cost must be non-negative", 0, f.solarElectricCosts) +
    CheckCond(f.solarWaterCosts >= 0, "IRC 25D", "s25d::a", "Line 2 solar water cost must be non-negative", 0, f.solarWaterCosts) +
    CheckCond(f.smallWindCosts >= 0, "IRC 25D", "s25d::a", "Line 3 small wind cost must be non-negative", 0, f.smallWindCosts) +
    CheckCond(f.geothermalCosts >= 0, "IRC 25D", "s25d::a", "Line 4 geothermal cost must be non-negative", 0, f.geothermalCosts) +
    CheckCond(f.batteryStorageCosts >= 0, "IRC 25D", "s25d::a", "Line 5b battery storage cost must be non-negative", 0, f.batteryStorageCosts) +
    CheckCond(f.fuelCellCosts >= 0, "IRC 25D", "s25d::a", "Line 8 fuel cell cost must be non-negative", 0, f.fuelCellCosts) +
    CheckCond(f.fuelCellCapacityHundredthsKw >= 0, "IRC 25D", "s25d::b", "Line 10 fuel cell capacity must be non-negative", 0, f.fuelCellCapacityHundredthsKw) +
    CheckCond(f.fuelCellTotalPaidAllOccupants >= 0, "IRC 25D", "inst::b05", "Joint occupancy total paid must be non-negative", 0, f.fuelCellTotalPaidAllOccupants) +
    CheckCond(!f.fuelCellJointOccupancy || f.fuelCellTotalPaidAllOccupants >= f.fuelCellCosts, "IRC 25D", "inst::b05", "Joint occupancy total paid must be >= taxpayer paid", f.fuelCellCosts, f.fuelCellTotalPaidAllOccupants) +
    CheckCond(f.priorYear25DCarryforward >= 0, "IRC 25D", "s25d::c", "Line 12 prior-year carryforward must be non-negative", 0, f.priorYear25DCarryforward) +
    CheckCond(f.form1040Line18 >= 0, "IRC 25D", "inst::rce-limit", "Form 1040 line 18 must be non-negative", 0, f.form1040Line18) +
    CheckCond(f.sch3Line6l_Form8978 >= 0, "IRC 25C/25D", "inst::limit-wksht", "Schedule 3 line 6l must be non-negative", 0, f.sch3Line6l_Form8978) +
    CheckCond(f.sch3Line1_ForeignTax >= 0, "IRC 25C/25D", "inst::limit-wksht", "Schedule 3 line 1 must be non-negative", 0, f.sch3Line1_ForeignTax) +
    CheckCond(f.sch3Line2_DependentCare >= 0, "IRC 25C/25D", "inst::limit-wksht", "Schedule 3 line 2 must be non-negative", 0, f.sch3Line2_DependentCare) +
    CheckCond(f.sch3Line6d_ElderlyDisabled >= 0, "IRC 25C/25D", "inst::limit-wksht", "Schedule 3 line 6d must be non-negative", 0, f.sch3Line6d_ElderlyDisabled) +
    CheckCond(f.sch3Line3_Education >= 0, "IRC 25C/25D", "inst::limit-wksht", "Schedule 3 line 3 must be non-negative", 0, f.sch3Line3_Education) +
    CheckCond(f.sch3Line4_Savers >= 0, "IRC 25C/25D", "inst::limit-wksht", "Schedule 3 line 4 must be non-negative", 0, f.sch3Line4_Savers) +
    CheckCond(f.sch3Line6m_PrevOwnedCleanVeh >= 0, "IRC 25D", "inst::rce-limit", "Schedule 3 line 6m must be non-negative", 0, f.sch3Line6m_PrevOwnedCleanVeh) +
    CheckCond(f.sch3Line6f_CleanVehicle >= 0, "IRC 25D", "inst::rce-limit", "Schedule 3 line 6f must be non-negative", 0, f.sch3Line6f_CleanVehicle) +
    CheckCond(f.childTaxCreditOrWkshtB14 >= 0, "IRC 25D", "inst::rce-limit", "Form 1040 line 19 / Sch 8812 Wksht B line 14 must be non-negative", 0, f.childTaxCreditOrWkshtB14) +
    CheckCond(f.sch3Line6g_MortgageInterest >= 0, "IRC 25D", "inst::rce-limit", "Schedule 3 line 6g must be non-negative", 0, f.sch3Line6g_MortgageInterest) +
    CheckCond(f.sch3Line6c_Adoption >= 0, "IRC 25D", "inst::rce-limit", "Schedule 3 line 6c must be non-negative", 0, f.sch3Line6c_Adoption) +
    CheckCond(f.sch3Line6h_DcHomebuyer >= 0, "IRC 25D", "inst::rce-limit", "Schedule 3 line 6h must be non-negative", 0, f.sch3Line6h_DcHomebuyer)
  }

  function CheckPartIIFactsValid(f: Facts): seq<ClauseViolation> {
    CheckCond(f.insulationCosts >= 0, "IRC 25C", "s25c::a", "Line 18a insulation cost must be non-negative", 0, f.insulationCosts) +
    CheckCond(AllNonNeg(f.doorCosts), "IRC 25C", "s25c::b-4", "Line 19 door costs must be non-negative", 0, -1) +
    CheckCond(f.windowSkylightCosts >= 0, "IRC 25C", "s25c::b-3", "Line 20c window/skylight cost must be non-negative", 0, f.windowSkylightCosts) +
    CheckCond(AllNonNeg(f.centralAcItems), "IRC 25C", "s25c::b-2", "Line 22 central AC costs must be non-negative", 0, -1) +
    CheckCond(AllNonNeg(f.gasWaterHeaterItems), "IRC 25C", "s25c::b-2", "Line 23 water heater costs must be non-negative", 0, -1) +
    CheckCond(AllNonNeg(f.gasFurnaceBoilerItems), "IRC 25C", "s25c::b-2", "Line 24 furnace/boiler costs must be non-negative", 0, -1) +
    CheckCond(AllNonNeg(f.panelEnablingItems), "IRC 25C", "s25c::b-2", "Line 25c enabling property costs must be non-negative", 0, -1) +
    CheckCond(f.homeEnergyAuditCosts >= 0, "IRC 25C", "s25c::b-6", "Line 26b home energy audit cost must be non-negative", 0, f.homeEnergyAuditCosts) +
    CheckCond(f.heatPumpCosts >= 0, "IRC 25C", "s25c::b-5", "Line 29a-b heat pump cost must be non-negative", 0, f.heatPumpCosts) +
    CheckCond(f.heatPumpWaterHeaterCosts >= 0, "IRC 25C", "s25c::b-5", "Line 29c-d heat pump water heater cost must be non-negative", 0, f.heatPumpWaterHeaterCosts) +
    CheckCond(f.biomassStoveBoilerCosts >= 0, "IRC 25C", "s25c::b-5", "Line 29e-f biomass stove/boiler cost must be non-negative", 0, f.biomassStoveBoilerCosts)
  }

  function CheckFactsValid(f: Facts): seq<ClauseViolation> {
    CheckPartIFactsValid(f) + CheckPartIIFactsValid(f)
  }

  function CheckPartI(e: ReturnSnapshot, r: ReturnSnapshot): seq<ClauseViolation> {
    CheckEq("IRC 25D", "5695-L6a", "Line 6a non-fuel-cell qualified costs mismatch", e.line6a_NonFuelCellCosts, r.line6a_NonFuelCellCosts) +
    CheckEq("IRC 25D", "5695-L6b", "Line 6b 30% non-fuel-cell credit mismatch", e.line6b_NonFuelCellCredit, r.line6b_NonFuelCellCredit) +
    CheckEq("IRC 25D", "5695-L8", "Line 8 fuel cell qualified costs mismatch", e.line8_FuelCellQualifiedCosts, r.line8_FuelCellQualifiedCosts) +
    CheckEq("IRC 25D", "5695-L9", "Line 9 fuel cell 30% tentative credit mismatch", e.line9_FuelCellTentativeCredit, r.line9_FuelCellTentativeCredit) +
    CheckEq("IRC 25D", "5695-L10", "Line 10 fuel cell capacity cap mismatch", e.line10_FuelCellCapacityCap, r.line10_FuelCellCapacityCap) +
    CheckEq("IRC 25D", "5695-L11", "Line 11 fuel cell allowed credit mismatch", e.line11_FuelCellAllowedCredit, r.line11_FuelCellAllowedCredit) +
    CheckEq("IRC 25D", "5695-L12", "Line 12 prior-year § 25D carryforward mismatch", e.line12_PriorYearCarryforward, r.line12_PriorYearCarryforward) +
    CheckEq("IRC 25D", "5695-L13", "Line 13 tentative § 25D credit mismatch", e.line13_Tentative25DCredit, r.line13_Tentative25DCredit) +
    CheckEq("IRC 25D", "5695-L14", "Line 14 § 25D tax liability limit mismatch", e.line14_TaxLiabilityLimit25D, r.line14_TaxLiabilityLimit25D) +
    CheckEq("IRC 25D", "5695-L15", "Line 15 allowed § 25D credit mismatch", e.line15_Credit25DAllowed, r.line15_Credit25DAllowed) +
    CheckEq("IRC 25D", "5695-L16", "Line 16 § 25D carryforward to 2026 mismatch", e.line16_Carryforward25DTo2026, r.line16_Carryforward25DTo2026)
  }

  function CheckPartII(e: ReturnSnapshot, r: ReturnSnapshot): seq<ClauseViolation> {
    CheckEq("IRC 25C", "5695-L18b", "Line 18b insulation credit mismatch", e.line18b_InsulationCredit, r.line18b_InsulationCredit) +
    CheckEq("IRC 25C", "5695-L19h", "Line 19h exterior doors credit mismatch", e.line19h_DoorsCredit, r.line19h_DoorsCredit) +
    CheckEq("IRC 25C", "5695-L20d", "Line 20d windows/skylights credit mismatch", e.line20d_WindowsCredit, r.line20d_WindowsCredit) +
    CheckEq("IRC 25C", "5695-L22d", "Line 22d central AC credit mismatch", e.line22d_CentralAcCredit, r.line22d_CentralAcCredit) +
    CheckEq("IRC 25C", "5695-L23d", "Line 23d water heater credit mismatch", e.line23d_WaterHeaterCredit, r.line23d_WaterHeaterCredit) +
    CheckEq("IRC 25C", "5695-L24d", "Line 24d furnace/boiler credit mismatch", e.line24d_FurnaceBoilerCredit, r.line24d_FurnaceBoilerCredit) +
    CheckEq("IRC 25C", "5695-L25e", "Line 25e enabling electrical property credit mismatch", e.line25e_PanelEnablingCredit, r.line25e_PanelEnablingCredit) +
    CheckEq("IRC 25C", "5695-L26c", "Line 26c home energy audit credit mismatch", e.line26c_HomeEnergyAuditCredit, r.line26c_HomeEnergyAuditCredit) +
    CheckEq("IRC 25C", "5695-L27", "Line 27 general subtotal mismatch", e.line27_GeneralSubTotal, r.line27_GeneralSubTotal) +
    CheckEq("IRC 25C", "5695-L28", "Line 28 general capped credit ($1,200 cap) mismatch", e.line28_GeneralCappedCredit, r.line28_GeneralCappedCredit) +
    CheckEq("IRC 25C", "5695-L29g", "Line 29g heat pump/biomass costs mismatch", e.line29g_HpBiomassCosts, r.line29g_HpBiomassCosts) +
    CheckEq("IRC 25C", "5695-L29h", "Line 29h heat pump/biomass credit ($2,000 cap) mismatch", e.line29h_HpBiomassCredit, r.line29h_HpBiomassCredit) +
    CheckEq("IRC 25C", "5695-L30", "Line 30 tentative § 25C credit mismatch", e.line30_Tentative25CCredit, r.line30_Tentative25CCredit) +
    CheckEq("IRC 25C", "5695-L31", "Line 31 § 25C tax liability limit mismatch", e.line31_TaxLiabilityLimit25C, r.line31_TaxLiabilityLimit25C) +
    CheckEq("IRC 25C", "5695-L32", "Line 32 allowed § 25C credit mismatch", e.line32_Credit25CAllowed, r.line32_Credit25CAllowed)
  }

  function Check_IRC_025C_025D_WithPolicy(
    f: Facts,
    r: ReturnSnapshot,
    p: Policy
  ): seq<ClauseViolation>
    ensures |Check_IRC_025C_025D_WithPolicy(f, r, p)| == 0 ==> ReturnObeys_IRC_025C_025D_WithPolicy(f, r, p)
  {
    var e := ComputeExpectedReturn(f, p);
    CheckFactsValid(f) + CheckPartI(e, r) + CheckPartII(e, r)
  }

  function Check_IRC_025C_025D(
    f: Facts,
    r: ReturnSnapshot
  ): seq<ClauseViolation>
    ensures |Check_IRC_025C_025D(f, r)| == 0 ==> ReturnObeys_IRC_025C_025D(f, r)
  {
    Check_IRC_025C_025D_WithPolicy(f, r, DEFAULT_POLICY)
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_25C_SecA_Eligible", [
        IrsSourceIds.USC_s25c__c_1,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_25C_Line18b_InsulationCredit", [
        IrsSourceIds.USC_s25c__a,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b02
      ]),
      ClauseCitation("Clause_25C_Line19h_DoorsCredit", [
        IrsSourceIds.USC_s25c__b_4,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b03
      ]),
      ClauseCitation("Clause_25C_Line20d_WindowsCredit", [
        IrsSourceIds.USC_s25c__b_3,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b03
      ]),
      ClauseCitation("Clause_25C_SecB_Eligible", [
        IrsSourceIds.USC_s25c__d_1,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b04
      ]),
      ClauseCitation("Clause_25C_EnergyPropCategoryCredit", [
        IrsSourceIds.USC_s25c__b_2,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b04,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b05
      ]),
      ClauseCitation("Clause_25C_Line22d_CentralAcCredit", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b04
      ]),
      ClauseCitation("Clause_25C_Line23d_WaterHeaterCredit", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b05
      ]),
      ClauseCitation("Clause_25C_Line24d_FurnaceBoilerCredit", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b05
      ]),
      ClauseCitation("Clause_25C_Line25e_PanelEnablingCredit", [
        IrsSourceIds.USC_s25c__d_2_D,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b05
      ]),
      ClauseCitation("Clause_25C_Line26c_HomeEnergyAuditCredit", [
        IrsSourceIds.USC_s25c__b_6,
        IrsSourceIds.USC_s25c__e,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b07
      ]),
      ClauseCitation("Clause_25C_Line27_GeneralSubTotal", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b07
      ]),
      ClauseCitation("Clause_25C_Line28_GeneralCappedCredit", [
        IrsSourceIds.USC_s25c__b_1,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b07
      ]),
      ClauseCitation("Clause_25C_Line29g_HpBiomassCosts", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b07,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b08
      ]),
      ClauseCitation("Clause_25C_Line29h_HpBiomassCredit", [
        IrsSourceIds.USC_s25c__b_5,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b08
      ]),
      ClauseCitation("Clause_25C_Line30_TentativeCredit", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b08
      ]),
      ClauseCitation("Clause_25C_Line31_PriorCredits", [
        IrsSourceIds.CORPUS_irs_5695_inst_2025__energy_efficient_home_improvement_credit_limit__b01
      ]),
      ClauseCitation("Clause_25C_Line31_TaxLiabilityLimit", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b08,
        IrsSourceIds.CORPUS_irs_5695_inst_2025__energy_efficient_home_improvement_credit_limit__b01
      ]),
      ClauseCitation("Clause_25C_Line32_AllowedCredit", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_ii__b08
      ]),
      ClauseCitation("Clause_25D_Line2_SolarWaterCosts", [
        IrsSourceIds.USC_s25d__b,
        IrsSourceIds.USC_s25d__d_1
      ]),
      ClauseCitation("Clause_25D_Line5b_BatteryCosts", [
        IrsSourceIds.USC_s25d__d_6,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_25D_Line6a_NonFuelCellCosts", [
        IrsSourceIds.USC_s25d__a,
        IrsSourceIds.USC_s25d__d_2,
        IrsSourceIds.USC_s25d__d_4,
        IrsSourceIds.USC_s25d__d_5,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_25D_Line6b_NonFuelCellCredit", [
        IrsSourceIds.USC_s25d__g,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_25D_Line8_FuelCellQualifiedCosts", [
        IrsSourceIds.USC_s25d__d_3,
        IrsSourceIds.USC_s25d__e_4,
        IrsSourceIds.USC_s25d__e_4_A,
        IrsSourceIds.USC_s25d__e_4_B,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_5695_inst_2025__residential_clean_energy_credit__b05
      ]),
      ClauseCitation("Clause_25D_Line9_FuelCellTentativeCredit", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_25D_Line10_FuelCellCapacityCap", [
        IrsSourceIds.USC_s25d__b,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_25D_Line11_FuelCellAllowedCredit", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_25D_Line12_PriorYearCarryforward", [
        IrsSourceIds.USC_s25d__c,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_25D_Line13_TentativeCredit", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_25D_Line14_PriorCredits", [
        IrsSourceIds.CORPUS_irs_5695_inst_2025__residential_clean_energy_credit_limit__b01,
        IrsSourceIds.CORPUS_irs_5695_inst_2025__residential_clean_energy_credit_limit__b02
      ]),
      ClauseCitation("Clause_25D_Line14_TaxLiabilityLimit", [
        IrsSourceIds.USC_s25d__c,
        IrsSourceIds.CORPUS_irs_5695_inst_2025__residential_clean_energy_credit_limit__b01,
        IrsSourceIds.CORPUS_irs_5695_inst_2025__residential_clean_energy_credit_limit__b02
      ]),
      ClauseCitation("Clause_25D_Line15_AllowedCredit", [
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_25D_Line16_CarryforwardTo2026", [
        IrsSourceIds.USC_s25d__c,
        IrsSourceIds.CORPUS_irs_5695_face_2025__face_part_i__b02
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_025C_025D_ResidentialEnergy",
      coveredSections := [IrsSourceIds.SEC_USC_s25c, IrsSourceIds.SEC_USC_s25d],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s25c__c, "Qualified energy efficiency improvements heading; product eligibility is verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__c_2, "IECC/Energy Star technical component criteria are verified upstream before entering cost facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__c_3, "Building envelope component taxonomy (insulation, windows, doors) is mapped to Facts cost lines upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__c_4, "Manufactured home HUD-code inclusion is reflected in upstream dwelling-unit eligibility flags."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__d, "Residential energy property expenditures heading with no standalone numeric obligation."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__d_2, "Qualified energy property technical list heading; equipment qualification is determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__d_2_A, "CEE highest-efficiency tier technical criteria for heat pumps/AC/water heaters/furnaces are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__d_2_B, "Biomass stove/boiler 75% thermal efficiency criterion is verified upstream before entering biomassStoveBoilerCosts."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__d_2_C, "Oil furnace/boiler Energy Star and biodiesel blend criteria are verified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__d_3, "Eligible biodiesel/renewable diesel fuel definitions are technical upstream qualification criteria."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__f, "Special rules (subsidized financing, joint occupancy, coop/condo, 80% nonbusiness use) are adjusted upstream in Facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__g, "Property tax-basis reduction by allowed § 25C credit affects future disposition basis, not Form 5695."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__h_1, "Qualified manufacturer PIN (QMID) reporting requirement for 2025 specified property is a compliance check."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__h_2, "Qualified product identification number definition supports upstream QMID compliance validation."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__h_3, "Qualified manufacturer registration agreement is an IRS administrative requirement on manufacturers."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__h_4, "Specified property definition for PIN reporting supports upstream QMID compliance validation."),
        OutOfScopeBlock(IrsSourceIds.USC_s25c__i, "Termination applies to property placed in service after Dec 31, 2025; TY 2025 property remains eligible."),
        OutOfScopeBlock(IrsSourceIds.USC_s25d__d, "Section 25D definitions heading with no standalone numeric obligation."),
        OutOfScopeBlock(IrsSourceIds.USC_s25d__e, "Section 25D special rules heading with no standalone numeric obligation."),
        OutOfScopeBlock(IrsSourceIds.USC_s25d__e_1, "Inclusion of allocable onsite preparation, assembly, and installation labor is reflected in upstream cost inputs."),
        OutOfScopeBlock(IrsSourceIds.USC_s25d__e_2, "Exclusion of structural roof components (except solar roofing tiles) is applied upstream in solarElectricCosts."),
        OutOfScopeBlock(IrsSourceIds.USC_s25d__e_3, "Exclusion of swimming pools and hot tubs used as energy storage is applied upstream in cost inputs."),
        OutOfScopeBlock(IrsSourceIds.USC_s25d__e_5, "Tenant-stockholder cooperative housing allocation is applied upstream when computing taxpayer expenditures."),
        OutOfScopeBlock(IrsSourceIds.USC_s25d__e_6, "Condominium management association expenditure allocation is applied upstream in Facts costs."),
        OutOfScopeBlock(IrsSourceIds.USC_s25d__e_7, "Allocation when nonbusiness use is less than 80% is applied upstream before entering Facts cost inputs."),
        OutOfScopeBlock(IrsSourceIds.USC_s25d__e_8, "Timing rule (when original installation is completed or new construction occupied) is determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s25d__f, "Property tax-basis reduction by allowed § 25D credit affects future disposition basis, not Form 5695."),
        OutOfScopeBlock(IrsSourceIds.USC_s25d__h, "Termination applies to expenditures made after Dec 31, 2025; TY 2025 expenditures remain eligible.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Lemma Theorems
  // ---------------------------------------------------------------------------

  // 1. § 25C statutory bounds: general <= $1,200, heat pump/biomass <= $2,000,
  //    combined tentative and allowed § 25C credit <= $3,200.
  lemma Lemma_25C_CombinedCapAtMost3200(f: Facts, p: Policy)
    requires FactsValid(f)
    ensures Clause_25C_Line28_GeneralCappedCredit(f, p) <= CAP_25C_GENERAL
    ensures Clause_25C_Line29h_HpBiomassCredit(f) <= CAP_25C_HP_BIOMASS
    ensures Clause_25C_Line30_TentativeCredit(f, p) <= CAP_25C_COMBINED_MAX
    ensures Clause_25C_Line32_AllowedCredit(f, p) <= CAP_25C_COMBINED_MAX
  {}

  // 2. § 25D conservation law: allowed credit (line 15) + carryforward (line 16)
  //    == tentative total (line 13).
  lemma Lemma_25D_Conservation(f: Facts, p: Policy)
    requires FactsValid(f)
    ensures Clause_25D_Line15_AllowedCredit(f, p) +
            Clause_25D_Line16_CarryforwardTo2026(f, p) ==
            Clause_25D_Line13_TentativeCredit(f, p)
  {
    Lemma_AllCreditsAndCarryforwardNonNeg(f, p);
  }

  // 3. Non-negativity across all Part I and Part II computed values.
  lemma Lemma_AllCreditsAndCarryforwardNonNeg(f: Facts, p: Policy)
    requires FactsValid(f)
    ensures Clause_25C_Line18b_InsulationCredit(f) >= 0
    ensures Clause_25C_Line19h_DoorsCredit(f) >= 0
    ensures Clause_25C_Line20d_WindowsCredit(f) >= 0
    ensures Clause_25C_Line22d_CentralAcCredit(f, p) >= 0
    ensures Clause_25C_Line23d_WaterHeaterCredit(f, p) >= 0
    ensures Clause_25C_Line24d_FurnaceBoilerCredit(f, p) >= 0
    ensures Clause_25C_Line25e_PanelEnablingCredit(f, p) >= 0
    ensures Clause_25C_Line26c_HomeEnergyAuditCredit(f) >= 0
    ensures Clause_25C_Line27_GeneralSubTotal(f, p) >= 0
    ensures Clause_25C_Line28_GeneralCappedCredit(f, p) >= 0
    ensures Clause_25C_Line29g_HpBiomassCosts(f) >= 0
    ensures Clause_25C_Line29h_HpBiomassCredit(f) >= 0
    ensures Clause_25C_Line30_TentativeCredit(f, p) >= 0
    ensures Clause_25C_Line31_TaxLiabilityLimit(f) >= 0
    ensures Clause_25C_Line32_AllowedCredit(f, p) >= 0
    ensures Clause_25D_Line6a_NonFuelCellCosts(f) >= 0
    ensures Clause_25D_Line6b_NonFuelCellCredit(f) >= 0
    ensures Clause_25D_Line8_FuelCellQualifiedCosts(f) >= 0
    ensures Clause_25D_Line9_FuelCellTentativeCredit(f) >= 0
    ensures Clause_25D_Line10_FuelCellCapacityCap(f, p) >= 0
    ensures Clause_25D_Line11_FuelCellAllowedCredit(f, p) >= 0
    ensures Clause_25D_Line12_PriorYearCarryforward(f) >= 0
    ensures Clause_25D_Line13_TentativeCredit(f, p) >= 0
    ensures Clause_25D_Line14_TaxLiabilityLimit(f, p) >= 0
    ensures Clause_25D_Line15_AllowedCredit(f, p) >= 0
    ensures Clause_25D_Line16_CarryforwardTo2026(f, p) >= 0
  {
    RoundRatioNonNeg(f.insulationCosts * CREDIT_RATE_NUM, CREDIT_RATE_DEN);
    SumPerItemCapped30PctNonNeg(f.doorCosts, CAP_25C_DOOR_EACH);
    RoundRatioNonNeg(f.windowSkylightCosts * CREDIT_RATE_NUM, CREDIT_RATE_DEN);
    SumSeqNonNeg(f.centralAcItems);
    SumSeqNonNeg(f.gasWaterHeaterItems);
    SumSeqNonNeg(f.gasFurnaceBoilerItems);
    SumSeqNonNeg(f.panelEnablingItems);
    RoundRatioNonNeg(SumSeq(f.centralAcItems) * CREDIT_RATE_NUM, CREDIT_RATE_DEN);
    RoundRatioNonNeg(SumSeq(f.gasWaterHeaterItems) * CREDIT_RATE_NUM, CREDIT_RATE_DEN);
    RoundRatioNonNeg(SumSeq(f.gasFurnaceBoilerItems) * CREDIT_RATE_NUM, CREDIT_RATE_DEN);
    RoundRatioNonNeg(SumSeq(f.panelEnablingItems) * CREDIT_RATE_NUM, CREDIT_RATE_DEN);
    SumPerItemCapped30PctNonNeg(f.centralAcItems, CAP_25C_ENERGY_PROP);
    SumPerItemCapped30PctNonNeg(f.gasWaterHeaterItems, CAP_25C_ENERGY_PROP);
    SumPerItemCapped30PctNonNeg(f.gasFurnaceBoilerItems, CAP_25C_ENERGY_PROP);
    SumPerItemCapped30PctNonNeg(f.panelEnablingItems, CAP_25C_ENERGY_PROP);
    RoundRatioNonNeg(f.homeEnergyAuditCosts * CREDIT_RATE_NUM, CREDIT_RATE_DEN);
    RoundRatioNonNeg(Clause_25C_Line29g_HpBiomassCosts(f) * CREDIT_RATE_NUM, CREDIT_RATE_DEN);
    RoundRatioNonNeg(Clause_25D_Line6a_NonFuelCellCosts(f) * CREDIT_RATE_NUM, CREDIT_RATE_DEN);
    if f.fuelCellOnUsMainHome && f.fuelCellJointOccupancy && f.fuelCellTotalPaidAllOccupants > 0 {
      var halfKw := FloorDiv(Max(0, f.fuelCellCapacityHundredthsKw), FUEL_CELL_MIN_HUNDREDTHS_KW);
      var maxCost := halfKw * FUEL_CELL_JOINT_COST_CAP_PER_HALF_KW;
      assert maxCost >= 0;
      RoundRatioNonNeg(maxCost * f.fuelCellCosts, f.fuelCellTotalPaidAllOccupants);
    }
    RoundRatioNonNeg(Clause_25D_Line8_FuelCellQualifiedCosts(f) * CREDIT_RATE_NUM, CREDIT_RATE_DEN);
    if f.fuelCellOnUsMainHome && f.fuelCellCapacityHundredthsKw >= FUEL_CELL_MIN_HUNDREDTHS_KW {
      RoundRatioNonNeg(f.fuelCellCapacityHundredthsKw * FUEL_CELL_CAP_PER_FULL_KW, 100);
    }
  }

  // 4. Uniqueness (no loophole): at most one ReturnSnapshot satisfies the statute
  //    for any given Facts and Policy.
  lemma Lemma_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ReturnObeys_IRC_025C_025D_WithPolicy(f, r1, p)
    requires ReturnObeys_IRC_025C_025D_WithPolicy(f, r2, p)
    ensures r1 == r2
  {}

  // 5. Soundness and completeness of the runtime checker (iff).
  lemma Lemma_CheckerSoundAndComplete(f: Facts, r: ReturnSnapshot, p: Policy)
    ensures |Check_IRC_025C_025D_WithPolicy(f, r, p)| == 0 <==>
            ReturnObeys_IRC_025C_025D_WithPolicy(f, r, p)
  {}

  // 6. Conflict 25C-B2-CATEGORY-VS-ITEM: divergence witness at two $2,000 items.
  lemma Lemma_25C_EnergyPropConflictDivergesAtTwoUnits()
    ensures Clause_25C_EnergyPropCategoryCredit([2000, 2000], PerCategoryForm5695) == 600
    ensures Clause_25C_EnergyPropCategoryCredit([2000, 2000], PerItemStatute) == 1200
    ensures Clause_25C_EnergyPropCategoryCredit([2000, 2000], PerCategoryForm5695) !=
            Clause_25C_EnergyPropCategoryCredit([2000, 2000], PerItemStatute)
  {
    assert [2000, 2000][1..] == [2000];
    assert [2000][1..] == [];
  }

  // 7. Conflict 25C-B2-CATEGORY-VS-ITEM: exact boundary proof — both readings
  //    agree identically whenever at most 1 item is installed in the category.
  lemma Lemma_25C_EnergyPropConflictAgreesSingleOrZero(items: seq<Dollars>)
    requires |items| <= 1
    ensures Clause_25C_EnergyPropCategoryCredit(items, PerCategoryForm5695) ==
            Clause_25C_EnergyPropCategoryCredit(items, PerItemStatute)
  {
    if |items| == 0 {
      assert items == [];
    } else {
      assert items == [items[0]];
      assert items[1..] == [];
      SumPerItemCapped30PctSingle(items[0], CAP_25C_ENERGY_PROP);
    }
  }

  // 8. Conflict 25D-FUELCELL-CAP: divergence witness at 1.25 kW (125 hundredths).
  lemma Lemma_25D_FuelCellConflictDivergesAt125Hundredths()
    ensures FuelCellCapacityCapAmount(125, ContinuousFormLine10) == 1250
    ensures FuelCellCapacityCapAmount(125, DiscreteHalfKwStatute) == 1000
    ensures FuelCellCapacityCapAmount(125, ContinuousFormLine10) !=
            FuelCellCapacityCapAmount(125, DiscreteHalfKwStatute)
  {}

  // 9. Conflict 25D-FUELCELL-CAP: exact boundary proof — both readings agree
  //    whenever capacity < 0.5 kW or is an exact multiple of 0.5 kW.
  lemma Lemma_25D_FuelCellConflictAgreesAtBoundary(capHundredthsKw: int)
    requires capHundredthsKw >= 0
    requires capHundredthsKw < FUEL_CELL_MIN_HUNDREDTHS_KW ||
             capHundredthsKw % FUEL_CELL_MIN_HUNDREDTHS_KW == 0
    ensures FuelCellCapacityCapAmount(capHundredthsKw, ContinuousFormLine10) ==
            FuelCellCapacityCapAmount(capHundredthsKw, DiscreteHalfKwStatute)
  {
    if capHundredthsKw >= FUEL_CELL_MIN_HUNDREDTHS_KW {
      var q := capHundredthsKw / 50;
      assert capHundredthsKw == 50 * q;
      assert (2 * (50 * q * 1000) + 100) / 200 == 500 * q;
    }
  }

  // 10. Form 5695 line 19 door-cap equivalence (ignoring $1 half-up rounding):
  //     for any sorted pair of top doors d0 >= d1 >= 0 and non-negative remaining
  //     costs `rest`, capping only d0 at $250 then capping total at $500 yields
  //     the exact same result as capping every door at $250 when d1 hits the cap
  //     (>= 834) or does not hit the cap (and all doors in rest are < 834).
  lemma Lemma_25C_DoorsLine19CapStructure(d0: Dollars, d1: Dollars, restCredit: Dollars)
    requires d0 >= d1 >= 0 && restCredit >= 0
    ensures d1 >= 834 ==>
            Min(Min(Credit30Pct(d0), 250) + Min(Credit30Pct(d1), 250) + restCredit, 500) == 500
    ensures d1 >= 834 ==>
            Min(Min(Credit30Pct(d0), 250) + Credit30Pct(d1) + restCredit, 500) == 500
  {
    if d1 >= 834 {
      RoundRatioMonotone(834 * 30, d1 * 30, 100);
      RoundRatioMonotone(834 * 30, d0 * 30, 100);
      assert Credit30Pct(834) == 250;
      assert Credit30Pct(d0) >= 250 && Credit30Pct(d1) >= 250;
    }
  }

  // 11. Eligibility gate theorems (§ 25D battery >= 3 kWh, § 25C Section A & B).
  lemma Lemma_EligibilityGates(f: Facts, p: Policy)
    ensures !f.batteryAtLeast3kWh ==> Clause_25D_Line5b_BatteryCosts(f) == 0
    ensures !f.solarWaterCertified ==> Clause_25D_Line2_SolarWaterCosts(f) == 0
    ensures !f.fuelCellOnUsMainHome ==>
            Clause_25D_Line8_FuelCellQualifiedCosts(f) == 0 &&
            Clause_25D_Line11_FuelCellAllowedCredit(f, p) == 0
    ensures !Clause_25C_SecA_Eligible(f) ==>
            Clause_25C_Line18b_InsulationCredit(f) == 0 &&
            Clause_25C_Line19h_DoorsCredit(f) == 0 &&
            Clause_25C_Line20d_WindowsCredit(f) == 0
    ensures !Clause_25C_SecB_Eligible(f) ==>
            Clause_25C_Line22d_CentralAcCredit(f, p) == 0 &&
            Clause_25C_Line23d_WaterHeaterCredit(f, p) == 0 &&
            Clause_25C_Line24d_FurnaceBoilerCredit(f, p) == 0 &&
            Clause_25C_Line25e_PanelEnablingCredit(f, p) == 0 &&
            Clause_25C_Line29h_HpBiomassCredit(f) == 0
    ensures !f.homeEnergyAuditSubstantiated ==>
            Clause_25C_Line26c_HomeEnergyAuditCredit(f) == 0
  {}

  // 12. Ordering theorem: higher § 25C credit (line 32) monotonically reduces
  //     (never increases) the § 25D tax liability limit (line 14).
  lemma Lemma_25C_MonotonicallyReduces_25D_Limit(
    line18: Dollars,
    otherCredits: Dollars,
    c25Low: Dollars,
    c25High: Dollars
  )
    requires c25Low <= c25High
    ensures Pos(line18 - (otherCredits + c25High)) <= Pos(line18 - (otherCredits + c25Low))
  {}

  // 13. Combined nonrefundable tax-liability cap across BOTH worksheets:
  //     Because Line 14 subtracts all of Line 31's prior credits PLUS Line 32
  //     (§ 25C allowed credit) PLUS the six post-§ 25C credits, the combined
  //     allowed residential energy credits (Line 32 + Line 15) can never exceed
  //     Line 31's tax liability limit (Form 1040 line 18 minus shared credits).
  lemma Lemma_CombinedEnergyCreditsWithinTaxLimit(f: Facts, p: Policy)
    requires FactsValid(f)
    ensures Clause_25D_Line14_TaxLiabilityLimit(f, p) <=
            Clause_25C_Line31_TaxLiabilityLimit(f) - Clause_25C_Line32_AllowedCredit(f, p)
    ensures Clause_25C_Line32_AllowedCredit(f, p) + Clause_25D_Line15_AllowedCredit(f, p) <=
            Clause_25C_Line31_TaxLiabilityLimit(f)
  {
    Lemma_AllCreditsAndCarryforwardNonNeg(f, p);
  }
}
