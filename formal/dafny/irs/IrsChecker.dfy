// Composed 53-Statute Federal (IRC / IRS) Return Checker (Tax Year 2025)
//
// Explicit manual registry of all 53 blind-authored Federal IRC modules plus TaxCore.
// Compiles directly to standalone JavaScript (`generated/IrsChecker.js`)
// via `dafny translate js --include-runtime`.

include "../shared/TaxCore.dfy"

include "IRC_001g_KiddieTax.dfy"
include "IRC_001h_CapitalGains.dfy"
include "IRC_001j_RateSchedule.dfy"
include "IRC_021_DependentCare.dfy"
include "IRC_024_ChildTaxCredit.dfy"
include "IRC_025A_Education.dfy"
include "IRC_025B_SaversCredit.dfy"
include "IRC_025C_025D_ResidentialEnergy.dfy"
include "IRC_032_EarnedIncome.dfy"
include "IRC_036B_PremiumTaxCredit.dfy"
include "IRC_038_GeneralBusinessCredit.dfy"
include "IRC_053_PriorYearAmtCredit.dfy"
include "IRC_055_AMT.dfy"
include "IRC_061_103_ScheduleB_C.dfy"
include "IRC_062_Adjustments.dfy"
include "IRC_063_StandardDeduction.dfy"
include "IRC_072t_4973_RetirementPenalties.dfy"
include "IRC_083_422_EquityComp.dfy"
include "IRC_086_SocialSecurity.dfy"
include "IRC_1031_LikeKindExchange.dfy"
include "IRC_1091_WashSales.dfy"
include "IRC_1202_QSBS.dfy"
include "IRC_1211_1212_CapitalLossLimit.dfy"
include "IRC_121_HomeSaleExclusion.dfy"
include "IRC_1231_1245_1250_BusinessSales.dfy"
include "IRC_1256_MarkToMarket.dfy"
include "IRC_1291_1296_PFIC.dfy"
include "IRC_1366_704d_PassThroughBasis.dfy"
include "IRC_1401_SelfEmployment.dfy"
include "IRC_1411_NIIT.dfy"
include "IRC_152_DependentEligibility.dfy"
include "IRC_163d_InvestmentInterest.dfy"
include "IRC_163h3_MortgageInterest.dfy"
include "IRC_164_SaltCap.dfy"
include "IRC_170_MultiTierCharity.dfy"
include "IRC_179_168_Depreciation.dfy"
include "IRC_199A_QBI.dfy"
include "IRC_213_170_MedicalCharity.dfy"
include "IRC_223_HSA.dfy"
include "IRC_280A_HomeOfficeRental.dfy"
include "IRC_3101_AdditionalMedicare.dfy"
include "IRC_3121_3510_HouseholdTax.dfy"
include "IRC_408_ProRataIraBasis.dfy"
include "IRC_453_InstallmentSale.dfy"
include "IRC_461l_ExcessBusinessLoss.dfy"
include "IRC_465_AtRisk.dfy"
include "IRC_469_PassiveCredits.dfy"
include "IRC_469_PassiveLoss.dfy"
include "IRC_6038D_FATCA.dfy"
include "IRC_6654_EstimatedTaxPenalty.dfy"
include "IRC_901_904_ForeignTaxCredit.dfy"
include "IRC_911_ForeignEarnedIncome.dfy"
include "IRC_OBBBA_Schedule1A.dfy"

module IrsChecker {
  import opened TaxCore

