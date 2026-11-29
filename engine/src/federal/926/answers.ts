/*
 * The answers a filed Form 926 needs, from one transfer fact
 * (facts/kinds/foreignCorporationTransfer.ts): which are missing, and the
 * complete transfer the rules read once none is.
 */

import type {
  ForeignCorporationTransferAnswers,
  ForeignCorporationTransferFactValue,
  TransfereeCorporation,
  TransferredCash,
  TransferredIntangible,
  TransferredProperty,
  TransferringPartnership,
  TwentyYearInclusion,
} from "../../facts/index.js";
import {
  anyIndefinite,
  anyOverTwentyYears,
  hasBuiltInLoss,
  type Intangible,
  type Property,
} from "./lines.js";

/* A transfer with every answer the form reads. */
export interface CompleteTransfer extends Omit<
  ForeignCorporationTransferFactValue,
  "owner" | "property" | "intangibles"
> {
  property: Property[];
  intangibles: Intangible[];
}

type Check = [string, unknown];

const missingOf = (checks: Check[]): string[] =>
  checks.filter(([, answer]) => answer === undefined).map(([name]) => name);

const prefixed = (prefix: string, names: string[]) => names.map((name) => `${prefix}.${name}`);

/* Part II: line 5b is "required ... only in cases where no EIN was entered on line 5a" (part-ii-transferee::b01). */
function transfereeMissing(transferee: Partial<TransfereeCorporation>): string[] {
  const identified = transferee.identifyingNumber ?? transferee.referenceIdNumber;
  return prefixed(
    "transferee",
    missingOf([
      ["name", transferee.name],
      ["identifyingNumber or referenceIdNumber", identified],
      ["address", transferee.address],
      ["countryCode", transferee.countryCode],
      ["foreignLawCharacterization", transferee.foreignLawCharacterization],
      ["controlledForeignCorporation", transferee.controlledForeignCorporation],
      ["domesticCorporationIsUsShareholder", transferee.domesticCorporationIsUsShareholder],
    ]),
  );
}

function partnershipMissing(partnership: Partial<TransferringPartnership> | undefined): string[] {
  if (partnership === undefined) return [];
  return prefixed(
    "partnership",
    missingOf([
      ["name", partnership.name],
      ["ein", partnership.ein],
      ["partnerPickedUpProRataGain", partnership.partnerPickedUpProRataGain],
      ["disposingEntireInterest", partnership.disposingEntireInterest],
      [
        "disposingTradedLimitedPartnershipInterest",
        partnership.disposingTradedLimitedPartnershipInterest,
      ],
    ]),
  );
}

function cashMissing(cash: Partial<TransferredCash> | undefined): string[] {
  if (cash === undefined) return [];
  return prefixed(
    "cash",
    missingOf([
      ["transferDate", cash.transferDate],
      ["amount", cash.amount],
    ]),
  );
}

/* Stock with a gain states it; stock under a gain recognition agreement (line 11 "Yes") describes its issuer (line-11-2::b01). */
function propertyMissing(property: Partial<TransferredProperty>, lineElevenYes: boolean): string[] {
  const base = missingOf([
    ["kind", property.kind],
    ["transferDate", property.transferDate],
    ["description", property.description],
    ["fairMarketValue", property.fairMarketValue],
    ["basis", property.basis],
  ]);
  if (base.length > 0 || property.kind !== "stock_or_securities") return base;
  const loss = hasBuiltInLoss(property as Property);
  return missingOf([
    ["gainRecognized", loss ? 0 : property.gainRecognized],
    ["issuerDescription", lineElevenYes ? property.issuerDescription : ""],
  ]);
}

/* Stands for the useful life when it is indefinite: the answer is present. */
const INDEFINITE_ANSWER = "indefinite";

/* Section C columns (a) to (f), and the Supplemental explanations of columns (d) and (f) (line-11-2::b03). */
function intangibleMissing(intangible: Partial<TransferredIntangible>): string[] {
  const life =
    intangible.indefiniteUsefulLife === true ? INDEFINITE_ANSWER : intangible.usefulLifeYears;
  const inclusion = intangible.incomeInclusion;
  const explained = inclusion !== undefined && inclusion > 0;
  return missingOf([
    ["transferDate", intangible.transferDate],
    ["description", intangible.description],
    ["usefulLifeYears or indefiniteUsefulLife", life],
    ["armsLengthPrice", intangible.armsLengthPrice],
    ["basis", intangible.basis],
    ["incomeInclusion", inclusion],
    ["armsLengthPriceExplanation", intangible.armsLengthPriceExplanation],
    ["incomeInclusionExplanation", explained ? intangible.incomeInclusionExplanation : ""],
  ]);
}

