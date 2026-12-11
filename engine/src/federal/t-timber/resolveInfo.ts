import {
  hasTimberFacts,
  readTimberFacts,
  TIMBER_SECTION_631A_KEY,
  type TimberFacts,
} from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { formTFigures, section631aOf } from "./figures.js";
import type { FormTTimberFilingInfo } from "./filingInfo.js";
import { waitsForFmvDecrease } from "./lines.js";
import { line24dReceipt, needsFilingStatus, reforestationLines } from "./reforestation.js";

const FILING_STATUS_KEY = "decisions.scope.filing_status";

/*
 * The facts that make Form T file: "Complete and attach Form T to your income
 * tax return only if you: Claim a deduction for depletion of timber, Elect
 * under section 631(a) to treat the cutting of timber as a sale or exchange,
 * or Make an outright sale of timber under section 631(b)"; "You are not
 * required to file Form T if you only have an occasional sale of timber (one
 * or two sales every 3 or 4 years)" (irs-t-timber-inst-2025::sec::who-must-file::b01).
 * Timber cut from an account is the depletion or the section 631(a) cutting;
 * a malformed timber fact files the form too, so its gap shows.
 */
function filingTriggers(timber: TimberFacts): string[] {
  const cut = timber.accounts.filter((account) => (account.value.quantityCut ?? 0) > 0);
  const outright = timber.sales.filter(
    (sale) => sale.value.section631bOutrightSale && sale.value.occasionalSale !== true,
  );
  return [...cut, ...outright].map((item) => item.key).concat(timber.malformedKeys);
}

/*
 * Part II line 14 of an account that lost timber takes the decrease in the
 * block's FMV (irs-t-timber-inst-2025::sec::lines-1-through-6::b01); an account
 * that does not state it waits, and its fact is asked again.
 */
const accountsWaitingForFmv = (timber: TimberFacts): string[] =>
  timber.accounts
    .filter(({ value }) =>
      waitsForFmvDecrease({ lost: value.quantityLost, fmvDecrease: value.casualtyFmvDecrease }),
    )
    .map((account) => account.key);

/*
 * Who files: the explicit decision, else the facts above. When the form files,
 * "complete all the parts of the form that apply" (who-must-file::b01), so
 * every timber fact prints. Part IV reaches Schedule 1 line 24d whether or not
 * the form files: without Form T a statement carries the same information
 * (irs-pub-225-2025::sec::capital-expenses::b07).
 */
export function resolveTTimberInfo(inputs: ResolverInputs): FormTTimberFilingInfo {
  const timber = readTimberFacts(inputs.facts);
  const triggers = filingTriggers(timber);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_t_timber",
    fallbacks: [
      {
        rule: `fallback: ${triggers.length} timber account(s) with timber cut, section 631(b) outright sale(s) that are not occasional, or malformed timber answers`,
        value: triggers.length > 0,
        triggeredByFactKeys: triggers,
      },
    ],
  });
  const filed = { mustFile: { "form-t-timber": mustFile } };
  const stands = timber.stands.map((stand) => stand.value);
  const status = filingStatusOf(inputs);
  const waitsForStatus = needsFilingStatus(stands);
  const mfs = status === undefined ? undefined : status === "married_filing_separately";
  const figures = formTFigures(timber, mfs);
  const malformedStand = timber.malformedKeys.some((key) => key.startsWith("timber.stand."));
  const reforestation =
    figures.reforestation ??
    (!malformedStand && stands.length > 0 ? reforestationLines(stands, mfs) : undefined);
  const line24d = malformedStand
    ? { kind: "gap" as const, reason: figures.gap ?? "A timber stand answer is not well formed." }
    : reforestation === undefined
      ? undefined
      : line24dReceipt(timber.stands, reforestation);
  return {
    ...filed,
    missingInputs: {
      "form-t-timber": [
        ...(waitsForStatus ? missingInputs({ [FILING_STATUS_KEY]: status }) : []),
        ...(mustFile.value === true ? accountsWaitingForFmv(timber) : []),
        // Accounts that state different section 631(a) answers ask the return's one answer (figures.ts).
        ...(section631aOf(timber) === "waits" ? [TIMBER_SECTION_631A_KEY] : []),
      ],
    },
    formT: hasTimberFacts(timber) ? figures : undefined,
    formTLine24d: line24d,
  };
}
