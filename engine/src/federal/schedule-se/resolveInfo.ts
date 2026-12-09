import { isW2FactKey, selfEmploymentTaxKeysFor, type W2FactValue } from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  w2Owner,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { form4137Lines } from "../4137/lines.js";
import { resolve4137Info } from "../4137/resolveInfo.js";
import { form8919Lines } from "../8919/lines.js";
import { resolve8919Info } from "../8919/resolveInfo.js";
import { rrtaCompensationOf } from "../8959/railroad.js";
import { scheduleCOpen } from "../schedule-c/resolveInfo.js";
import { activityShares } from "./activityShares.js";
import type { ScheduleSEFilingInfo, SelfEmployedPerson } from "./filingInfo.js";
import { CHURCH_EMPLOYEE_INCOME_THRESHOLD, MIN_NET_EARNINGS, netEarnings } from "./lines.js";
import { anyOptionalMethodApplied, optionalMethodWaits } from "./optionalMethods.js";
import { filesScheduleSE } from "./partI.js";
import { partnerK1s, type PartnerSide } from "./partnerships.js";
import {
  hasSelfEmployment,
  jointOrUnknown,
  k1WaitingKeys,
  selfEmploymentParts,
  type Owner,
  type Parts,
} from "./person.js";
import { printedLines } from "./printedLines.js";
import { SOCIAL_SECURITY_WAGE_BASE, type WageAmounts } from "./taxLines.js";

/*
 * irs-1040sse-inst-2025::sec::who-must-file-schedule-se::b01: line 4c of $400 or
 * more, or church employee income of $108.28 or more. Schedule C and a
 * partnership K-1's box 14 code A (line 2) and Schedule F and a farm
 * partnership's code A (line 1a, with line 1b) feed line 3 (partnerships.ts);
 * the optional methods (Part II) feed line 4b. A Schedule C business that Form
 * 4361 exempts stays off line 2.
 * One Schedule SE per person (person.ts): on a joint return the spouse's
 * businesses and farms make the spouse's own Schedule SE, a second copy
 * (spec.ts). The form files when either person's does; the question stays
 * open while either person's facts do not settle it.
 */
export function resolveScheduleSEInfo(inputs: ResolverInputs): ScheduleSEFilingInfo {
  const wages = wageSources(inputs);
  const owners: Owner[] = jointOrUnknown(inputs) ? ["taxpayer", "spouse"] : ["taxpayer"];
  const k1s = partnerK1s(inputs);
  const people = owners
    .map((owner) => ({ owner, parts: selfEmploymentParts(inputs, owner, k1s) }))
    .filter(({ owner, parts }) => owner === "taxpayer" || hasSelfEmployment(parts))
    .map(({ owner, parts }) => personOf(inputs, parts, wages.amountsOf(owner)));
  const decided = people.every((person) => person.files !== undefined);
  const files = people.some((person) => person.files === true);
  const taxpayer = people[0];
  return {
    mustFile: {
      "schedule-se": resolveMustFile(inputs.decisionByKey, {
        explicitKey: "decisions.scope.must_file_schedule_se",
        fallbacks: !decided
          ? []
          : [
              {
                rule: "fallback: Schedule SE line 4c (92.35% of Schedule C and Schedule F net profit and partnership box 14 code A, less line 1b, plus the optional methods of Part II) is $400 or more, church employee income is $108.28 or more, or lines 1a and 2 are $434 or more with an amount on line 1b",
                value: files,
                triggeredByFactKeys: people.flatMap((person) => person.factKeys),
              },
            ],
      }),
    },
    missingInputs: {
      "schedule-se": [
        ...missingInputs(Object.fromEntries(wages.unplacedW2Keys.map((key) => [key, undefined]))),
        ...people.flatMap((person) => person.missing),
      ],
    },
    scheduleSEPeople: people.map((person) => person.value),
    scheduleCNetProfit: taxpayer.value.scheduleCNetProfit,
    scheduleCNetProfitWaits: taxpayer.value.scheduleCNetProfitWaits,
    farmNetProfit: taxpayer.value.farmNetProfit,
    farmNetProfitGap: taxpayer.value.farmNetProfitGap,
    farmNetProfitWaits: taxpayer.value.farmNetProfitWaits,
  };
}

