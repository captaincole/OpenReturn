/*
 * The incentive stock option spread that Form 6251 line 2i and Schedule P (540)
 * line 10 read. It comes from the Forms 3921 on file, or from the amount the
 * taxpayer stated when there is no form.
 */

import {
  AMT_KEYS,
  ISO_FORM_REQUIRED_ABOVE,
  isIsoExerciseFactKey,
  makeIsoExerciseTermsKey,
  type IsoExerciseFactValue,
  type IsoExerciseTerms,
} from "./facts/index.js";
import { atLeast, sum } from "./money.js";
import { missingInputs, num, type ResolverInputs } from "./resolverInputs.js";

export interface IsoSpread {
  /* The adjustment; undefined while unstated, while an answer is missing, or when not handled. */
  spread?: number;
  /* An exercise is on record that can bring an adjustment: the minimum tax forms file. */
  hasExercise: boolean;
  /* Forms 3921 are on file and the shares were sold in the year of exercise: not handled. */
  soldInYear: boolean;
  /* What the forms still wait for. */
  missing: string[];
}

interface FormOnFile {
  key: string;
  value: IsoExerciseFactValue;
}

/* One form: (box 4 less box 3) times box 5. Never below 0. */
const spreadOnForm = (form: IsoExerciseFactValue): number =>
  atLeast(0, (form.box4 - form.box3) * form.box5);

function formsOnFile(inputs: ResolverInputs): FormOnFile[] {
  return inputs.facts
    .filter((fact) => fact.category === "other" && isIsoExerciseFactKey(fact.key))
    .map((fact) => ({ key: fact.key, value: fact.value as IsoExerciseFactValue }));
}

const VESTING = new Set(["at_exercise", "in_year", "after_year"]);

/* The stated terms of one exercise, or undefined while they are not stated in full. */
function termsOf(inputs: ResolverInputs, key: string): IsoExerciseTerms | undefined {
  const terms = inputs.factByKey.get(makeIsoExerciseTermsKey(key)) as
    Partial<IsoExerciseTerms> | undefined;
  if (terms === undefined || terms === null || !VESTING.has(terms.vesting ?? "")) return undefined;
  if (terms.vesting === "in_year" && typeof terms.fmvPerShareWhenVested !== "number") {
    return undefined;
  }
  return terms as IsoExerciseTerms;
}

/*
 * One exercise's line 2i amount from its terms
 * (irs-6251-inst-2025::sec::line-2i-exercise-of-incentive-stock-options::b01):
 * the value when the rights first became transferable or free of the risk of
 * forfeiture (box 4 at exercise, or with the 30-day election; the stated value
 * when they vested later in 2025), less the exercise price and the amount paid
 * for the option; nothing when they did not vest by the end of 2025. Never below 0.
 */
function adjustmentOnForm(form: IsoExerciseFactValue, terms: IsoExerciseTerms): number {
  if (terms.vesting === "after_year") return 0;
  const value = terms.vesting === "in_year" ? (terms.fmvPerShareWhenVested ?? 0) : form.box4;
  return atLeast(0, (value - form.box3) * form.box5 - (terms.optionCost ?? 0));
}

/*
 * The forms' spread when the shares are held: the Form 3921 spread when every
 * exercise was vested with nothing paid for the option (the common case, one
 * answer), else each exercise from its stated terms.
 */
function heldSpread(inputs: ResolverInputs, forms: FormOnFile[]) {
  const common = inputs.factByKey.get(AMT_KEYS.isoVestedNothingPaid);
  if (common === true)
    return { spread: sum(...forms.map((form) => spreadOnForm(form.value))), missing: [] };
  if (common !== false) return { spread: undefined, missing: [AMT_KEYS.isoVestedNothingPaid] };
  const terms = forms.map((form) => ({ form, terms: termsOf(inputs, form.key) }));
  const missing = terms
    .filter((each) => each.terms === undefined)
    .map((each) => makeIsoExerciseTermsKey(each.form.key));
  if (missing.length > 0) return { spread: undefined, missing };
  return {
    spread: sum(...terms.map((each) => adjustmentOnForm(each.form.value, each.terms!))),
    missing: [],
  };
}

/* No form: the stated spread stands, and above the limit the return waits for the form. */
function statedSpread(inputs: ResolverInputs): IsoSpread {
  const spread = num(inputs, AMT_KEYS.isoExerciseSpread);
  const needsForm = (spread ?? 0) > ISO_FORM_REQUIRED_ABOVE;
  return {
    spread,
    hasExercise: (spread ?? 0) > 0,
    soldInYear: false,
    missing: [
      ...missingInputs({ [AMT_KEYS.isoExerciseSpread]: spread }),
      ...(needsForm ? [AMT_KEYS.isoForm3921] : []),
    ],
  };
}

export function resolveIsoSpread(inputs: ResolverInputs): IsoSpread {
  const forms = formsOnFile(inputs);
  if (forms.length === 0) return statedSpread(inputs);
  const held = inputs.factByKey.get(AMT_KEYS.isoSharesHeldAtYearEnd);
  if (held !== true) {
    return {
      spread: undefined,
      hasExercise: true,
      soldInYear: held === false,
      missing: held === false ? [] : [AMT_KEYS.isoSharesHeldAtYearEnd],
    };
  }
  return { ...heldSpread(inputs, forms), hasExercise: true, soldInYear: false };
}

export const ISO_SOLD_IN_YEAR_UNSUPPORTED =
  "The shares from the incentive stock option exercise (Form 3921) were sold in the year of exercise. The engine does not figure that case: it needs the sale, and a part sold needs each lot.";
