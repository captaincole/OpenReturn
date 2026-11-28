import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { resolve8936Info } from "../8936/resolveInfo.js";
import type { Form8936ScheduleAFilingInfo } from "./filingInfo.js";

/*
 * Who files: "Complete a separate Schedule A (Form 8936) for each clean vehicle
 * placed in service during the tax year", and "Individuals who transferred the
 * credit to the dealer at the time of sale must file this schedule and Form
 * 8936" (irs-8936-scha-face-2025::sec::face-header::b01;
 * irs-8936-inst-2025::sec::general-instructions::b01). So the schedule files
 * when Form 8936 files with a vehicle placed in service in 2025, one copy for
 * each (Form 8936's cleanVehicles). A K-1 credit alone files no Schedule A: it
 * goes on Form 8936 line 7 or 20, or Form 3800 directly
 * (use-parts-i-ii-and-iii-of-schedule-a-form-8936-to::b01). The explicit
 * decision still wins.
 *
 * The schedule reads the answers Form 8936 asks for (the 2024 AGI and filing
 * status for lines 8d and 13c, the dependent answer for line 13g), so it lists
 * the same missing inputs.
 */
export function resolve8936ScheduleAInfo(inputs: ResolverInputs): Form8936ScheduleAFilingInfo {
  const form8936 = resolve8936Info(inputs);
  const vehicles = form8936.cleanVehicles ?? [];
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8936_schedule_a",
    fallbacks: [
      {
        rule: `fallback: Form 8936 files with ${vehicles.length} clean vehicle(s) placed in service in 2025, one Schedule A each`,
        value: form8936.mustFile?.["form-8936"]?.value === true && vehicles.length > 0,
        triggeredByFactKeys: vehicles.map((vehicle) => vehicle.key),
      },
    ],
  });
  const asked = mustFile.value === true ? (form8936.missingInputs?.["form-8936"] ?? []) : [];
  return {
    mustFile: { "form-8936-schedule-a": mustFile },
    missingInputs: { "form-8936-schedule-a": [...asked] },
  };
}