/* Lines 14c and 14d: asked when an intangible's life is over 20 years or indefinite; the explanations with a "Yes" (line-14c-2::b01, line-14d::b01). */
function twentyYearMissing(
  intangibles: Array<Partial<TransferredIntangible>>,
  inclusion: Partial<TwentyYearInclusion> | undefined,
): string[] {
  const asked =
    anyOverTwentyYears(intangibles as Intangible[]) || anyIndefinite(intangibles as Intangible[]);
  if (!asked) return [];
  if (inclusion?.chosen !== true)
    return missingOf([["twentyYearInclusion.chosen", inclusion?.chosen]]);
  return prefixed(
    "twentyYearInclusion",
    missingOf([
      ["incomeBeyondTwentyYears", inclusion.incomeBeyondTwentyYears],
      ["rateExplanation", inclusion.rateExplanation],
      ["estimateExplanation", inclusion.estimateExplanation],
    ]),
  );
}

const rowsMissing = <T>(rows: T[], name: string, check: (row: T) => string[]) =>
  rows.flatMap((row, index) => prefixed(`${name}[${index}]`, check(row)));

/*
 * DECISION (2026-11-29, by the author, 926-2): when cash is the only
 * property, the Supplemental section is skipped, so its descriptions are not
 * asked. Line 10: "If 'Yes,' skip the remainder of Part III and go to Part
 * IV" (irs-926-face-2025::sec::face-part-iii::b01; line-10::b01). The
 * Supplemental section: "Provide a general description of the transfer"
 * (supplemental-part-iii::b01), a section at the end of Part III. The form's
 * own order of lines decides.
 */
function partThreeMissing(answers: ForeignCorporationTransferAnswers, lineElevenYes: boolean) {
  const property = answers.property ?? [];
  const intangibles = answers.intangibles ?? [];
  const nothing = answers.cash === undefined && property.length + intangibles.length === 0;
  if (nothing) return ["cash, property or intangibles"];
  if (property.length + intangibles.length === 0) return cashMissing(answers.cash);
  return [
    ...cashMissing(answers.cash),
    ...rowsMissing(property, "property", (row) => propertyMissing(row, lineElevenYes)),
    ...rowsMissing(intangibles, "intangibles", intangibleMissing),
    ...twentyYearMissing(intangibles, answers.twentyYearInclusion),
    ...missingOf([
      ["foreignBranchAssetsTransferred", answers.foreignBranchAssetsTransferred],
      ["platformContribution", intangibles.length > 0 ? answers.platformContribution : false],
      ["transferDescription", answers.transferDescription],
      ["considerationDescription", answers.considerationDescription],
    ]),
  ];
}

/* Every answer the form needs and the fact lacks. */
export function missingTransferAnswers(
  answers: ForeignCorporationTransferAnswers,
  lineElevenYes: boolean,
): string[] {
  return [
    ...transfereeMissing(answers.transferee),
    ...partnershipMissing(answers.partnership),
    ...partThreeMissing(answers, lineElevenYes),
    ...missingOf([
      ["interestBeforePercent", answers.interestBeforePercent],
      ["interestAfterPercent", answers.interestAfterPercent],
      ["nonrecognitionTransaction", answers.nonrecognitionTransaction],
      ["gainUnderSection904f3", answers.gainUnderSection904f3],
      ["gainUnderSection904f5F", answers.gainUnderSection904f5F],
      ["exchangeGainUnderSection987", answers.exchangeGainUnderSection987],
      ["entityClassificationChange", answers.entityClassificationChange],
    ]),
  ];
}

/* The answers as a complete transfer, once missingTransferAnswers finds none. */
export const completeTransferOf = (answers: ForeignCorporationTransferAnswers): CompleteTransfer =>
  ({
    ...answers,
    property: answers.property ?? [],
    intangibles: answers.intangibles ?? [],
  }) as CompleteTransfer;
