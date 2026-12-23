// Composed 34-Statute Federal (IRC / IRS) Return Checker (Tax Year 2025)
//
// Explicit manual registry of the 34 unfinished Federal IRC modules (first versions) plus TaxCore.
// Compiles directly to standalone JavaScript (`generated/IrsChecker.js`)
// via `dafny translate js --include-runtime`.

include "../shared/TaxCore.dfy"

include "IRC_001g_KiddieTax.dfy"
include "IRC_021_DependentCare.dfy"
include "IRC_025B_SaversCredit.dfy"
include "IRC_025C_025D_ResidentialEnergy.dfy"
include "IRC_032_EarnedIncome.dfy"
include "IRC_053_PriorYearAmtCredit.dfy"
include "IRC_061_103_ScheduleB_C.dfy"
include "IRC_063_StandardDeduction.dfy"
include "IRC_086_SocialSecurity.dfy"
include "IRC_1202_QSBS.dfy"
include "IRC_1211_1212_CapitalLossLimit.dfy"
include "IRC_121_HomeSaleExclusion.dfy"
include "IRC_1231_1245_1250_BusinessSales.dfy"
include "IRC_1256_MarkToMarket.dfy"
include "IRC_1401_SelfEmployment.dfy"
include "IRC_1411_NIIT.dfy"
include "IRC_152_DependentEligibility.dfy"
include "IRC_163d_InvestmentInterest.dfy"
include "IRC_163h3_MortgageInterest.dfy"
include "IRC_164_SaltCap.dfy"
include "IRC_179_168_Depreciation.dfy"
include "IRC_213_170_MedicalCharity.dfy"
include "IRC_223_HSA.dfy"
include "IRC_280A_HomeOfficeRental.dfy"
include "IRC_3101_AdditionalMedicare.dfy"
include "IRC_3121_3510_HouseholdTax.dfy"
include "IRC_453_InstallmentSale.dfy"
include "IRC_461l_ExcessBusinessLoss.dfy"
include "IRC_465_AtRisk.dfy"
include "IRC_469_PassiveCredits.dfy"
include "IRC_6038D_FATCA.dfy"
include "IRC_6654_EstimatedTaxPenalty.dfy"
include "IRC_901_904_ForeignTaxCredit.dfy"
include "IRC_OBBBA_Schedule1A.dfy"

module IrsChecker {
  import opened TaxCore

  import IRC_001g_KiddieTax
  import IRC_021_DependentCare
  import IRC_025B_SaversCredit
  import IRC_025C_025D_ResidentialEnergy
  import IRC_032_EarnedIncome
  import IRC_053_PriorYearAmtCredit
  import IRC_061_103_ScheduleB_C
  import IRC_063_StandardDeduction
  import IRC_086_SocialSecurity
  import IRC_1202_QSBS
  import IRC_1211_1212_CapitalLossLimit
  import IRC_121_HomeSaleExclusion
  import IRC_1231_1245_1250_BusinessSales
  import IRC_1256_MarkToMarket
  import IRC_1401_SelfEmployment
  import IRC_1411_NIIT
  import IRC_152_DependentEligibility
  import IRC_163d_InvestmentInterest
  import IRC_163h3_MortgageInterest
  import IRC_164_SaltCap
  import IRC_179_168_Depreciation
  import IRC_213_170_MedicalCharity
  import IRC_223_HSA
  import IRC_280A_HomeOfficeRental
  import IRC_3101_AdditionalMedicare
  import IRC_3121_3510_HouseholdTax
  import IRC_453_InstallmentSale
  import IRC_461l_ExcessBusinessLoss
  import IRC_465_AtRisk
  import IRC_469_PassiveCredits
  import IRC_6038D_FATCA
  import IRC_6654_EstimatedTaxPenalty
  import IRC_901_904_ForeignTaxCredit
  import IRC_OBBBA_Schedule1A

  function ModuleCount(): int { 34 }

  function DefaultSaltPolicy(): IRC_164_SaltCap.Policy {
    IRC_164_SaltCap.DEFAULT_POLICY
  }

