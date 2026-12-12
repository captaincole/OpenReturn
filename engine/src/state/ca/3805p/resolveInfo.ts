import {
  CA_EDUCATION_ABLE_DISTRIBUTION_KEYS,
  CA_RESIDENCY,
  CA_RESIDENCY_DECISION_KEY,
  RETURN_PREPARER_KEY,
  type RetirementDistributionFact,
  type ReturnPreparerFactValue,
} from "../../../facts/index.js";
import { retirementDistributionFacts } from "../../../federal/5329/partI.js";
import { resolve8853Info } from "../../../federal/8853/resolveInfo.js";
import { form8853Reaches } from "../../../federal/8853/results.js";
import {
  missingInputs,
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { earlyDistributionPart, earlyFactsOf, type EarlyDistributionPart } from "./earlyRows.js";
import type { EarlyDistributionOwner, Form3805pFilingInfo } from "./filingInfo.js";
import { msaRolloverOf } from "./msaRollover.js";
import { educationAbleOwners } from "./partII.js";

const OWNERS: EarlyDistributionOwner[] = ["taxpayer", "spouse"];

/*
 * MANUAL EDIT: the form is per person (ca-3805p-inst-2025::sec::b-who-must-file::b03,
 * "Each spouse/RDP must complete a separate form FTB 3805P"). When both spouses
 * took an early distribution two forms are needed, which the engine does not
 * print.
 */
const TWO_PEOPLE_GAP =
  "Both spouses/RDPs took an early distribution: each completes a separate FTB 3805P (ca-3805p-inst-2025::sec::b-who-must-file::b03), and the engine prints one.";

/*
 * Who files with a California return: Form 540 files, or a full-year resident
 * who does not file one: "If you are not required to file Form 540 or Form
 * 540NR, but have to file form FTB 3805P as described in General Information B,
 * Who Must File, you must still complete and file this form"
 * (ca-3805p-inst-2025::sec::c-when-and-where-to-file::b01). None on a
 * federal-only return (as FTB 3532).
 */
function californiaFiler(inputs: ResolverInputs): { value: boolean; label: string } {
  const files540 = inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true;
  const resident = inputs.decisionByKey.get(CA_RESIDENCY_DECISION_KEY) === CA_RESIDENCY.fullYear;
  return {
    value: files540 || resident,
    label: files540 ? "Form 540 files" : `full-year resident (${resident})`,
  };
}

/* Part I files unless every amount was rolled over or is not subject: "a full rollover leaves nothing in income" (::b02). */
const partIFiles = (part: EarlyDistributionPart | undefined): boolean =>
  part !== undefined &&
  (part.status !== "rows" || part.rows.length > 0 || part.invalidExceptionKeys.length > 0);

/* Who files (ca-3805p-inst-2025::sec::b-who-must-file::b01): one fallback for each part. */
function mustFileFallbacks(
  inputs: ResolverInputs,
  early: RetirementDistributionFact[],
  part: EarlyDistributionPart | undefined,
  educationOwners: EarlyDistributionOwner[],
): MustFileFallback[] {
  const california = californiaFiler(inputs);
  const decisionKeys = ["decisions.scope.must_file_ca_540", CA_RESIDENCY_DECISION_KEY];
  return [
    {
      rule: `fallback: ${california.label}, ${early.length} early distribution(s), Part I ${part?.status ?? "none"}`,
      value: california.value && partIFiles(part),
      triggeredByFactKeys: early.map((fact) => fact.sourceFact.key),
      triggeredByDecisionKeys: decisionKeys,
    },
    {
      /*
       * Part III: a taxable Archer MSA distribution or a Medicare Advantage MSA
       * tax on Form 8853, or an Archer MSA rollover on line 6b, which
       * California taxes: "If you have an amount on federal Form 8853, line 6b
       * due to an MSA rollover to an HSA, then you must include this amount in
       * line 9" (ca-3805p-inst-2025::sec::part-iii-additional-tax-on-distributions-from-archer-and-medicare-advantage-medical-savings-accounts-msas::b01;
       * R&TC 17215.1: IRC 220(f)(5) "shall not apply").
       */
      rule: `fallback: Form 8853 line 6b, 8 or 13b, ${california.label}`,
      value:
        california.value &&
        form8853Reaches(resolve8853Info(inputs), [
          "0.line.6b_rollovers_excess_withdrawn",
          "0.line.8_taxable_archer_msa_distributions",
          "0.line.13b_additional_50_tax",
        ]),
    },
    {
      /*
       * Part II: "Received and owe tax on distributions from Coverdell ... QTPs,
       * or ABLE accounts in excess of amounts spent" (::b01). The form files so
       * that its Part II gap shows (partII.ts).
       */
      rule: `fallback: ${california.label}, an amount from a Coverdell ESA, QTP or ABLE account stated in California income (${educationOwners.join(", ") || "none"})`,
      value: california.value && educationOwners.length > 0,
      triggeredByFactKeys: educationOwners.map((each) => CA_EDUCATION_ABLE_DISTRIBUTION_KEYS[each]),
      triggeredByDecisionKeys: decisionKeys,
    },
  ];
}

/* The keys Cade asks for: the Roth IRA answers, and a stated exception to ask again. */
function partIMissing(part: EarlyDistributionPart | undefined): string[] {
  if (part?.status === "waits") return part.missingKeys;
  return part?.status === "rows" ? part.invalidExceptionKeys : [];
}

export function resolve3805pInfo(inputs: ResolverInputs): Form3805pFilingInfo {
  const facts = retirementDistributionFacts(inputs);
  const earlyByOwner = OWNERS.map((owner) => earlyFactsOf(inputs, owner, facts));
  const people = OWNERS.filter((_, index) => earlyByOwner[index].length > 0);
  const owner = people.length === 1 ? people[0] : undefined;
  const part: EarlyDistributionPart | undefined =
    people.length === 0
      ? undefined
      : owner === undefined
        ? { status: "gap", reason: TWO_PEOPLE_GAP }
        : earlyDistributionPart(inputs, owner, facts);
  const educationOwners = educationAbleOwners(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_3805p",
    fallbacks: mustFileFallbacks(inputs, earlyByOwner.flat(), part, educationOwners),
  });
  const line6b = resolve8853Info(inputs).form8853Lines?.["0.line.6b_rollovers_excess_withdrawn"];
  const msa =
    resolution.value === true && typeof line6b === "number"
      ? msaRolloverOf(inputs, line6b)
      : { missing: [] };
  return {
    mustFile: { "form-3805p": resolution },
    missingInputs: {
      "form-3805p": missingInputs(
        Object.fromEntries([...partIMissing(part), ...msa.missing].map((key) => [key, undefined])),
      ),
    },
    msaRollover: msa.rollover,
    earlyDistributionPart: part,
    earlyDistributionOwner: owner,
    earlyDistributionOwners: people,
    educationAbleOwners: educationOwners,
    paidPreparer: paidPreparer(inputs),
  };
}

/* The stated paid preparer; undefined on a self-prepared return. */
function paidPreparer(inputs: ResolverInputs): ReturnPreparerFactValue | undefined {
  const value = inputs.factByKey.get(RETURN_PREPARER_KEY);
  return typeof value === "object" && value !== null
    ? (value as ReturnPreparerFactValue)
    : undefined;
}
