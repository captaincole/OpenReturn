/*
 * The shape checks of the timber facts (timber.ts). A fact that fails one is
 * malformed: Form T shows its part as a gap instead of a wrong line.
 */

type Shape = Record<string, unknown>;

const isRecord = (value: unknown): value is Shape => typeof value === "object" && value !== null;

/* A finite number of 0 or more. */
const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

/* A finite number, more or less than 0 (a correction, an other change). */
const isSigned = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const optional =
  (check: (value: unknown) => boolean) =>
  (value: unknown): boolean =>
    value === undefined || check(value);

const isText = (value: unknown): value is string => typeof value === "string" && value !== "";

/* Text lines that fit the form's lines: two for an explanation, four for a unit, six for details. */
const linesUpTo =
  (most: number) =>
  (value: unknown): boolean =>
    Array.isArray(value) && value.length <= most && value.every((line) => typeof line === "string");

const isLines = linesUpTo(2);

const isDigits = (part: string | undefined, length: number): boolean =>
  part !== undefined &&
  part.length === length &&
  [...part].every((char) => char >= "0" && char <= "9");

/* A YYYY-MM-DD date. */
export function isTimberDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const parts = value.split("-");
  return (
    parts.length === 3 && isDigits(parts[0], 4) && isDigits(parts[1], 2) && isDigits(parts[2], 2)
  );
}

const listOf =
  (check: (value: unknown) => boolean) =>
  (value: unknown): boolean =>
    value === undefined || (Array.isArray(value) && value.every(check));

const isLandRow = (value: unknown): boolean =>
  isRecord(value) && isCount(value.acres) && isCount(value.basis);

const isImprovedLand = (value: unknown): boolean =>
  isLandRow(value) && isLines((value as Shape).description);

const isUnitRow = (value: unknown): boolean =>
  isRecord(value) && isText(value.unit) && isCount(value.quantity) && isCount(value.basis);

const isImprovement = (value: unknown): boolean =>
  isUnitRow(value) && isText((value as Shape).description);

/* An acquisition row states its basis; a sale row states its basis or names its account, not both. */
function isMerchantable(row: unknown, onSale: boolean): boolean {
  if (!isRecord(row) || !isText(row.unit) || !isCount(row.quantity)) return false;
  if (!optional(isText)(row.timberAccount) || !optional(isCount)(row.basis)) return false;
  if (!onSale) return row.basis !== undefined;
  return (row.basis === undefined) !== (row.timberAccount === undefined);
}

function isPropertyBasis(value: unknown, onSale: boolean): boolean {
  if (!isRecord(value)) return false;
  return (
    optional(isLandRow)(value.forestedLand) &&
    optional(isLandRow)(value.otherLand) &&
    optional(isImprovedLand)(value.improvedLand) &&
    listOf((row) => isMerchantable(row, onSale))(value.merchantableTimber) &&
    listOf(isUnitRow)(value.premerchantableTimber) &&
    listOf(isImprovement)(value.improvements) &&
    optional(isUnitRow)(value.mineralRights)
  );
}

const isPayment = (value: unknown): boolean =>
  isRecord(value) &&
  optional(isCount)(value.cash) &&
  optional(isCount)(value.interestBearingNotes) &&
  optional(isCount)(value.nonInterestBearingNotes);

const METHODS: readonly unknown[] = ["purchase", "exchange", "gift", "inheritance"];

/* The fields lines 4-7 of Part I hold. */
const PAID_FIELDS = ["paid", "otherConsideration", "legalExpenses", "acquisitionExpenses"];

function isAcquisitionCost(value: Shape): boolean {
  const byGift = value.method === "gift" || value.method === "inheritance";
  const paidSomething = PAID_FIELDS.some((field) => value[field] !== undefined);
  if (value.payAsCutProvisions !== undefined) {
    // Lines 4-8 are left out, and so is the allocation of line 8.
    return (
      isLines(value.payAsCutProvisions) &&
      !paidSomething &&
      value.giftOrInheritanceBasis === undefined &&
      value.allocation === undefined
    );
  }
  if (value.allocation === undefined || !isPropertyBasis(value.allocation, false)) return false;
  // "For an acquisition by gift or inheritance, skip lines 4 through 7."
  if (byGift) return !paidSomething && isCount(value.giftOrInheritanceBasis);
  return value.giftOrInheritanceBasis === undefined;
}

