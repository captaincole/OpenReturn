import {
  CA_DISASTER_RELIEF_KEY,
  getCaDisasterRelief,
  type CaDisasterReliefFactValue,
} from "../../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { phone, type Phone } from "../../../values.js";
import type { DisasterReliefRequest, Form3872FilingInfo } from "./filingInfo.js";
import {
  dateBeganLine,
  disasterLine,
  documentationOf,
  explanationLine,
  locationLine,
  requestFiles,
  requestWaits,
} from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3872";
const CALIFORNIA_RETURN_KEYS = [
  "decisions.scope.must_file_ca_540",
  "decisions.scope.must_file_540nr",
] as const;

const filesCaliforniaReturn = (inputs: ResolverInputs): boolean =>
  CALIFORNIA_RETURN_KEYS.some((key) => inputs.decisionByKey.get(key) === true);

/* The spouse's telephone as ten digits, like the taxpayer's identity phone; undefined when not a phone number. */
function phoneOf(value: unknown): Phone | undefined {
  if (typeof value !== "string") return undefined;
  try {
    return phone(value);
  } catch {
    return undefined;
  }
}

function requestOf(request: Partial<CaDisasterReliefFactValue>): DisasterReliefRequest {
  return {
    disaster: disasterLine(request.disasterName, request.femaNumber),
    dateBegan: dateBeganLine(request.dateBegan),
    location: locationLine(request.location),
    documentation: documentationOf(request.documentation),
    explanation: explanationLine(request.explanation),
    spousePhone: phoneOf(request.spousePhone),
  };
}

/*
 * Who files: "Impacted taxpayers must request an additional relief period if
 * the state postponement period expires before federal postponement period"
 * (ca-3872-inst-2025::sec::b-who-must-file::b01), and the form "must be filed
 * with each California tax return for which an additional relief period is
 * being requested" (::c-where-to-file::b01). A stated request files the form
 * unless its answers show no additional relief period (lines.ts requestFiles).
 * Whether the taxpayer filed or paid before the state period ended, which
 * makes an impacted taxpayer, is the taxpayer's own answer: a request is stated
 * only then. The explicit decision wins. With Form 540 or Form 540NR the form
 * is attached; with neither it is filed separately and signed.
 */
export function resolve3872Info(inputs: ResolverInputs): Form3872FilingInfo {
  const request = getCaDisasterRelief(inputs.facts);
  const stated = request !== undefined;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a disaster relief request is stated (${stated}) and has an additional relief period`,
        value: stated && requestFiles(request),
        triggeredByFactKeys: stated ? [CA_DISASTER_RELIEF_KEY] : [],
      },
    ],
  });
  const files = resolution.value === true;
  const waits = !stated || requestWaits(request);
  return {
    mustFile: { "form-3872": resolution },
    missingInputs: { "form-3872": files && waits ? [CA_DISASTER_RELIEF_KEY] : [] },
    disasterReliefRequest: files && stated ? requestOf(request) : undefined,
    form3872Attached: filesCaliforniaReturn(inputs),
  };
}