  import IRC_001g_KiddieTax
  import IRC_001h_CapitalGains
  import IRC_001j_RateSchedule
  import IRC_021_DependentCare
  import IRC_024_ChildTaxCredit
  import IRC_025A_Education
  import IRC_025B_SaversCredit
  import IRC_025C_025D_ResidentialEnergy
  import IRC_032_EarnedIncome
  import IRC_036B_PremiumTaxCredit
  import IRC_038_GeneralBusinessCredit
  import IRC_053_PriorYearAmtCredit
  import IRC_055_AMT
  import IRC_061_103_ScheduleB_C
  import IRC_062_Adjustments
  import IRC_063_StandardDeduction
  import IRC_072t_4973_RetirementPenalties
  import IRC_083_422_EquityComp
  import IRC_086_SocialSecurity
  import IRC_1031_LikeKindExchange
  import IRC_1091_WashSales
  import IRC_1202_QSBS
  import IRC_1211_1212_CapitalLossLimit
  import IRC_121_HomeSaleExclusion
  import IRC_1231_1245_1250_BusinessSales
  import IRC_1256_MarkToMarket
  import IRC_1291_1296_PFIC
  import IRC_1366_704d_PassThroughBasis
  import IRC_1401_SelfEmployment
  import IRC_1411_NIIT
  import IRC_152_DependentEligibility
  import IRC_163d_InvestmentInterest
  import IRC_163h3_MortgageInterest
  import IRC_164_SaltCap
  import IRC_170_MultiTierCharity
  import IRC_179_168_Depreciation
  import IRC_199A_QBI
  import IRC_213_170_MedicalCharity
  import IRC_223_HSA
  import IRC_280A_HomeOfficeRental
  import IRC_3101_AdditionalMedicare
  import IRC_3121_3510_HouseholdTax
  import IRC_408_ProRataIraBasis
  import IRC_453_InstallmentSale
  import IRC_461l_ExcessBusinessLoss
  import IRC_465_AtRisk
  import IRC_469_PassiveCredits
  import IRC_469_PassiveLoss
  import IRC_6038D_FATCA
  import IRC_6654_EstimatedTaxPenalty
  import IRC_901_904_ForeignTaxCredit
  import IRC_911_ForeignEarnedIncome
  import IRC_OBBBA_Schedule1A

  function ModuleCount(): int { 53 }

  function DefaultSaltPolicy(): IRC_164_SaltCap.Policy {
    IRC_164_SaltCap.DEFAULT_POLICY
  }

  function DefaultAmtPolicy(): IRC_055_AMT.Policy {
    IRC_055_AMT.DefaultPolicy2025()
  }

  function DefaultPtcPolicy(): IRC_036B_PremiumTaxCredit.Policy {
    IRC_036B_PremiumTaxCredit.Standard2025Policy()
  }

  function DefaultEicPolicy(): IRC_032_EarnedIncome.Policy {
    IRC_032_EarnedIncome.DEFAULT_POLICY_IRS_TABLE
  }

  // Explicit registry of every active in-code Federal rule conflict / override.
  function ActiveRuleConflicts(): seq<RuleConflictRecord> {
    [
      IRC_032_EarnedIncome.ConflictRecord(),
      IRC_055_AMT.ConflictRecord(),
      IRC_083_422_EquityComp.ConflictRecord(),
      IRC_121_HomeSaleExclusion.ConflictRecord(),
      IRC_164_SaltCap.ConflictRecord(),
      IRC_223_HSA.ConflictRecord(),
      IRC_3101_AdditionalMedicare.ConflictRecord(),
      IRC_408_ProRataIraBasis.ConflictRecord(),
      IRC_408_ProRataIraBasis.WorksheetBasisConflictRecord(),
      IRC_461l_ExcessBusinessLoss.ConflictRecord(),
      IRC_469_PassiveLoss.ConflictRecord()
    ]
    + IRC_001g_KiddieTax.AllConflictRecords()
    + IRC_025C_025D_ResidentialEnergy.ConflictRecords()
    + IRC_038_GeneralBusinessCredit.ConflictRecords()
    + IRC_053_PriorYearAmtCredit.ConflictRecords()
    + IRC_061_103_ScheduleB_C.ConflictRecords()
    + IRC_072t_4973_RetirementPenalties.ModuleConflictRecords()
    + IRC_1031_LikeKindExchange.ConflictRecords()
    + IRC_1202_QSBS.ConflictRecords()
    + IRC_1211_1212_CapitalLossLimit.AllConflictRecords()
    + IRC_1256_MarkToMarket.ConflictRecords()
    + IRC_1291_1296_PFIC.ConflictRecords()
    + IRC_1366_704d_PassThroughBasis.AllConflictRecords()
    + IRC_152_DependentEligibility.ConflictRecords()
    + IRC_163h3_MortgageInterest.ConflictRecords()
    + IRC_170_MultiTierCharity.AllConflictRecords()
    + IRC_179_168_Depreciation.ConflictRecords()
    + IRC_199A_QBI.ConflictRecords()
    + IRC_280A_HomeOfficeRental.ConflictRecords()
    + IRC_3121_3510_HouseholdTax.ConflictRecords()
    + IRC_453_InstallmentSale.ConflictRecords()
    + IRC_465_AtRisk.ConflictRecords()
    + IRC_469_PassiveCredits.ConflictRecords()
    + IRC_6038D_FATCA.ConflictRecords()
    + IRC_6654_EstimatedTaxPenalty.ConflictRecords()
    + IRC_901_904_ForeignTaxCredit.ConflictRecords()
    + IRC_911_ForeignEarnedIncome.ConflictRecords()
  }

