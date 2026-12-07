import {
  CLAIM_OF_RIGHT_KEYS,
  ESTIMATED_TAX_KEYS,
  FARMER_ESTIMATED_TAX_KEYS,
} from "../../facts/index.js";
import {
  filesByItsLinesFallback,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { resolve1116Info } from "../1116/resolveInfo.js";
import { resolve2441Info } from "../2441/resolveInfo.js";
import { resolve3800Info } from "../3800/resolveInfo.js";
import { resolve4136Info } from "../4136/resolveInfo.js";
import { resolve5695Info } from "../5695/resolveInfo.js";
import { resolve8396Info } from "../8396/resolveInfo.js";
import { usviPaymentsReachSchedule3 } from "../8689/resolveInfo.js";
import { resolve8801Info } from "../8801/resolveInfo.js";
import { resolve8834Info } from "../8834/resolveInfo.js";
import { resolve8839Info } from "../8839/resolveInfo.js";
import { resolve8859Info } from "../8859/resolveInfo.js";
import { resolve8863Info } from "../8863/resolveInfo.js";
import { resolve8880Info } from "../8880/resolveInfo.js";
import { refuelingBusinessCredit, refuelingPersonalPart } from "../8911/resolveInfo.js";
import { resolve8912Info } from "../8912/resolveInfo.js";
import { cleanVehicleBusinessCredit, cleanVehicleSchedules } from "../8936/resolveInfo.js";
import { reportingYearTax } from "../8978/receivers.js";
import { resolve8978Info } from "../8978/resolveInfo.js";
import { k1KeysWithRoute } from "../passThrough/receipts.js";
import { resolveScheduleRInfo } from "../schedule-r/resolveInfo.js";
import type { Schedule3FilingInfo } from "./filingInfo.js";
import { resolveSchedule3PartTwo } from "./resolvePartTwo.js";

/* Line 6l takes a negative Form 8978 line 14 (irs-1040-inst-2025::sec::line-6l::b01). */
function negativeForm8978(inputs: ResolverInputs): boolean {
  const total = reportingYearTax(resolve8978Info(inputs));
  return total.kind === "amount" && total.value < 0;
}

export function resolveSchedule3Info(inputs: ResolverInputs): Schedule3FilingInfo {
  const form5695 = resolve5695Info(inputs).mustFile?.["form-5695"]?.value === true;
  const form2441 = resolve2441Info(inputs).mustFile?.["form-2441"]?.value === true;
  const scheduleR = resolveScheduleRInfo(inputs).mustFile?.["schedule-r"]?.value === true;
  const form8839 = resolve8839Info(inputs);
  const adoptionCredit =
    form8839.mustFile?.["form-8839"]?.value === true && form8839.adoptionPartII === "applies";
  const form8396 = resolve8396Info(inputs).mustFile?.["form-8396"]?.value === true;
  const form8880 = resolve8880Info(inputs).mustFile?.["form-8880"]?.value === true;
  const form8863 = resolve8863Info(inputs).mustFile?.["form-8863"]?.value === true;
  const form8801 = resolve8801Info(inputs).mustFile?.["form-8801"]?.value === true;
  const form8834 = resolve8834Info(inputs).mustFile?.["form-8834"]?.value === true;
  // A K-1's foreign taxes (irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b02).
  const foreignTaxK1Keys = k1KeysWithRoute(inputs, "schedule_3_line_1");
  const form1116 = resolve1116Info(inputs);
  const foreignTaxCredit =
    form1116.mustFile?.["form-1116"]?.value === true || form1116.foreignTax?.election === true;
  const { claimOfRightMissing, ...partTwo } = resolveSchedule3PartTwo(inputs);
  const undistributedGainsK1Keys = k1KeysWithRoute(inputs, "schedule_3_line_13a");
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_3",
    fallbacks: [
      {
        rule: "fallback: Form 1116, or the election to claim the credit without it (line 1)",
        value: foreignTaxCredit,
      },
      { rule: "fallback: Form 5695 (line 5b) is required", value: form5695 },
      { rule: "fallback: Form 2441 (line 2) is required", value: form2441 },
      { rule: "fallback: Schedule R (line 6d) is required", value: scheduleR },
      { rule: "fallback: Form 8839 Part II (line 6c) applies", value: adoptionCredit },
      { rule: "fallback: Form 8396 (line 6g) is required", value: form8396 },
      /*
       * Form 8859 (line 6h). The resolver cannot see the tax limit, so Schedule 3
       * may file with line 6h at 0 (KNOWN GAP, as for lines 6f, 6m and 6j).
       */
      {
        rule: "fallback: Form 8859 (line 6h) is required",
        value: resolve8859Info(inputs).mustFile?.["form-8859"]?.value === true,
      },
      { rule: "fallback: Form 8880 (line 4) is required", value: form8880 },
      { rule: "fallback: Form 8863 (line 3) is required", value: form8863 },
      { rule: "fallback: Form 8801 (line 6b) is required", value: form8801 },
      { rule: "fallback: Form 8834 (line 6i) is required", value: form8834 },
      {
        rule: "fallback: Form 8936 (lines 6f, 6m) has a vehicle that kept its credit",
        value: cleanVehicleSchedules(inputs).personalCredit,
      },
      {
        rule: "fallback: Form 8936 has a business credit (line 6a, through Form 3800)",
        value: cleanVehicleBusinessCredit(inputs),
      },
      /*
       * Form 8911: a property at the main home (line 6j), or a business credit (line 6a,
       * through Form 3800). The resolver cannot see the tax limit, so Schedule 3 may
       * file with line 6j blank (KNOWN GAP, as for lines 6f and 6m).
       */
      {
        rule: "fallback: Form 8911 has a personal use part (line 6j)",
        value: refuelingPersonalPart(inputs),
      },
      {
        rule: "fallback: Form 8911 or a K-1 has a refueling property business credit (line 6a, through Form 3800)",
        value: refuelingBusinessCredit(inputs),
      },
      {
        rule: "fallback: Form 3800 files with a general business credit or carryover (line 6a)",
        value: resolve3800Info(inputs).mustFile?.["form-3800"]?.value === true,
      },
      {
        rule: "fallback: a Schedule K-1 reports foreign taxes (line 1, Form 1116)",
        value: foreignTaxK1Keys.length > 0,
        triggeredByFactKeys: foreignTaxK1Keys,
      },
      {
        rule: "fallback: Form 8978 line 14 is negative (line 6l)",
        value: negativeForm8978(inputs),
      },
      /*
       * Form 8912 line 12 goes on line 6k. The resolver cannot see the tax limit,
       * so Schedule 3 may file with line 6k blank (KNOWN GAP, as for line 6j).
       */
      {
        rule: "fallback: Form 8912 (line 6k) is required",
        value: resolve8912Info(inputs).mustFile?.["form-8912"]?.value === true,
      },
      {
        rule: "fallback: Form 4136 (line 12) is required",
        value: resolve4136Info(inputs).mustFile?.["form-4136"]?.value === true,
      },
      {
        rule: "fallback: a payment with an extension (line 10)",
        value: partTwo.schedule3ExtensionPayment !== undefined,
        triggeredByFactKeys: [ESTIMATED_TAX_KEYS.extensionPayment],
      },
      /*
       * Form 8689 with payments to the USVI or a payment with the return (line
       * 13z). The resolver cannot see line 36, so Schedule 3 may file with line
       * 13z blank (KNOWN GAP, as for line 6k).
       */
      {
        rule: "fallback: Form 8689 has a payment to the USVI (line 13z)",
        value: usviPaymentsReachSchedule3(inputs),
      },
      {
        rule: "fallback: a section 1062(a) election defers tax on a farmland sale (line 13z, 1062NL)",
        value: partTwo.schedule3FarmlandTaxDeferred !== undefined,
        triggeredByFactKeys: [FARMER_ESTIMATED_TAX_KEYS.section1062NetTaxLiability],
      },
      /* A gap files the schedule too, so line 15 and Form 1040 line 31 show it. */
      {
        rule: "fallback: excess social security tax withheld by two or more employers (line 11)",
        value:
          partTwo.schedule3ExcessSocialSecurity !== undefined ||
          partTwo.schedule3ExcessSocialSecurityGap !== undefined,
      },
      {
        rule: "fallback: a Schedule K-1 reports tax paid on undistributed capital gains (line 13a)",
        value: undistributedGainsK1Keys.length > 0,
        triggeredByFactKeys: undistributedGainsK1Keys,
      },
      {
        rule: "fallback: a repayment over $3,000 under a claim of right takes the section 1341 credit (line 13b)",
        /* The Method 1 gap files the schedule too, as line 11's does, so Form 1040 line 31 shows it. */
        value:
          partTwo.schedule3ClaimOfRightCredit !== undefined ||
          partTwo.schedule3ClaimOfRightGap !== undefined ||
          partTwo.schedule3ClaimOfRightWaits === true,
        triggeredByFactKeys: [CLAIM_OF_RIGHT_KEYS.repaid],
      },
      {
        rule: "fallback: Form 965-A has a 2025 triggering event with an installment election (line 13d)",
        value:
          partTwo.schedule3DeferredSection965 !== undefined ||
          partTwo.schedule3DeferredSection965Gap !== undefined ||
          partTwo.schedule3DeferredSection965Waits === true,
      },
      /* Form 8962 line 26 net PTC > 0 (line 9), figured on the settled return (spec.ts). */
      filesByItsLinesFallback(inputs, "schedule-3"),
    ],
  });
  // The election's creditability answers (Form 1116 lists them when it files instead).
  const electionMissing =
    form1116.foreignTax?.election === true ? (form1116.foreignTax.creditabilityMissing ?? []) : [];
  return {
    ...partTwo,
    mustFile: { "schedule-3": resolution },
    missingInputs: {
      "schedule-3": resolution.value === true ? [...claimOfRightMissing, ...electionMissing] : [],
    },
  };
}
