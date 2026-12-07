import {
  OTHER_INCOME_KEYS,
  RETURN_HEADER_KEYS,
  getTreatyPositionFacts,
  readOtherIncomeItems,
  type ForeignAddressFactValue,
} from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { Form8833FilingInfo } from "./filingInfo.js";

const NO_POSITION =
  "Form 8833 files by decision, but no treaty position fact states the position it discloses.";

const record = <T>(inputs: ResolverInputs, key: string): T | undefined => {
  const value = inputs.factByKey.get(key);
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as T)
    : undefined;
};

/*
 * Who files: "Generally, a taxpayer who takes a treaty-based return position
 * must disclose that position, unless reporting is specifically waived"
 * (irs-8833-form-2025::sec::who-must-file::b01), one form for each position
 * (general-instructions::b01). A position whose answers say reporting is waived
 * files none unless it is a dual-resident disclosure (26 CFR 301.7701(b)-7(b),
 * (c)(1)). A spouse's position belongs on a joint return only. A position
 * that is missing an answer files the form and is listed again. A nonzero
 * treatyExempt Schedule 1 line 8z item with no on-return treaty position
 * blocks mustFile on decisions.scope.must_file_8833 instead of resolving false.
 * The decision still wins, both ways.
 */
export function resolve8833Info(inputs: ResolverInputs): Form8833FilingInfo {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const onReturnPositions = getTreatyPositionFacts(inputs.facts).filter(
    (position) => position.owner === "taxpayer" || joint,
  );
  const positions = onReturnPositions.filter(
    (position) =>
      position.value.reportingWaived !== true || position.value.dualResidentDisclosure === true,
  );
  const otherItems = readOtherIncomeItems(inputs.factByKey.get(OTHER_INCOME_KEYS.otherItems)) ?? [];
  const hasTreatyExemptLine8z = otherItems.some(
    (item) => item.treatyExempt === true && item.amount !== 0,
  );
  const unrecordedTreatyExemption = hasTreatyExemptLine8z && onReturnPositions.length === 0;
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8833",
    fallbacks: unrecordedTreatyExemption
      ? []
      : [
          {
            rule: `fallback: ${positions.length} treaty-based return position(s) to disclose`,
            value: positions.length > 0,
            triggeredByFactKeys: positions.map((position) => position.key),
          },
        ],
  });
  const files = mustFile.value === true;
  const waiting = files ? positions.filter((position) => position.missing.length > 0) : [];
  return {
    mustFile: { "form-8833": mustFile },
    missingInputs: {
      "form-8833": missingInputs(
        Object.fromEntries(waiting.map((position) => [position.key, undefined])),
      ),
    },
    form8833Positions: files ? positions : undefined,
    form8833Gap: files && positions.length === 0 ? NO_POSITION : undefined,
    form8833ForeignAddress: record<ForeignAddressFactValue>(
      inputs,
      RETURN_HEADER_KEYS.foreignAddress,
    ),
  };
}
