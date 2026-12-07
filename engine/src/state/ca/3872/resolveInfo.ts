import {
  CA_DISASTER_RELIEF_KEY,
  RETURN_HEADER_KEYS,
  getCaDisasterReliefRequests,
  type CaDisasterReliefFact,
  type CaDisasterReliefFactValue,
  type ForeignAddressFactValue,
} from "../../../facts/index.js";
import { resolveMustFile, text, type ResolverInputs } from "../../../resolverInputs.js";
import { phone, type Phone } from "../../../values.js";
import type {
  DisasterReliefRequest,
  Form3872FilingInfo,
  Form3872HeaderAddress,
} from "./filingInfo.js";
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
  "decisions.scope.must_file_540_2ez",
] as const;

const record = <T>(inputs: ResolverInputs, key: string): T | undefined => {
  const value = inputs.factByKey.get(key);
  return typeof value === "object" && value !== null ? (value as T) : undefined;
};

function headerAddressOf(inputs: ResolverInputs): Form3872HeaderAddress {
  return {
    additionalAddressInformation: text(inputs, RETURN_HEADER_KEYS.additionalAddressInformation),
    privateMailbox: text(inputs, RETURN_HEADER_KEYS.privateMailbox),
    foreignAddress: record<ForeignAddressFactValue>(inputs, RETURN_HEADER_KEYS.foreignAddress),
  };
}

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

/* The requests that print when the form files: those with a relief period, else (explicit decision) every stated one. */
const printedRequests = (
  filing: CaDisasterReliefFact[],
  stated: CaDisasterReliefFact[],
): CaDisasterReliefFact[] => (filing.length > 0 ? filing : stated);

/*
 * Who files: "Impacted taxpayers must request an additional relief period if
 * the state postponement period expires before federal postponement period"
 * (ca-3872-inst-2025::sec::b-who-must-file::b01), and the form "must be filed
 * with each California tax return for which an additional relief period is
 * being requested" (::c-where-to-file::b01). A stated request files the form
 * unless its answers show no additional relief period (lines.ts requestFiles).
 * Whether the taxpayer filed or paid before the state period ended, which
 * makes an impacted taxpayer, is the taxpayer's own answer: a request is stated
 * only then. The explicit decision wins. With Form 540, Form 540NR, or
 * Form 540 2EZ the form is attached; with none it is filed separately and
 * signed.
 *
 * Part I has room for one disaster, so each request that files is its own
 * copy. An explicit decision to file with no request that files by the rule
 * prints every stated one; with none stated, the form asks for one.
 */
export function resolve3872Info(inputs: ResolverInputs): Form3872FilingInfo {
  const requests = getCaDisasterReliefRequests(inputs.facts);
  const filing = requests.filter((each) => requestFiles(each.value));
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${filing.length} of ${requests.length} stated disaster relief request(s) have an additional relief period`,
        value: filing.length > 0,
        triggeredByFactKeys: filing.map((each) => each.key),
      },
    ],
  });
  const files = resolution.value === true;
  const printed = files ? printedRequests(filing, requests) : [];
  const waiting = printed.filter((each) => requestWaits(each.value)).map((each) => each.key);
  const copies = printed.map((each) => requestOf(each.value));
  return {
    mustFile: { "form-3872": resolution },
    missingInputs: {
      "form-3872": files && printed.length === 0 ? [CA_DISASTER_RELIEF_KEY] : waiting,
    },
    disasterReliefRequest: copies[0],
    disasterReliefRequests: copies.length > 0 ? copies : undefined,
    form3872Attached: filesCaliforniaReturn(inputs),
    form3872HeaderAddress: files ? headerAddressOf(inputs) : undefined,
  };
}
