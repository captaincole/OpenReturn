import {
  hasDistributionCode,
  hsaKeysFor,
  isRetirementDistributionFactKey,
  makeRothContributionFor2020OrEarlierKey,
  makeRothIraFactKey,
  makeTraditionalIraFactKey,
  readRothIraFact,
  readTraditionalIraFact,
  ROTH_IRA_CODES,
  type IraOwner,
  type RetirementDistributionFactValue,
  type RothIraAnswers,
  type TraditionalIraFactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import {
  factsInCategory,
  missingInputs,
  num,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { rowTaxable } from "../1040/rowTaxable.js";
import { qualifiedDisasterIra } from "../8915-f/figure.js";
import {
  iraAnswers,
  iraGapOnReturn,
  type IraAnswers,
  type JointIra,
  type JointIraPerson,
} from "../schedule-1/iraAnswers.js";
import { compensationCoversBoth, contributionLimit } from "../schedule-1/iraDeduction.js";
import type { Form8606FilingInfo, IraHolder } from "./filingInfo.js";
import { line16Of, line19Of, partIIIFigures, partIIIRows } from "./partIII.js";

const OWNERS: IraOwner[] = ["taxpayer", "spouse"];
const MUST_FILE_KEY = "decisions.scope.must_file_8606";

function ownRows(inputs: ResolverInputs, owner: IraOwner): RetirementDistributionFactValue[] {
  return factsInCategory(inputs, "retirement")
    .filter((row) => isRetirementDistributionFactKey(row.key))
    .map((row) => row.value as RetirementDistributionFactValue)
    .filter((row) => (row.owner ?? "taxpayer") === owner);
}

/*
 * irs-8606-inst-2025::sec::line-7::b01, "Don't include any of the following on
 * line 7": a qualified charitable distribution (code Y); "Distributions that
 * are treated as a return of contributions under Return of IRA Contributions"
 * (code 8 for a 2025 contribution, code P for a 2024 one: "Don't report the
 * contribution or distribution on Form 8606", return-of-ira-contributions::b01,
 * b03); "Recharacterizations" (codes N and R, which a payer reports with the
 * IRA box not checked, irs-1099r-inst-2025::sec::box-7-distribution-code-s::b01).
 * An inherited IRA (code 4, a distribution to a beneficiary) is not on the
 * person's own form either: "you can't combine this basis with any basis you
 * have in your own traditional IRA(s)" (irs-pub-590b-2025::sec::traditional-iras::b05),
 * and its own Form 8606 is "for the IRA from each decedent"
 * (irs-8606-inst-2025::sec::specific-instructions::b01).
 */
const RETURNED_THIS_YEAR = "8";
const INHERITED = "4";
const QCD = "Y";
const NOT_ON_FORM_8606 = [...ROTH_IRA_CODES, QCD, RETURNED_THIS_YEAR, "P", "N", "R", INHERITED];

/*
 * The taxable part of the rows above that Form 1040 line 4b still takes: a 2025
 * contribution returned ("include the related earnings on your 2025 Form 1040
 * ... line 4b", return-of-ira-contributions::b01) and an inherited IRA's
 * distribution, box 2a as Form 1040 reads a row (rowTaxable). Line 4b adds it
 * for a Part I filer, whose traditional rows it otherwise takes from line 15c
 * (lines.ts). A code Y row keeps its own rule (the QCD, Form 1040 Exception 3).
 */
function offLine7Taxable(own: RetirementDistributionFactValue[]): number {
  const kept = own.filter(
    (row) =>
      row.box7IraSepSimple &&
      hasDistributionCode(row, [RETURNED_THIS_YEAR, INHERITED]) &&
      !hasDistributionCode(row, [...ROTH_IRA_CODES, QCD]),
  );
  return sum(...kept.map((row) => rowTaxable(row) ?? row.box1));
}

/*
 * The Part I bullets on the form: nondeductible contributions, or basis with a
 * distribution or with a conversion of part, but not all, of the IRAs.
 */
function partIApplies(ira: TraditionalIraFactValue, basis: number, line7: number): boolean {
  const partialConversion = (ira.convertedToRoth ?? 0) > 0 && (ira.yearEndValue ?? 0) > 0;
  return (
    (ira.nondeductibleContributions ?? 0) > 0 || (basis > 0 && (line7 > 0 || partialConversion))
  );
}

const WORKSHEET_WITH_DISTRIBUTION_GAP =
  "Traditional IRA contributions with a traditional IRA distribution or conversion: the IRA deduction and the taxable part depend on each other (Pub. 590-A and Pub. 590-B worksheets), which is not modeled.";

/*
 * Whether the worksheet can leave some of the person's contributions. It leaves
 * none with nobody covered by a plan, contributions within the dollar limit,
 * and W-2 wages that cover them (on a joint return, both spouses').
 */
function worksheetMayLeaveSome(answers: IraAnswers, owner: IraOwner, contributions: number) {
  const { jointIra } = answers;
  const person = jointIra?.[owner];
  const covered = jointIra
    ? jointIra.taxpayer.coveredByPlan || jointIra.spouse.coveredByPlan
    : answers.iraCoveredByPlan;
  const age50OrOlder = person ? person.age50OrOlder : answers.iraAge50OrOlder;
  const wagesCover = jointIra ? wagesCoverBoth(jointIra) : contributions <= answers.iraWages;
  return covered || contributions > contributionLimit(age50OrOlder) || !wagesCover;
}

/* On a joint return, the couple's wages alone cover every IRA contribution. */
function wagesCoverBoth({ taxpayer, spouse, notCompensation }: JointIra): boolean {
  const ofPerson = (person: JointIraPerson) => ({
    contributions: person.contributions,
    age50OrOlder: person.age50OrOlder === true,
    compensation: atLeast(0, person.wages - notCompensation),
    rothContributions: person.rothContributions ?? 0,
  });
  const rothKnown =
    taxpayer.rothContributions !== undefined && spouse.rothContributions !== undefined;
  return rothKnown && compensationCoversBoth(ofPerson(taxpayer), ofPerson(spouse));
}

/*
 * Form 8606 line 1 from the IRA Deduction Worksheet (traditionalIra.ts): when
 * only `contributions` is stated, line 1 is the worksheet's lines 10 and 11
 * less line 12 (irs-8606-inst-2025::sec::line-1::b01). The form waits for the
 * worksheet, so this decides only whether line 1 can be above 0
 * (worksheetMayLeaveSome); then the form files and line 1 reads the person's
 * own column. Line 1 is a gap exactly when Schedule 1 line 20 is, and when a
 * distribution or a conversion would make line 1 and line 20 depend on each
 * other. A spouse's contributions count on a joint return only.
 */
function worksheetLine1(
  inputs: ResolverInputs,
  owner: IraOwner,
  ira: TraditionalIraFactValue,
  line7: number,
) {
  const contributions = ira.contributions ?? 0;
  const fromWorksheet = contributions > 0 && ira.nondeductibleContributions === undefined;
  const answers = fromWorksheet ? iraAnswers(inputs) : undefined;
  const onReturn = owner === "taxpayer" || answers?.jointIra !== undefined;
  if (answers === undefined || !onReturn) return { line1FromWorksheet: false, worksheetWages: 0 };
  const gap = iraGapOnReturn(inputs, answers);
  const possible = gap !== undefined || worksheetMayLeaveSome(answers, owner, contributions);
  const linked = line7 > 0 || (ira.convertedToRoth ?? 0) > 0;
  return {
    line1FromWorksheet: possible,
    line1Gap: possible
      ? (gap ?? (linked ? WORKSHEET_WITH_DISTRIBUTION_GAP : undefined))
      : undefined,
    worksheetWages: answers.iraWages,
  };
}

/*
 * A Roth IRA distribution files the form "other than a rollover,
 * recharacterization, or return of certain contributions"
 * (irs-8606-inst-2025::sec::who-must-file::b02): the answers leave all of it
 * off line 19. Without the answers it still files, and they are asked.
 */
function rothDistributionToReport(
  rows: RetirementDistributionFactValue[],
  roth: RothIraAnswers | undefined,
): boolean {
  if (rows.length === 0) return false;
  return roth === undefined || line19Of(rows, roth) > 0;
}

function iraHolder(inputs: ResolverInputs, owner: IraOwner): IraHolder {
  const own = ownRows(inputs, owner);
  // Roth IRA rows belong to Part III (partIII.ts); code Y rows are on no line.
  const rows = own.filter(
    (row) => row.box7IraSepSimple && !hasDistributionCode(row, NOT_ON_FORM_8606),
  );
  const ira = readTraditionalIraFact(inputs.factByKey, owner);
  const rothRows = partIIIRows(own, inputs.factByKey);
  const roth = readRothIraFact(inputs.factByKey, owner);
  const gross = rows.length === 0 ? 0 : sum(...rows.map((row) => row.box1));
  const basis = (ira?.nondeductibleContributions ?? 0) + (ira?.basisPriorYears ?? 0);
  // "A one-time distribution to fund an HSA" (line-7::b01): Form 8889 line 10's amount.
  const hsaFunding = num(inputs, hsaKeysFor(owner).fundingDistribution) ?? 0;
  const off = sum(ira?.rolledOver, ira?.convertedToRoth, atLeast(0, hsaFunding));
  const line7 = atLeast(0, gross - off);
  const worksheet = ira
    ? worksheetLine1(inputs, owner, ira, line7)
    : { line1FromWorksheet: false, worksheetWages: 0 };
  const partI =
    ira !== undefined && (partIApplies(ira, basis, line7) || worksheet.line1FromWorksheet);
  const disaster = qualifiedDisasterIra(inputs, owner, { partI });
  return {
    owner,
    ira,
    iraDistributionsGross: gross,
    basis,
    line7,
    offLine7Taxable: offLine7Taxable(own),
    partI,
    ...worksheet,
    rothDistribution: rothDistributionToReport(rothRows, roth),
    rothRows,
    roth,
    qualifiedDisasterTraditional: disaster.traditional,
    qualifiedDisasterRoth: disaster.roth,
    qualifiedDisasterGap: disaster.gap,
  };
}

/*
 * irs-8606-inst-2025::sec::who-must-file::b01–b02: nondeductible contributions;
 * a distribution with basis over zero (a rollover or a conversion is not a
 * distribution here); a Roth conversion; or a Roth IRA distribution (codes J,
 * T). Part III reads the Roth IRA answers (partIII.ts); their notOnLine19 holds a
 * Roth rollover or a return of contributions, the bullet's exceptions.
 * An inherited IRA (code 4) is not on the person's own form; an inherited IRA
 * with the decedent's basis needs a Form 8606 of its own, which the engine
 * does not make, and no fact says one has basis. Divorce transfers have no
 * facts yet.
 */
export function mustFile8606(holder: IraHolder): boolean {
  const ira = holder.ira ?? {};
  return (
    (ira.nondeductibleContributions ?? 0) > 0 ||
    holder.line1FromWorksheet ||
    (ira.convertedToRoth ?? 0) > 0 ||
    (holder.basis > 0 && holder.line7 > 0) ||
    holder.rothDistribution
  );
}

/*
 * The fact is there, but a line it must give is not: line 6 decides lines 9–12
 * once basis meets a distribution or a conversion, and line 4 splits a line 1
 * above zero (irs-8606-inst-2025::sec::line-4::b01).
 */
function needsMoreAnswers(holder: IraHolder): boolean {
  const ira = holder.ira;
  if (!ira) return false;
  const distributedOrConverted = holder.line7 > 0 || (ira.convertedToRoth ?? 0) > 0;
  const needsYearEndValue =
    ira.yearEndValue === undefined && holder.basis > 0 && distributedOrConverted;
  const needsLine4 =
    holder.partI &&
    distributedOrConverted &&
    (ira.nondeductibleContributions ?? 0) > 0 &&
    ira.contributionsMadeIn2026 === undefined;
  // Line 15c Worksheet line 3d needs line 3a, the repaid distributions (line-15c-worksheet-2::b02).
  const needsRepayable =
    distributedOrConverted &&
    (ira.repaymentsOfRepayableDistributions ?? 0) > 0 &&
    ira.repayableDistributions === undefined;
  return needsYearEndValue || needsLine4 || needsRepayable;
}

const homebuyerExpensesStated = (holder: IraHolder) =>
  (holder.roth?.firstTimeHomebuyerExpenses ?? 0) > 0;

/* Part III needs line 22's basis once line 21 is above 0, and line 24's once line 23 is. */
function rothAnswersComplete(holder: IraHolder): boolean {
  if (!holder.roth) return false;
  const figures = partIIIFigures(holder.rothRows, holder.roth, undefined, line16Of(holder.ira));
  if (figures.line21 > 0 && figures.line22 === undefined) return false;
  return !((figures.line23 ?? 0) > 0 && figures.line24 === undefined);
}

export function form8606Filers(inputs: ResolverInputs): IraHolder[] {
  return OWNERS.map((owner) => iraHolder(inputs, owner)).filter(mustFile8606);
}

export function resolve8606Info(inputs: ResolverInputs): Form8606FilingInfo {
  const filers = form8606Filers(inputs);
  const withIra = OWNERS.map((owner) => iraHolder(inputs, owner)).filter(
    (holder) => holder.iraDistributionsGross > 0,
  );
  /* An IRA distribution with no answers yet: whether the form files is still open. */
  const unanswered =
    !inputs.decisionByKey.has(MUST_FILE_KEY) && withIra.some((holder) => holder.ira === undefined);
  return {
    mustFile: {
      "form-8606": unanswered
        ? resolveMustFile(inputs.decisionByKey, { explicitKey: MUST_FILE_KEY })
        : resolveMustFile(inputs.decisionByKey, {
            explicitKey: MUST_FILE_KEY,
            fallbacks: [
              {
                rule: "fallback: nondeductible contributions, a Roth conversion, an IRA distribution with basis, or a Roth IRA distribution (code J or T)",
                value: filers.length > 0,
                triggeredByFactKeys: OWNERS.map(makeTraditionalIraFactKey),
              },
            ],
          }),
    },
    missingInputs: {
      "form-8606": missingInputs(
        Object.fromEntries([
          ...withIra.map((holder) => [makeTraditionalIraFactKey(holder.owner), holder.ira]),
          // Part III needs the person's Roth IRA answers.
          ...filers
            .filter((holder) => holder.rothDistribution)
            .map((holder) => [
              makeRothIraFactKey(holder.owner),
              holder.roth && rothAnswersComplete(holder) ? holder.roth : undefined,
            ]),
          // Line 20 with homebuyer expenses needs the answer on a Roth IRA contribution for 1998 through 2020.
          ...filers
            .filter((holder) => holder.rothDistribution && homebuyerExpensesStated(holder))
            .map((holder) => [
              makeRothContributionFor2020OrEarlierKey(holder.owner),
              holder.roth?.contributionFor2020OrEarlier,
            ]),
          // The fact is there but a line it gives is not: ask for the same fact again.
          ...filers
            .filter(needsMoreAnswers)
            .map((holder) => [makeTraditionalIraFactKey(holder.owner), undefined]),
        ]),
      ),
    },
    form8606Filers: filers,
  };
}
