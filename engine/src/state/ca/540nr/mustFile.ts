/*
 * Who files Form 540NR. Form 540's resolver reads it too: a return that files
 * Form 540NR does not file Form 540 (ca-540nr-booklet-2025::sec::which-form-to-use::b01:
 * "Use Form 540NR if either you or your spouse/RDP were a nonresident or
 * part-year resident in taxable year 2025"). This file imports no form, so
 * that resolver can read it.
 */

import {
  CA_COMPETES_KEYS,
  CA_HISTORIC_REHAB_KEYS,
  CA_RESIDENCY,
  CA_RESIDENCY_DECISION_KEY,
  getGamblingWinningsFacts,
  getNonemployeeCompensationFacts,
  getPaymentTransactionsFacts,
  isInterestFactKey,
  isMiscIncomeFactKey,
  isRetirementDistributionFactKey,
  isW2FactKey,
  readCaCaliforniaAmounts,
} from "../../../facts/index.js";
import type { MustFileResolution } from "../../../filingInfo.js";
import { factsInCategory, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";

export const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";
const FORM_540_KEY = "decisions.scope.must_file_ca_540";

type Boxes = Record<string, unknown>;

/*
 * A state box that names California: "CA", or "CA" and the payer's state ID
 * ("CA 123-4567-8", "CA/123456789"), the rule lines 12 and 81 read the same
 * boxes by (resolveInfo.ts, state/ca/540/withholding.ts).
 */
const CALIFORNIA = "CA";
const namesCalifornia = (state: unknown) =>
  typeof state === "string" && state.trim().toUpperCase().startsWith(CALIFORNIA);
const aboveZero = (amount: unknown) => typeof amount === "number" && amount > 0;

/* An information return's state box, and its California income and California tax withheld boxes. */
interface StateBoxes {
  state: string;
  amounts: string[];
}

/* A form whose state box names California with an amount above 0 in one of its amount boxes. */
const showsCaliforniaAmount = (form: Boxes, boxes: StateBoxes) =>
  namesCalifornia(form[boxes.state]) && boxes.amounts.some((box) => aboveZero(form[box]));

const valuesOf = (rows: ReadonlyArray<{ value: unknown }>) => rows.map((row) => row.value as Boxes);
const keyed = (inputs: ResolverInputs, category: string, isKey: (key: string) => boolean) =>
  valuesOf(factsInCategory(inputs, category).filter((row) => isKey(row.key)));

/*
 * The forms with a state box, and the boxes that hold California income or
 * California tax withheld: W-2 boxes 15 to 17, W-2G 13 to 15, 1099-INT 15 and
 * 17, 1099-MISC 16 to 18, 1099-K 6 and 8, 1099-NEC 5 to 7, 1099-R 14 to 16
 * (the forms' state boxes, as state/ca/540/withholding.ts reads them).
 */
function californiaForms(inputs: ResolverInputs): Array<[Boxes[], StateBoxes]> {
  return [
    [keyed(inputs, "wages", isW2FactKey), { state: "box15", amounts: ["box16", "box17"] }],
    [
      getGamblingWinningsFacts(inputs.facts) as unknown as Boxes[],
      { state: "box13", amounts: ["box14", "box15"] },
    ],
    [keyed(inputs, "investment_income", isInterestFactKey), { state: "box15", amounts: ["box17"] }],
    [keyed(inputs, "other", isMiscIncomeFactKey), { state: "box17", amounts: ["box18", "box16"] }],
    [valuesOf(getPaymentTransactionsFacts(inputs.facts)), { state: "box6", amounts: ["box8"] }],
    [
      valuesOf(getNonemployeeCompensationFacts(inputs.facts)),
      { state: "box6", amounts: ["box7", "box5"] },
    ],
    [
      keyed(inputs, "retirement", isRetirementDistributionFactKey),
      { state: "box15", amounts: ["box16", "box14"] },
    ],
  ];
}

/*
 * A nonresident has California-source income in sight when a stated
 * California amount is above 0, or a W-2 or an information return names
 * California with California income or California tax withheld: "If you are
 * a nonresident of California and received income in 2025 with sources in
 * California, go to Step 1" (ca-540nr-booklet-2025::sec::do-i-have-to-file::b01).
 * The forms matter because column E is asked only once Form 540NR files.
 */
function hasCaliforniaIncome(inputs: ResolverInputs): boolean {
  const stated = Object.values(readCaCaliforniaAmounts(inputs.facts)).some(aboveZero);
  return (
    stated ||
    californiaForms(inputs).some(([forms, boxes]) =>
      forms.some((form) => showsCaliforniaAmount(form, boxes)),
    )
  );
}

/* A stated amount above 0, or one not stated yet. */
const notZero = (amount: unknown) => typeof amount !== "number" || amount > 0;

/*
 * "If you have a tax liability for 2025 or owe any of the following taxes for
 * 2025, you must file Form 540NR ... Recapture taxes"
 * (ca-540nr-booklet-2025::sec::other-situations-when-you-must-file::b01): the
 * recapture of FTB 3835 (line 7, the credit allowed before) and of FTB 3531
 * (line 10b, the recaptured credit used before), both on Form 540NR line 73.
 */
function owesCreditRecapture(inputs: ResolverInputs): boolean {
  const rehab = inputs.factByKey.get(CA_HISTORIC_REHAB_KEYS.recapture) as Boxes | undefined;
  const competes = inputs.factByKey.get(CA_COMPETES_KEYS.recapture) as Boxes | undefined;
  return (
    (rehab !== undefined && notZero(rehab.creditAllowed)) ||
    (competes !== undefined && notZero(competes.previouslyUsed))
  );
}

/*
 * The explicit decision decides. Without it, a part-year resident, or a
 * nonresident with California-source income or a credit recapture, is asked: the filing requirement
 * compares gross income and AGI from all sources under California law with the
 * booklet's charts (ca-540nr-booklet-2025::sec::do-i-have-to-file::b01, Steps 1
 * to 4), amounts the resolver cannot see, so Cade decides it. Anyone else does
 * not file: the engine does not test residency, and a nonresident with no
 * California-source income and no recapture has nothing for California to tax
 * (::how-nonresidents-and-part-year-residents-are-taxed::b01).
 */
export function form540NRMustFile(inputs: ResolverInputs): MustFileResolution {
  const explicit = inputs.decisionByKey.get(MUST_FILE_540NR_KEY);
  const residency = inputs.decisionByKey.get(CA_RESIDENCY_DECISION_KEY);
  const derivation = (rule: string) => ({
    decidedBy: "engine" as const,
    rule,
    triggeredByFactKeys: [],
    triggeredByDecisionKeys: [MUST_FILE_540NR_KEY, CA_RESIDENCY_DECISION_KEY],
  });
  if (typeof explicit === "boolean") {
    return {
      decisionKey: MUST_FILE_540NR_KEY,
      value: explicit,
      derivation: derivation(`explicit decision: ${MUST_FILE_540NR_KEY} = ${explicit}`),
    };
  }
  const asks =
    residency === CA_RESIDENCY.partYear ||
    (residency === CA_RESIDENCY.nonresident &&
      (hasCaliforniaIncome(inputs) || owesCreditRecapture(inputs)));
  if (asks) return { decisionKey: MUST_FILE_540NR_KEY, value: undefined, derivation: undefined };
  return {
    decisionKey: MUST_FILE_540NR_KEY,
    value: false,
    derivation: derivation(
      `no decision, and the residency (${String(residency ?? "not stated")}) is not a part-year resident's or a nonresident's with a California amount or a credit recapture`,
    ),
  };
}

/* Form 540NR files on this return. */
export const files540NR = (inputs: ResolverInputs): boolean =>
  form540NRMustFile(inputs).value === true;

/*
 * Form 540 2EZ is filed "instead of" Form 540: a return whose decision chooses
 * it does not file Form 540 (state/ca/540-2ez/mustFile.ts, which cannot be
 * imported here: it reads files540NR).
 */
const FORM_540_2EZ_KEY = "decisions.scope.must_file_540_2ez";

function form540TwoEZInstead(): MustFileResolution {
  return {
    decisionKey: FORM_540_KEY,
    value: false,
    derivation: {
      decidedBy: "engine",
      rule: "Form 540 2EZ files instead: the return chose the short resident return",
      triggeredByFactKeys: [],
      triggeredByDecisionKeys: [FORM_540_2EZ_KEY],
    },
  };
}

/*
 * Form 540's own must-file: its explicit decision, except on a return that
 * files Form 540NR, which does not file Form 540 (which-form-to-use::b01), or
 * Form 540 2EZ. With neither, every return resolves as it did before.
 */
export function form540MustFile(inputs: ResolverInputs): MustFileResolution {
  if (!files540NR(inputs)) {
    if (inputs.decisionByKey.get(FORM_540_2EZ_KEY) === true) return form540TwoEZInstead();
    return resolveMustFile(inputs.decisionByKey, { explicitKey: FORM_540_KEY });
  }
  return {
    decisionKey: FORM_540_KEY,
    value: false,
    derivation: {
      decidedBy: "engine",
      rule: "Form 540NR files instead: a part-year resident or a nonresident files Form 540NR, not Form 540",
      triggeredByFactKeys: [],
      triggeredByDecisionKeys: [MUST_FILE_540NR_KEY, CA_RESIDENCY_DECISION_KEY],
    },
  };
}