/* One person's Schedule SE: who files, every line, and what it waits for. */
function personOf(inputs: ResolverInputs, parts: Parts, wages: WageAmounts) {
  const { owner, own, answers, line2, farm, farmLine, methods, lines, regularKnown } = parts;
  const answer = mustFileAnswer(inputs, parts);
  const value: SelfEmployedPerson = {
    owner,
    files: answer.decided ? answer.files : undefined,
    lines: printedLines(
      {
        farmNetProfit: farmLine.profit,
        farmNetProfitGap: farmLine.gap,
        farmNetProfitWaits: farmLine.waits,
        crpPayments: farm.crp,
        line2NetProfit: line2.amounts.profit,
        line2NetProfitGap: line2.gap,
        line2NetProfitWaits: line2.amounts.any && !line2.known,
        churchEmployeeIncome: answers.churchEmployeeIncome,
        form4361Approved: answers.form4361Approved,
        methods,
      },
      wages,
    ),
    scheduleCNetProfit: parts.scheduleCNetProfit,
    scheduleCNetProfitWaits: own.length > 0 && parts.scheduleCNetProfit === undefined,
    farmNetProfit: farm.profit,
    farmNetProfitGap: farm.gap,
    farmNetProfitWaits: farm.waits,
    line3: regularKnown ? lines.line3 : undefined,
    // 0 when Part I stops at line 4c; undefined with no line 4c, as before church income and Part II.
    line6: regularKnown && lines.line4c !== undefined ? (lines.line6 ?? 0) : undefined,
    activityShares: activityShares(parts),
  };
  return {
    value,
    files: value.files,
    factKeys: [
      ...own.map((business) => business.key),
      ...farmLine.keys,
      ...line2.k1.k1s.map((k1) => k1.key),
    ],
    missing: [...missingAnswers(parts), ...railroadW2sAsked(value.files, wages)],
  };
}

/* The person's railroad W-2s with no "RRTA compensation" entry, asked while the person files. */
function railroadW2sAsked(files: boolean | undefined, wages: WageAmounts): string[] {
  if (files !== true) return [];
  return missingInputs(
    Object.fromEntries(wages.unreadRailroadW2Keys.map((key) => [key, undefined])),
  );
}

/*
 * Who files, and whether the facts settle it. A blank line 31 leaves the
 * question open, unless only losses are unknown and the known profits stay
 * under $400; so does a business fact that cannot be read, an exempt business
 * that names no business, an open Schedule C or F, or (for the spouse) a
 * filing status not yet known. Church employee income of $108.28 or more
 * settles it alone. An elected method that waits for its answers files, so the
 * form asks for them (QUESTIONS.md).
 */
function mustFileAnswer(inputs: ResolverInputs, parts: Parts) {
  const { answers, line2, farmLine: farm, methods, lines, regularKnown } = parts;
  /*
   * MANUAL EDIT: an approved Form 4029 ("In this case, don't file Schedule SE",
   * irs-1040sse-inst-2025::sec::members-of-certain-religious-sects::b01), or income
   * exempt under a social security agreement ("Don't complete Schedule SE",
   * ::u-s-citizens-or-resident-aliens-living-outside::b02): Schedule 2 line 4 checks a box instead.
   */
  if (answers.form4029Approved === true || answers.socialSecurityAgreementExempt === true) {
    return { decided: true, files: false };
  }
  const churchFiles = (answers.churchEmployeeIncome ?? 0) >= CHURCH_EMPLOYEE_INCOME_THRESHOLD;
  const electionWaits = optionalMethodWaits(methods);
  const files = churchFiles || electionWaits || (regularKnown && filesScheduleSE(lines));
  const onlyLossesOpen =
    line2.onlyLossesUnknown &&
    farm.known &&
    !anyOptionalMethodApplied(methods) &&
    netEarnings(line2.knownProfit + sum(farm.profit) - sum(farm.crp)) < MIN_NET_EARNINGS;
  const statusKnown = parts.owner === "taxpayer" || filingStatusOf(inputs) !== undefined;
  const decided =
    churchFiles ||
    electionWaits ||
    (statusKnown &&
      parts.businessesSettled &&
      !scheduleCOpen(inputs) &&
      farm.decided &&
      (regularKnown || onlyLossesOpen));
  return { decided, files };
}

/* The K-1s on one side whose gross income (box 14 code B or C) an elected method needs and the K-1 does not print. */
const k1sWithoutGrossIncome = (side: PartnerSide, asked: boolean): string[] =>
  asked ? side.k1s.filter((k1) => k1.grossIncome === undefined).map((k1) => k1.key) : [];

/*
 * The answers one person's Schedule SE waits for: the exempt businesses of an
 * approved Form 4361 when the person has a business, the nonfarm optional
 * method's two answers about earlier years when that method is elected, and
 * the partnership K-1s a line waits on: a holding, a K-1 whose code A has no
 * amount or whose item G a reduction needs, a loss limit's answers, or the
 * gross income (code B or C) of an elected optional method.
 */
