import {
  expatriationGeneral,
  getCloserConnectionFacts,
  type CloserConnectionFact,
  type CloserConnectionOwner,
  type ExpatriationGeneralValue,
} from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { Form8840FilingInfo, Form8840Sending } from "./filingInfo.js";
import { claimOutcome } from "./lines.js";

const FEDERAL_RETURN_KEY = "decisions.scope.must_file_federal";
const TAX_YEAR = 2025;

const yearOf = (date: string | undefined): number | undefined => {
  if (typeof date !== "string" || date.length < 4) return undefined;
  const year = Number(date.slice(0, 4));
  return Number.isInteger(year) ? year : undefined;
};

/*
 * IRC § 7701(b)(1)(A)(i) and 26 CFR § 301.7701(b)-1(b)(1): a lawful permanent
 * resident at any time during 2025 is a resident alien and not eligible for
 * Form 8840 (irs-8840-form-2025::sec::general-instructions::b01). Checks any
 * Form 8854 expatriation.general fact for this owner whose LPR status overlaps 2025.
 */
function wasLprInTaxYear(
  general: ExpatriationGeneralValue | undefined,
  owner: CloserConnectionOwner,
): boolean {
  if (general === undefined || (general.person ?? "taxpayer") !== owner) return false;
  const isLprRecord =
    general.status === "long_term_resident" ||
    general.status === "long_term_resident_treaty" ||
    general.lawfulPermanentResidentDate !== undefined;
  if (!isLprRecord) return false;
  const startYear = yearOf(general.lawfulPermanentResidentDate);
  if (startYear !== undefined && startYear > TAX_YEAR) return false;
  const endYears = [
    yearOf(general.permanentResidenceEndedByOrderDate),
    yearOf(general.greenCardRelinquishedDate),
    yearOf(general.expatriationDate),
  ].filter((year): year is number => year !== undefined);
  return endYears.length === 0 || endYears.some((year) => year >= TAX_YEAR);
}

const NO_CLAIM =
  "Form 8840 files by decision, but no closer connection fact states the claim it makes.";

/*
 * DECISION (2026-11-28, by the author, 8840-1): Form 8840 and a resident Form
 * 1040 exclude each other. The form says "Attach to Form 1040-NR"
 * (irs-8840-form-2025::sec::face-header::b01) and "If you are filing a 2025
 * Form 1040-NR, attach Form 8840 to it ... If you do not have to file a 2025
 * tax return, mail Form 8840" by itself (when-and-where-to-file::b01); Pub. 519
 * says "You must attach a fully completed Form 8840 to your income tax return"
 * (irs-pub-519-2025::sec::closer-connection-to-a-foreign-country::b06). The
 * engine follows the form's own instructions: a claim that files makes the
 * person a nonresident, whose return is Form 1040-NR, which the engine does not
 * prepare. So the form prints only when it is sent by itself (Form 1040 does
 * not file); next to a Form 1040 every field is this gap.
 */
const NONRESIDENT_RETURN =
  "A closer connection claim makes the person a nonresident, who files Form 1040-NR with Form 8840 attached (irs-8840-form-2025::sec::when-and-where-to-file::b01); the engine prepares Form 1040, a resident's return, so it cannot file both.";

function sendingOf(inputs: ResolverInputs): Form8840Sending {
  const federalReturn = inputs.decisionByKey.get(FEDERAL_RETURN_KEY);
  if (federalReturn === false) return "by_itself";
  return federalReturn === true ? "with_form_1040" : "waiting";
}

/* The answers each printed claim still lacks: the fact keys to ask again. */
function waitingFor(claims: CloserConnectionFact[], sending: Form8840Sending): string[] {
  const needsAddress = (claim: CloserConnectionFact) =>
    sending === "by_itself" && claim.value.addressInCountryOfResidence === undefined;
  return claims
    .filter((claim) => claim.missing.length > 0 || needsAddress(claim))
    .map((claim) => claim.key);
}

/*
 * Who files: "If you are an alien individual and you meet the closer
 * connection exception to the substantial presence test, you must file Form
 * 8840" (irs-8840-form-2025::sec::who-must-file::b01), one form for each
 * person. A stated claim files unless its own answers say it needs no
 * exception or cannot have it (lines.ts, claimOutcome). A spouse's claim
 * belongs on a joint return, or is sent with the taxpayer's when no return is
 * filed. The decision still wins, both ways.
 */
export function resolve8840Info(inputs: ResolverInputs): Form8840FilingInfo {
  const sending = sendingOf(inputs);
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const claims = getCloserConnectionFacts(inputs.facts).filter(
    (claim) => claim.owner === "taxpayer" || joint || sending === "by_itself",
  );
  const general = expatriationGeneral(inputs.facts);
  const filing = claims.filter(
    (claim) =>
      claimOutcome(
        wasLprInTaxYear(general, claim.owner)
          ? { ...claim.value, lawfulPermanentResident: true }
          : claim.value,
      ).files,
  );
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8840",
    fallbacks: [
      {
        rule: `fallback: ${filing.length} closer connection claim(s) that file`,
        value: filing.length > 0,
        triggeredByFactKeys: filing.map((claim) => claim.key),
      },
    ],
  });
  if (mustFile.value !== true) return { mustFile: { "form-8840": mustFile } };
  // With the decision, every stated claim prints; without it, the claims that file.
  const printed = filing.length > 0 ? filing : claims;
  const gap =
    printed.length === 0 ? NO_CLAIM : sending === "with_form_1040" ? NONRESIDENT_RETURN : undefined;
  const asked = gap === undefined ? waitingFor(printed, sending) : [];
  return {
    mustFile: { "form-8840": mustFile },
    missingInputs: {
      "form-8840": missingInputs({
        ...Object.fromEntries(asked.map((key) => [key, undefined])),
        ...(sending === "waiting" ? { [FEDERAL_RETURN_KEY]: undefined } : {}),
      }),
    },
    form8840Claims: printed.length > 0 ? printed : undefined,
    form8840Sending: sending,
    form8840Gap: gap,
  };
}