  function DefaultEicPolicy(): IRC_032_EarnedIncome.Policy {
    IRC_032_EarnedIncome.DEFAULT_POLICY_IRS_TABLE
  }

  // Explicit registry of every active in-code Federal rule conflict / override.
  function ActiveRuleConflicts(): seq<RuleConflictRecord> {
    [
      IRC_032_EarnedIncome.ConflictRecord(),
      IRC_121_HomeSaleExclusion.ConflictRecord(),
      IRC_164_SaltCap.ConflictRecord(),
      IRC_223_HSA.ConflictRecord(),
      IRC_3101_AdditionalMedicare.ConflictRecord(),
      IRC_461l_ExcessBusinessLoss.ConflictRecord()
    ]
    + IRC_001g_KiddieTax.AllConflictRecords()
    + IRC_025C_025D_ResidentialEnergy.ConflictRecords()
    + IRC_053_PriorYearAmtCredit.ConflictRecords()
    + IRC_061_103_ScheduleB_C.ConflictRecords()
    + IRC_1202_QSBS.ConflictRecords()
    + IRC_1211_1212_CapitalLossLimit.AllConflictRecords()
    + IRC_1256_MarkToMarket.ConflictRecords()
    + IRC_152_DependentEligibility.ConflictRecords()
    + IRC_163h3_MortgageInterest.ConflictRecords()
    + IRC_179_168_Depreciation.ConflictRecords()
    + IRC_280A_HomeOfficeRental.ConflictRecords()
    + IRC_3121_3510_HouseholdTax.ConflictRecords()
    + IRC_453_InstallmentSale.ConflictRecords()
    + IRC_465_AtRisk.ConflictRecords()
    + IRC_469_PassiveCredits.ConflictRecords()
    + IRC_6038D_FATCA.ConflictRecords()
    + IRC_6654_EstimatedTaxPenalty.ConflictRecords()
    + IRC_901_904_ForeignTaxCredit.ConflictRecords()
  }

  // Explicit registry of exhaustive statutory subdivision coverage across these 34 Federal IRC modules.
  function AllModuleCoverage(): seq<TaxCore.ModuleCoverage> {
    [
      IRC_001g_KiddieTax.Coverage(),
      IRC_021_DependentCare.Coverage(),
      IRC_025B_SaversCredit.Coverage(),
      IRC_025C_025D_ResidentialEnergy.Coverage(),
      IRC_032_EarnedIncome.Coverage(),
      IRC_053_PriorYearAmtCredit.Coverage(),
      IRC_061_103_ScheduleB_C.Coverage(),
      IRC_063_StandardDeduction.Coverage(),
      IRC_086_SocialSecurity.Coverage(),
      IRC_1202_QSBS.Coverage(),
      IRC_1211_1212_CapitalLossLimit.Coverage(),
      IRC_121_HomeSaleExclusion.Coverage(),
      IRC_1231_1245_1250_BusinessSales.Coverage(),
      IRC_1256_MarkToMarket.Coverage(),
      IRC_1401_SelfEmployment.Coverage(),
      IRC_1411_NIIT.Coverage(),
      IRC_152_DependentEligibility.Coverage(),
      IRC_163d_InvestmentInterest.Coverage(),
      IRC_163h3_MortgageInterest.Coverage(),
      IRC_164_SaltCap.Coverage(),
      IRC_179_168_Depreciation.Coverage(),
      IRC_213_170_MedicalCharity.Coverage(),
      IRC_223_HSA.Coverage(),
      IRC_280A_HomeOfficeRental.Coverage(),
      IRC_3101_AdditionalMedicare.Coverage(),
      IRC_3121_3510_HouseholdTax.Coverage(),
      IRC_453_InstallmentSale.Coverage(),
      IRC_461l_ExcessBusinessLoss.Coverage(),
      IRC_465_AtRisk.Coverage(),
      IRC_469_PassiveCredits.Coverage(),
      IRC_6038D_FATCA.Coverage(),
      IRC_6654_EstimatedTaxPenalty.Coverage(),
      IRC_901_904_ForeignTaxCredit.Coverage(),
      IRC_OBBBA_Schedule1A.Coverage()
    ]
  }
}