function missingAnswers(parts: Parts): string[] {
  const { answers } = parts;
  const keys = selfEmploymentTaxKeysFor(parts.owner);
  const exemptAsked = answers.form4361Approved === true && parts.own.length > 0;
  const nonfarmAsked = answers.nonfarmOptionalMethod === true && parts.line2.amounts.any;
  const farmAsked = answers.farmOptionalMethod === true && parts.farmLine.any;
  const k1Keys = [
    ...k1WaitingKeys(parts),
    ...k1sWithoutGrossIncome(parts.line2.k1, nonfarmAsked),
    ...k1sWithoutGrossIncome(parts.farmLine.k1, farmAsked),
  ];
  return [
    ...missingInputs({
      [keys.form4361ExemptBusinesses]: exemptAsked ? answers.form4361ExemptBusinesses : [],
      [keys.regularlySelfEmployed]: nonfarmAsked ? answers.regularlySelfEmployed : true,
      [keys.nonfarmOptionalPriorYears]: nonfarmAsked ? answers.nonfarmOptionalPriorYears : 0,
    }),
    ...new Set(k1Keys),
  ];
}

/*
 * Line 8a's railroad part: "railroad retirement (tier 1) compensation"
 * (irs-1040sse-face-2025::sec::face-part-i::b02), which self-employment income
 * leaves out up to the wage base like wages (usc-26-2025::sec::s1402::b-cont,
 * "compensation which is subject to the tax imposed by section 3201 or 3211").
 * A railroad employer reports "total RRTA compensation" in box 14
 * (federal/8959/railroad.ts); tier 1 compensation is that compensation up to
 * the $176,100 base, so each W-2's amount is capped there, as box 3 is.
 * Undefined when a railroad W-2 has no "RRTA compensation" entry: line 8a
 * waits and Cade is asked about the W-2, as Form 4137 line 8 does.
 */
function tier1Compensation(w2: W2FactValue): number | undefined {
  const compensation = rrtaCompensationOf(w2);
  return compensation === undefined ? undefined : Math.min(compensation, SOCIAL_SECURITY_WAGE_BASE);
}

/* Line 8a from the person's W-2s: boxes 3 and 7 and tier 1 compensation, and the W-2s it waits for. */
function line8aOf(own: ReadonlyArray<{ key: string; w2: W2FactValue }>) {
  const railroad = own.map(({ key, w2 }) => ({ key, amount: tier1Compensation(w2) }));
  return {
    wages: sum(
      ...own.flatMap(({ w2 }) => [w2.box3, w2.box7]),
      ...railroad.map((part) => part.amount),
    ),
    unreadKeys: railroad.filter((part) => part.amount === undefined).map((part) => part.key),
  };
}

/*
 * Lines 8a to 8c of each person. Line 8a: the person's W-2 social security
 * wages and tips (boxes 3 and 7) and tier 1 compensation. On a joint return a W-2 counts for its
 * owner: the fact's owner when Cade recorded one, else the employee SSN. A W-2
 * with neither cannot be placed, so line 8a waits and Cade is asked about it.
 * On any other status every W-2 on the return is the filer's. Lines 8b and 8c:
 * line 10 of the person's own Form 4137 and Form 8919, when the form files.
 */
function wageSources(inputs: ResolverInputs) {
  const w2s = inputs.facts
    .filter((fact) => fact.category === "wages" && isW2FactKey(fact.key))
    .map((fact) => ({ key: fact.key, w2: fact.value as W2FactValue }));
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const unplacedW2Keys = joint
    ? w2s.filter(({ w2 }) => w2Owner(inputs, w2) === undefined).map(({ key }) => key)
    : [];
  const form4137 = resolve4137Info(inputs);
  const form8919 = resolve8919Info(inputs);
  const amountsOf = (owner: Owner): WageAmounts => {
    const own = joint ? w2s.filter(({ w2 }) => w2Owner(inputs, w2) === owner) : w2s;
    const tips = form4137.form4137Filers?.find((filer) => filer.owner === owner);
    const firms = form8919.form8919Filers?.find((filer) => filer.owner === owner);
    const line8a = line8aOf(own);
    const line8aWaits = unplacedW2Keys.length > 0 || line8a.unreadKeys.length > 0;
    return {
      socialSecurityWages: own.length === 0 || line8aWaits ? undefined : line8a.wages,
      line8aWaits,
      unreadRailroadW2Keys: line8a.unreadKeys,
      form4137Line10:
        tips && form4137.mustFile?.["form-4137"]?.value === true
          ? form4137Lines(tips.rows, tips.socialSecurityWagesAndTips).line10
          : undefined,
      form8919Line10:
        firms && form8919.mustFile?.["form-8919"]?.value === true
          ? form8919Lines(firms.rows, firms.socialSecurityWagesAndTips).line10
          : undefined,
    };
  };
  return { unplacedW2Keys, amountsOf };
}