  // Explicit registry of exhaustive statutory subdivision coverage across all 53 Federal IRC modules.
  function AllModuleCoverage(): seq<TaxCore.ModuleCoverage> {
    [
      IRC_001g_KiddieTax.Coverage(),
      IRC_001h_CapitalGains.Coverage(),
      IRC_001j_RateSchedule.Coverage(),
      IRC_021_DependentCare.Coverage(),
      IRC_024_ChildTaxCredit.Coverage(),
      IRC_025A_Education.Coverage(),
      IRC_025B_SaversCredit.Coverage(),
      IRC_025C_025D_ResidentialEnergy.Coverage(),
      IRC_032_EarnedIncome.Coverage(),
      IRC_036B_PremiumTaxCredit.Coverage(),
      IRC_038_GeneralBusinessCredit.Coverage(),
      IRC_053_PriorYearAmtCredit.Coverage(),
      IRC_055_AMT.Coverage(),
      IRC_061_103_ScheduleB_C.Coverage(),
      IRC_062_Adjustments.Coverage(),
      IRC_063_StandardDeduction.Coverage(),
      IRC_072t_4973_RetirementPenalties.Coverage(),
      IRC_083_422_EquityComp.Coverage(),
      IRC_086_SocialSecurity.Coverage(),
      IRC_1031_LikeKindExchange.Coverage(),
      IRC_1091_WashSales.Coverage(),
      IRC_1202_QSBS.Coverage(),
      IRC_1211_1212_CapitalLossLimit.Coverage(),
      IRC_121_HomeSaleExclusion.Coverage(),
      IRC_1231_1245_1250_BusinessSales.Coverage(),
      IRC_1256_MarkToMarket.Coverage(),
      IRC_1291_1296_PFIC.Coverage(),
      IRC_1366_704d_PassThroughBasis.Coverage(),
      IRC_1401_SelfEmployment.Coverage(),
      IRC_1411_NIIT.Coverage(),
      IRC_152_DependentEligibility.Coverage(),
      IRC_163d_InvestmentInterest.Coverage(),
      IRC_163h3_MortgageInterest.Coverage(),
      IRC_164_SaltCap.Coverage(),
      IRC_170_MultiTierCharity.Coverage(),
      IRC_179_168_Depreciation.Coverage(),
      IRC_199A_QBI.Coverage(),
      IRC_213_170_MedicalCharity.Coverage(),
      IRC_223_HSA.Coverage(),
      IRC_280A_HomeOfficeRental.Coverage(),
      IRC_3101_AdditionalMedicare.Coverage(),
      IRC_3121_3510_HouseholdTax.Coverage(),
      IRC_408_ProRataIraBasis.Coverage(),
      IRC_453_InstallmentSale.Coverage(),
      IRC_461l_ExcessBusinessLoss.Coverage(),
      IRC_465_AtRisk.Coverage(),
      IRC_469_PassiveCredits.Coverage(),
      IRC_469_PassiveLoss.Coverage(),
      IRC_6038D_FATCA.Coverage(),
      IRC_6654_EstimatedTaxPenalty.Coverage(),
      IRC_901_904_ForeignTaxCredit.Coverage(),
      IRC_911_ForeignEarnedIncome.Coverage(),
      IRC_OBBBA_Schedule1A.Coverage()
    ]
  }
}
