import { readBusinessPropertySaleFacts, RENTAL_KEYS, SPOUSE_KEYS } from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { passiveOwnBusinessUses } from "../3800/ownBusinessUse.js";
import { form3800SourcesOf } from "../3800/sources.js";
import { resolve4835Info } from "../4835/resolveInfo.js";
import { resolve8582Info } from "../8582/resolveInfo.js";
import { electricVehicleCarryoversOf } from "../8834/resolveInfo.js";
import { electionsToAsk } from "./basisIncrease.js";
import type { Form8582CRFilingInfo } from "./filingInfo.js";
import { worksheetOf, type PassiveSource } from "./worksheets.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8582_cr";

/* A passive source with a credit, a transfer or a carryover: the form takes it (worksheets.ts). */
function hasPassiveCredit(source: PassiveSource): boolean {
  if (!source.passive) return false;
  if ("originYear" in source) return source.amount !== 0;
  return source.amount !== 0 || source.transfer !== undefined;
}

/*
 * A stated passive credit whose activity does not yet choose its worksheet:
 * the fact is asked again (the activity is part of it). A K-1 credit's
 * activity comes from the K-1 and its holding (3800/sources.ts).
 */
const activityMissing = (source: PassiveSource) =>
  source.activity === undefined ||
  (source.activity.publiclyTradedPartnership !== true &&
    worksheetOf(source.line, source.activity, false) === undefined);

/*
 * Line 6 without Form 8582 counts a passive farm rental's net income
 * (returnInputs.ts): a farm rental whose passive answer is not known asks
 * whether the taxpayer was a real estate professional (Form 4835 asks it only
 * for a loss, or while Form 8582 files).
 */
function farmRentalAnswers(inputs: ResolverInputs): string[] {
  if (resolve8582Info(inputs).mustFile?.["form-8582"]?.value === true) return [];
  const farms = resolve4835Info(inputs).farmRentals ?? [];
  const unknown = farms.some((farm) => farm.nonpassive === undefined && farm.net !== undefined);
  const stated = inputs.factByKey.get(RENTAL_KEYS.realEstateProfessional);
  return unknown && stated === undefined ? [RENTAL_KEYS.realEstateProfessional] : [];
}

/*
 * Who files: "Form 8582-CR is filed by individuals, estates, and trusts with
 * any of the following credits from passive activities. • General business
 * credits." (irs-8582cr-inst-2025::sec::who-must-file::b01). The credits are
 * Form 3800's passive sources: a stated credit or carryover marked passive, or
 * a K-1 credit of a passive activity. "• Qualified plug-in electric and
 * electric vehicle credit" is carried forward only: a prior year unallowed
 * credit stated for Form 8834 (federal/8834/resolveInfo.ts). The explicit
 * decision still wins.
 */
export function resolve8582CRInfo(inputs: ResolverInputs): Form8582CRFilingInfo {
  const { sources } = form3800SourcesOf(inputs);
  const passive: PassiveSource[] = [
    ...sources.current.map((source) => source.credit),
    ...sources.carryovers,
    ...electricVehicleCarryoversOf(inputs),
  ].filter(hasPassiveCredit);
  // The taxpayer's own vehicles and chargers in a passive activity (3800/ownBusinessUse.ts).
  const ownKeys = passiveOwnBusinessUses(inputs.facts).map((use) => use.key);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${passive.length + ownKeys.length} passive general business credit(s) or prior year unallowed credit(s)`,
        value: passive.length + ownKeys.length > 0,
        triggeredByFactKeys: [...new Set([...passive.map((source) => source.key), ...ownKeys])],
      },
    ],
  });
  const filed = { mustFile: { "form-8582-cr": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-8582-cr": [] } };
  const separate = filingStatusOf(inputs) === "married_filing_separately";
  const livedApart = inputs.factByKey.get(SPOUSE_KEYS.livedApartAllYear) as boolean | undefined;
  const missingActivities = passive.filter(activityMissing).map((source) => source.key);
  // Part VI: an election names the Form 4797 sale whose basis it raises (basisIncrease.ts).
  const saleKeys = new Set(
    readBusinessPropertySaleFacts(inputs.facts).sales.map((sale) => sale.key),
  );
  const elections = electionsToAsk(inputs.facts, saleKeys);
  return {
    ...filed,
    missingInputs: {
      "form-8582-cr": missingInputs({
        ...Object.fromEntries([...missingActivities, ...elections].map((key) => [key, undefined])),
        ...Object.fromEntries(farmRentalAnswers(inputs).map((key) => [key, undefined])),
        // The MFS caution: living with the spouse at any time skips Parts II to IV (face-part-i::b02).
        ...(separate ? { [SPOUSE_KEYS.livedApartAllYear]: livedApart } : {}),
      }),
    },
  };
}
