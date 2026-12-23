// Federal return checker, tax year 2025: the modules in this folder, compiled together.
//
// Add a module here by hand: its include, its import, its conflict records and its coverage.
// `dafny translate js --include-runtime` turns this file into `generated/IrsChecker.js`.

include "../shared/TaxCore.dfy"

include "IRC_001h_CapitalGains.dfy"
include "IRC_001j_RateSchedule.dfy"
include "IRC_024_ChildTaxCredit.dfy"
include "IRC_025A_Education.dfy"
include "IRC_036B_PremiumTaxCredit.dfy"
include "IRC_038_GeneralBusinessCredit.dfy"
include "IRC_055_AMT.dfy"
include "IRC_062_Adjustments.dfy"
include "IRC_072t_4973_RetirementPenalties.dfy"
include "IRC_083_422_EquityComp.dfy"
include "IRC_1031_LikeKindExchange.dfy"
include "IRC_1091_WashSales.dfy"
include "IRC_1291_1296_PFIC.dfy"
include "IRC_1366_704d_PassThroughBasis.dfy"
include "IRC_170_MultiTierCharity.dfy"
include "IRC_199A_QBI.dfy"
include "IRC_408_ProRataIraBasis.dfy"
include "IRC_469_PassiveLoss.dfy"
include "IRC_911_ForeignEarnedIncome.dfy"

module IrsChecker {
  import opened TaxCore

  import IRC_001h_CapitalGains
  import IRC_001j_RateSchedule
  import IRC_024_ChildTaxCredit
  import IRC_025A_Education
  import IRC_036B_PremiumTaxCredit
  import IRC_038_GeneralBusinessCredit
  import IRC_055_AMT
  import IRC_062_Adjustments
  import IRC_072t_4973_RetirementPenalties
  import IRC_083_422_EquityComp
  import IRC_1031_LikeKindExchange
  import IRC_1091_WashSales
  import IRC_1291_1296_PFIC
  import IRC_1366_704d_PassThroughBasis
  import IRC_170_MultiTierCharity
  import IRC_199A_QBI
  import IRC_408_ProRataIraBasis
  import IRC_469_PassiveLoss
  import IRC_911_ForeignEarnedIncome

  function ModuleCount(): int { 19 }

  // Explicit registry of every active in-code Federal rule conflict / override.
  function ActiveRuleConflicts(): seq<RuleConflictRecord> {
    IRC_001h_CapitalGains.ConflictRecords()
    + IRC_024_ChildTaxCredit.ConflictRecords()
    + IRC_025A_Education.ConflictRecords()
    + IRC_036B_PremiumTaxCredit.ConflictRecords()
    + IRC_038_GeneralBusinessCredit.ConflictRecords()
    + IRC_055_AMT.ConflictRecords()
    + IRC_062_Adjustments.ConflictRecords()
    + IRC_072t_4973_RetirementPenalties.ModuleConflictRecords()
    + IRC_083_422_EquityComp.ConflictRecords()
    + IRC_1031_LikeKindExchange.ConflictRecords()
    + IRC_408_ProRataIraBasis.ConflictRecords()
    + IRC_1091_WashSales.ConflictRecords()
    + IRC_1291_1296_PFIC.ConflictRecords()
    + IRC_1366_704d_PassThroughBasis.AllConflictRecords()
    + IRC_170_MultiTierCharity.AllConflictRecords()
    + IRC_199A_QBI.ConflictRecords()
    + IRC_469_PassiveLoss.ConflictRecords()
    + IRC_911_ForeignEarnedIncome.ConflictRecords()
  }

  // Which subdivisions each module covers, and which it leaves out with a reason.
  function AllModuleCoverage(): seq<TaxCore.ModuleCoverage> {
    [
      IRC_001h_CapitalGains.Coverage(),
      IRC_001j_RateSchedule.Coverage(),
      IRC_024_ChildTaxCredit.Coverage(),
      IRC_025A_Education.Coverage(),
      IRC_036B_PremiumTaxCredit.Coverage(),
      IRC_038_GeneralBusinessCredit.Coverage(),
      IRC_055_AMT.Coverage(),
      IRC_062_Adjustments.Coverage(),
      IRC_072t_4973_RetirementPenalties.Coverage(),
      IRC_083_422_EquityComp.Coverage(),
      IRC_1031_LikeKindExchange.Coverage(),
      IRC_1091_WashSales.Coverage(),
      IRC_1291_1296_PFIC.Coverage(),
      IRC_1366_704d_PassThroughBasis.Coverage(),
      IRC_170_MultiTierCharity.Coverage(),
      IRC_199A_QBI.Coverage(),
      IRC_408_ProRataIraBasis.Coverage(),
      IRC_469_PassiveLoss.Coverage(),
      IRC_911_ForeignEarnedIncome.Coverage()
    ]
  }
}
