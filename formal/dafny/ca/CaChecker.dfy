// Composed 18-Statute California (R&TC / FTB) Return Checker (Tax Year 2025)
//
// Explicit manual registry of all 18 blind-authored California R&TC modules plus TaxCore.
// Compiles directly to standalone JavaScript (`generated/CaChecker.js`)
// via `dafny translate js --include-runtime`.

include "../shared/TaxCore.dfy"

include "CA_RTC_17041_NR_NonresidentRatio.dfy"
include "CA_RTC_17041_TaxBrackets.dfy"
include "CA_RTC_17043_MentalHealthTax.dfy"
include "CA_RTC_17052_10_PteCredit.dfy"
include "CA_RTC_17054_ExemptionCredits.dfy"
include "CA_RTC_17062_AMT.dfy"
include "CA_RTC_17063_PriorYearAmtCredit.dfy"
include "CA_RTC_17072_ScheduleCA_Conformity.dfy"
include "CA_RTC_17073_5_StandardDeduction.dfy"
include "CA_RTC_17085_EarlyDistPenalty.dfy"
include "CA_RTC_17201_InvestmentInterest.dfy"
include "CA_RTC_17250_Depreciation.dfy"
include "CA_RTC_17551_ExcessBusinessLoss.dfy"
include "CA_RTC_17561_PassiveLoss.dfy"
include "CA_RTC_18001_OtherStateTaxCredit.dfy"
include "CA_RTC_18031_InstallmentLikeKind.dfy"
include "CA_RTC_18151_CapitalGains.dfy"
include "CA_RTC_19136_17041g_EstTaxKiddie.dfy"

module CaChecker {
  import opened TaxCore

  import CA_RTC_17041_NR_NonresidentRatio
  import CA_RTC_17041_TaxBrackets
  import CA_RTC_17043_MentalHealthTax
  import CA_RTC_17052_10_PteCredit
  import CA_RTC_17054_ExemptionCredits
  import CA_RTC_17062_AMT
  import CA_RTC_17063_PriorYearAmtCredit
  import CA_RTC_17072_ScheduleCA_Conformity
  import CA_RTC_17073_5_StandardDeduction
  import CA_RTC_17085_EarlyDistPenalty
  import CA_RTC_17201_InvestmentInterest
  import CA_RTC_17250_Depreciation
  import CA_RTC_17551_ExcessBusinessLoss
  import CA_RTC_17561_PassiveLoss
  import CA_RTC_18001_OtherStateTaxCredit
  import CA_RTC_18031_InstallmentLikeKind
  import CA_RTC_18151_CapitalGains
  import CA_RTC_19136_17041g_EstTaxKiddie

  function ModuleCount(): int { 18 }

  // Exhaustive statutory subdivision coverage manifest across all 18 CA modules.
  function AllModuleCoverage(): seq<TaxCore.ModuleCoverage> {
    [
      CA_RTC_17041_NR_NonresidentRatio.Coverage(),
      CA_RTC_17041_TaxBrackets.Coverage(),
      CA_RTC_17043_MentalHealthTax.Coverage(),
      CA_RTC_17052_10_PteCredit.Coverage(),
      CA_RTC_17054_ExemptionCredits.Coverage(),
      CA_RTC_17062_AMT.Coverage(),
      CA_RTC_17063_PriorYearAmtCredit.Coverage(),
      CA_RTC_17072_ScheduleCA_Conformity.Coverage(),
      CA_RTC_17073_5_StandardDeduction.Coverage(),
      CA_RTC_17085_EarlyDistPenalty.Coverage(),
      CA_RTC_17201_InvestmentInterest.Coverage(),
      CA_RTC_17250_Depreciation.Coverage(),
      CA_RTC_17551_ExcessBusinessLoss.Coverage(),
      CA_RTC_17561_PassiveLoss.Coverage(),
      CA_RTC_18001_OtherStateTaxCredit.Coverage(),
      CA_RTC_18031_InstallmentLikeKind.Coverage(),
      CA_RTC_18151_CapitalGains.Coverage(),
      CA_RTC_19136_17041g_EstTaxKiddie.Coverage()
    ]
  }

  // Explicit registry of every active in-code California rule conflict / override.
  function ActiveRuleConflicts(): seq<RuleConflictRecord> {
    CA_RTC_17041_NR_NonresidentRatio.ConflictRecords()
    + CA_RTC_17041_TaxBrackets.ConflictRecords()
    + CA_RTC_17043_MentalHealthTax.ConflictRecords()
    + CA_RTC_17052_10_PteCredit.ConflictRecords()
    + CA_RTC_17054_ExemptionCredits.ConflictRecords()
    + CA_RTC_17062_AMT.ConflictRecords()
    + CA_RTC_17063_PriorYearAmtCredit.ConflictRecords()
    + CA_RTC_17072_ScheduleCA_Conformity.ConflictRecords()
    + CA_RTC_17073_5_StandardDeduction.ConflictRecords()
    + CA_RTC_17085_EarlyDistPenalty.ConflictRecords()
    + CA_RTC_17201_InvestmentInterest.ConflictRecords()
    + CA_RTC_17250_Depreciation.ConflictRecords()
    + CA_RTC_17551_ExcessBusinessLoss.ConflictRecords()
    + CA_RTC_17561_PassiveLoss.ConflictRecords()
    + CA_RTC_18001_OtherStateTaxCredit.ConflictRecords()
    + CA_RTC_18031_InstallmentLikeKind.ConflictRecords()
    + CA_RTC_18151_CapitalGains.ConflictRecords()
    + CA_RTC_19136_17041g_EstTaxKiddie.ConflictRecords()
  }
}
