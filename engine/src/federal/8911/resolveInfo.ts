import { readK1Facts, type K1Form } from "../../facts/index.js";
import { sumOrBlank } from "../../money.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import {
  asksLine17,
  isThirdPartyOwned,
  propertiesClaiming,
} from "../8911-schedule-a/properties.js";
import { resolvedRefuelingSchedulesA } from "../8911-schedule-a/schedules.js";
import type { Form8911FilingInfo } from "./filingInfo.js";

/* Form 8911 line 2: code AO in Form 1065 box 15 and Form 1120-S box 13 (irs-8911-inst-2025::sec::line-2::b01). */
const K1_CREDIT_BOX: Readonly<Partial<Record<K1Form, string>>> = {
  "1065": "15",
  "8865": "15",
  "1120-S": "13",
};
const K1_CREDIT_CODE = "AO";

/* The code AO credits of every K-1, cents kept; undefined with none. */
export function refuelingK1Credit(inputs: ResolverInputs): number | undefined {
  const amounts = readK1Facts(inputs.facts).k1s.flatMap(({ value }) =>
    value.boxes
      .filter((box) => box.box === K1_CREDIT_BOX[value.form] && box.code === K1_CREDIT_CODE)
      .map((box) => box.amount),
  );
  return sumOrBlank(...amounts);
}

/*
 * Who files: a taxpayer who placed refueling property in service in 2025
 * (irs-8911-inst-2025::sec::general-instructions::b01). A credit only from a
 * partnership or S corporation needs no Form 8911: it can go straight to Form
 * 3800 line 1s. The explicit decision still wins. A form that ends with no
 * credit on line 3 or line 10 leaves the return (filesOnlyWithAmountOn,
 * bindings.ts): "do not file this form unless you are claiming a credit on line 3".
 */
export function form8911MustFile(inputs: ResolverInputs) {
  const properties = propertiesClaiming(inputs.facts);
  return resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8911",
    fallbacks: [
      {
        rule: `fallback: ${properties.length} refueling property item(s) placed in service in 2025 in an eligible census tract`,
        value: properties.length > 0,
        triggeredByFactKeys: properties.map((fact) => fact.key),
      },
    ],
  });
}

/*
 * Form 8911 reads the Schedules A (Schedule A's resolver holds them). A
 * property waits while line 13 or line 17 has no answer: the fact is asked
 * again, and lines 1 and 4 wait.
 */
export function resolve8911Info(inputs: ResolverInputs): Form8911FilingInfo {
  const mustFile = form8911MustFile(inputs);
  const filed = { mustFile: { "form-8911": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-8911": [] } };
  const waiting = resolvedRefuelingSchedulesA(inputs)
    .filter((sheet) => sheet.amountsWait)
    .flatMap((sheet) =>
      sheet.waitingKeys && sheet.waitingKeys.length > 0 ? sheet.waitingKeys : [sheet.factKey],
    );
  return {
    ...filed,
    missingInputs: { "form-8911": [...new Set(waiting)] },
    refuelingK1Credit: refuelingK1Credit(inputs),
  };
}

/* Schedule 3 line 6j and Form 6251: a property at the main home with a personal use part. */
export function refuelingPersonalPart(inputs: ResolverInputs): boolean {
  if (form8911MustFile(inputs).value !== true) return false;
  return propertiesClaiming(inputs.facts).some(
    (fact) => asksLine17(fact.value) && fact.value.mainHome === true,
  );
}

/*
 * A general business credit for Form 3800: a property with a business part
 * (line 3, "report this amount on Form 3800, Part III, line 1s"), or a K-1 code
 * AO credit, which goes there with or without Form 8911 (line-2::b01).
 */
export function refuelingBusinessCredit(inputs: ResolverInputs): boolean {
  if ((refuelingK1Credit(inputs) ?? 0) > 0) return true;
  if (form8911MustFile(inputs).value !== true) return false;
  return resolvedRefuelingSchedulesA(inputs).some(
    (sheet) =>
      isThirdPartyOwned(sheet.property) ||
      sheet.section179Gap !== undefined ||
      sheet.amountsWait ||
      (sheet.lines.line16 ?? 0) > 0,
  );
}
