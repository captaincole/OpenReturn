import {
  getArmedForcesMoveFacts,
  isW2FactKey,
  makeArmedForcesMoveFactKey,
  type ArmedForcesMoveFact,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { factsInCategory, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form3903FilingInfo } from "./filingInfo.js";
import {
  excessReimbursements,
  form3903Lines,
  movingExpenseDeduction,
  namesBothVehicleMethods,
  travelExpenses,
  type Form3903Lines,
} from "./lines.js";

/* W-2 box 12 code P: excludable moving expense reimbursements (irs-w2w3-inst-2025::sec::specific-instructions-for-form-w-2::b31). */
const MOVING_REIMBURSEMENT_CODE = "P";

const ONE_COPY =
  "Each move files its own Form 3903 (irs-3903-inst-2025::sec::purpose-of-form::b01); the engine prints one copy, so a return with more than one move needs a preparer for the forms.";
const BOTH_METHODS =
  "The move states both vehicle methods (miles and gas and oil); line 2 takes one (irs-3903-inst-2025::sec::line-2::b01), and the engine does not choose.";
const SPLIT_CODE_P =
  "More than one move, and a move does not state its government reimbursements: the W-2 box 12 code P total cannot be split among the Forms 3903.";

/* The code P amounts on every W-2 of the return, cents kept; 0 with none. FTB 3913 line 4 reads it too. */
export function codePTotal(inputs: ResolverInputs): number {
  const entries = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .flatMap((row) => (row.value as W2FactValue).box12 ?? [])
    .filter((entry) => entry.code.toUpperCase() === MOVING_REIMBURSEMENT_CODE);
  return sum(...entries.map((entry) => entry.amount));
}

/*
 * One move's Form 3903, or why it cannot be figured. Line 4 is the stated
 * amount; else the code P total, which belongs to the move only when it is the
 * return's one move (irs-3903-inst-2025::sec::line-4::b01: "This excluded amount
 * should be identified on Form W-2, box 12, with code P").
 */
function moveForm(move: ArmedForcesMoveFact, codeP: number | undefined): Form3903Lines | string {
  const { value } = move;
  if (namesBothVehicleMethods(value.travel)) return BOTH_METHODS;
  const governmentReimbursements = value.governmentReimbursements ?? codeP;
  if (governmentReimbursements === undefined) return SPLIT_CODE_P;
  return form3903Lines({
    householdGoods: value.householdGoods,
    travel: travelExpenses(value.travel),
    governmentReimbursements,
    excludedAllowances: value.excludedAllowances,
  });
}

const CODE_P_NO_MOVE =
  "W-2 box 12 code P reports moving reimbursements, and no move fact states the move: Form 3903 line 5 and the reimbursements over the moving expenses on Form 1040 line 1h (irs-3903-inst-2025::sec::line-5::b01) wait for it.";

/* The answer a return with code P and no move fact asks for: the move. */
export const CODE_P_MOVE_KEY = makeArmedForcesMoveFactKey("move");

/*
 * Form 1040 line 1h for the moves the member does not certify: "there shall be
 * included in gross income ... any amount received ... as a payment for or
 * reimbursement of expenses of moving" (26 U.S.C. 82; Treas. Reg. 1.82-1(a)(1)),
 * and the exclusion of section 132(a)(6) is only for a certified move
 * (132(g)(2)). Each move's stated government reimbursements, or the code P
 * total when it is the return's one move. A string when code P cannot be split.
 */
function uncertifiedIncome(
  moves: ReadonlyArray<ArmedForcesMoveFact>,
  codeP: number | undefined,
): number | string {
  const amounts = moves.map((move) => move.value.governmentReimbursements ?? codeP);
  if (amounts.includes(undefined)) return SPLIT_CODE_P;
  return sum(...amounts);
}

/* The certified moves' excess and the uncertified moves' income: blank when neither has an amount. */
const withUncertified = (excess: number | undefined, extra: number) =>
  extra > 0 ? sum(excess, extra) : excess;

/*
 * Who files: a member of the Armed Forces on active duty who moves by a military
 * order because of a permanent change of station
 * (irs-3903-inst-2025::sec::purpose-of-form::b01). A move fact the member
 * certifies files the form; so does W-2 box 12 code P with no move fact, which
 * asks for the move (CODE_P_MOVE_KEY). The explicit decision still wins. A move
 * the member does not certify files no form, and its reimbursements are line
 * 1h income (uncertifiedIncome).
 */
export function resolve3903Info(inputs: ResolverInputs): Form3903FilingInfo {
  const allMoves = getArmedForcesMoveFacts(inputs.facts);
  const moves = allMoves.filter((move) => move.value.certifiesRequirements === true);
  const uncertified = allMoves.filter((move) => move.value.certifiesRequirements !== true);
  const codePOfOneMove = allMoves.length === 1 ? codePTotal(inputs) : undefined;
  const codePWithoutMove = allMoves.length === 0 && codePTotal(inputs) > 0;
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_3903",
    fallbacks: [
      {
        rule: `fallback: ${moves.length} certified Armed Forces move(s); W-2 code P with no move fact: ${codePWithoutMove}`,
        value: moves.length > 0 || codePWithoutMove,
        triggeredByFactKeys: moves.map((move) => move.key),
      },
    ],
  });
  const extra = uncertifiedIncome(uncertified, codePOfOneMove);
  const filed = { mustFile: { "form-3903": mustFile } };
  if (codePWithoutMove) {
    const files = mustFile.value === true;
    return {
      ...filed,
      missingInputs: { "form-3903": files ? [CODE_P_MOVE_KEY] : [] },
      movingTotalsGap: CODE_P_NO_MOVE,
    };
  }
  if (typeof extra === "string") return { ...filed, movingTotalsGap: extra };
  const uncertifiedOnly = { ...filed, movingReimbursementExcess: extra > 0 ? extra : undefined };
  if (mustFile.value !== true || moves.length === 0) return uncertifiedOnly;
  const forms = moves.map((move) => moveForm(move, codePOfOneMove));
  const gap = forms.find((form): form is string => typeof form === "string");
  const figured = forms.filter((form): form is Form3903Lines => typeof form !== "string");
  const printed = moves.length === 1 ? figured[0] : undefined;
  return {
    ...filed,
    form3903: printed,
    form3903Gap: moves.length > 1 ? ONE_COPY : gap,
    movingTotalsGap: gap,
    movingExpenseDeduction: gap ? undefined : movingExpenseDeduction(figured),
    movingReimbursementExcess: gap
      ? undefined
      : withUncertified(excessReimbursements(figured), extra),
  };
}