export function isTimberAcquisition(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    isText(value.account) &&
    optional(isText)(value.location) &&
    optional(isText)(value.seller) &&
    optional(isTimberDate)(value.dateAcquired) &&
    METHODS.includes(value.method) &&
    optional(isPayment)(value.paid) &&
    optional(isCount)(value.otherConsideration) &&
    optional(isLines)(value.otherConsiderationExplanation) &&
    optional(isCount)(value.legalExpenses) &&
    optional(isCount)(value.acquisitionExpenses) &&
    optional(isText)(value.landAccount) &&
    isAcquisitionCost(value)
  );
}

const isQuantityBasis = (value: unknown): boolean =>
  isRecord(value) && isCount(value.quantity) && isCount(value.basis);

const isGrowth = (value: unknown): boolean =>
  isRecord(value) &&
  isCount(value.quantity) &&
  isCount(value.years) &&
  Number.isInteger(value.years);

/* Line 18b is stated when line 18a is Yes; its date only on a Yes. */
function isElection(value: Shape): boolean {
  if (typeof value.section631aElection !== "boolean") return false;
  if (!value.section631aElection) {
    return value.revokesSection631a === undefined && value.revocationEffectiveDate === undefined;
  }
  if (typeof value.revokesSection631a !== "boolean") return false;
  return value.revokesSection631a
    ? isTimberDate(value.revocationEffectiveDate)
    : value.revocationEffectiveDate === undefined;
}

/* The return's one section 631(a) answer (TIMBER_SECTION_631A_KEY): the election fields alone. */
export function isTimberElection(value: unknown): boolean {
  return isRecord(value) && isElection(value);
}

export function isTimberAccount(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    isText(value.name) &&
    optional(isLines)(value.nameContinued) &&
    linesUpTo(4)(value.unitOfMeasure) &&
    isQuantityBasis(value.priorYearEnd) &&
    optional(isSigned)(value.quantityCorrection) &&
    optional(isGrowth)(value.growth) &&
    optional(isQuantityBasis)(value.premerchantableTransfers) &&
    optional(isQuantityBasis)(value.deferredReforestationTransfers) &&
    optional(isCount)(value.additionToCapital) &&
    optional(isCount)(value.quantityCut) &&
    optional(isCount)(value.otherDisposalQuantity) &&
    optional(isCount)(value.quantityLost) &&
    optional(isCount)(value.casualtyFmvDecrease) &&
    optional(isCount)(value.cutSoldAsLogs) &&
    isElection(value)
  );
}

/* A pay-as-cut sale states its provisions in place of lines 5a, 5b and 6. */
function isSaleConsideration(value: Shape): boolean {
  if (value.payAsCutProvisions === undefined) return true;
  return (
    isLines(value.payAsCutProvisions) &&
    value.otherConsideration === undefined &&
    value.otherConsiderationExplanation === undefined
  );
}

export function isTimberSale(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const outright = value.section631bOutrightSale;
  return (
    isText(value.account) &&
    optional(isText)(value.location) &&
    optional(isText)(value.purchaser) &&
    optional(isTimberDate)(value.dateOfSale) &&
    optional(isPayment)(value.received) &&
    optional(isCount)(value.otherConsideration) &&
    optional(isLines)(value.otherConsiderationExplanation) &&
    isPropertyBasis(value.basis, true) &&
    optional(linesUpTo(6))(value.timberEstimateDetails) &&
    optional(isCount)(value.directSaleExpenses) &&
    typeof outright === "boolean" &&
    // The exception for an occasional sale is a question for a section 631(b) sale only.
    (outright ? typeof value.occasionalSale === "boolean" : value.occasionalSale === undefined) &&
    optional(isText)(value.landAccount) &&
    isSaleConsideration(value)
  );
}

const isActivity = (value: unknown): boolean =>
  isRecord(value) &&
  isText(value.kind) &&
  isCount(value.acres) &&
  isCount(value.expenditures) &&
  typeof value.reforestation === "boolean";

export function isTimberStand(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    isText(value.standId) &&
    (value.heldFor === "investment" || value.heldFor === "trade_or_business") &&
    Array.isArray(value.activities) &&
    value.activities.length > 0 &&
    value.activities.every(isActivity) &&
    typeof value.elects194bDeduction === "boolean" &&
    typeof value.elects194aAmortization === "boolean"
  );
}

const isSignedLand = (value: unknown): boolean =>
  isRecord(value) && isSigned(value.acres) && isSigned(value.basis);

export function isTimberLandAccount(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    isText(value.name) &&
    optional(isLines)(value.nameContinued) &&
    isLandRow(value.beginning) &&
    optional(isSignedLand)(value.otherChanges)
  );
}
