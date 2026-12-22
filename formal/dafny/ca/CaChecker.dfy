// California return checker, tax year 2025: the modules in this folder, compiled together.
//
// Add a module here by hand: its include, its import, its conflict records and its coverage.
// `dafny translate js --include-runtime` turns this file into `generated/CaChecker.js`.

include "../shared/TaxCore.dfy"

include "CA_RTC_17041_NR_NonresidentRatio.dfy"
include "CA_RTC_17041_TaxBrackets.dfy"
include "CA_RTC_17052_10_PteCredit.dfy"
include "CA_RTC_17072_ScheduleCA_Conformity.dfy"
include "CA_RTC_17561_PassiveLoss.dfy"
include "CA_RTC_18031_InstallmentLikeKind.dfy"

module CaChecker {
  import opened TaxCore

  import CA_RTC_17041_NR_NonresidentRatio
  import CA_RTC_17041_TaxBrackets
  import CA_RTC_17052_10_PteCredit
  import CA_RTC_17072_ScheduleCA_Conformity
  import CA_RTC_17561_PassiveLoss
  import CA_RTC_18031_InstallmentLikeKind

  function ModuleCount(): int { 6 }

  // Which subdivisions each module covers, and which it leaves out with a reason.
  function AllModuleCoverage(): seq<TaxCore.ModuleCoverage> {
    [
      CA_RTC_17041_NR_NonresidentRatio.Coverage(),
      CA_RTC_17041_TaxBrackets.Coverage(),
      CA_RTC_17052_10_PteCredit.Coverage(),
      CA_RTC_17072_ScheduleCA_Conformity.Coverage(),
      CA_RTC_17561_PassiveLoss.Coverage(),
      CA_RTC_18031_InstallmentLikeKind.Coverage()
    ]
  }

  // Explicit registry of every active in-code California rule conflict / override.
  function ActiveRuleConflicts(): seq<RuleConflictRecord> {
    CA_RTC_17041_NR_NonresidentRatio.ConflictRecords()
    + CA_RTC_17041_TaxBrackets.ConflictRecords()
    + CA_RTC_17052_10_PteCredit.ConflictRecords()
    + CA_RTC_17072_ScheduleCA_Conformity.ConflictRecords()
    + CA_RTC_17561_PassiveLoss.ConflictRecords()
    + CA_RTC_18031_InstallmentLikeKind.ConflictRecords()
  }
}
