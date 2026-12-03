/*
 * The stated column C adjustments a filing must answer (0 is an answer): the
 * lines where a federal limit must be figured again for the RDP status and
 * the engine does not figure it (resolveInfo.ts lists their keys as missing).
 */

import {
  ADJUSTMENT_KEYS,
  businessesOnReturn,
  getEmployeeBusinessExpensesFacts,
  getSelfEmployedHealthPlanFacts,
  isSocialSecurityFactKey,
  readTimberFacts,
  readTraditionalIraFact,
  studentLoanInterestForms,
  type RdpAdjustmentLine,
  type RdpPartnerReturnValue,
  type TimberStandFactValue,
} from "../../../facts/index.js";
import { resolve982Info } from "../../../federal/982/resolveInfo.js";
import { resolveScheduleEInfo } from "../../../federal/schedule-e/resolveInfo.js";
import { SECTION_194B_LIMIT_MARRIED_SEPARATE } from "../../../federal/t-timber/lines.js";
import { reforestationOf } from "../../../federal/t-timber/reforestation.js";
import { sum } from "../../../money.js";
import {
  californiaFilingStatusOf,
  filingStatusOf,
  num,
  sumW2Box,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import type { RdpMode } from "./lines.js";

type PartnerLines = RdpPartnerReturnValue["lines"];

/* The user's traditional IRA contributions: this filing's own line 20 may hold a deduction. */
const ownIraContributions = (inputs: ResolverInputs): boolean =>
  sum(readTraditionalIraFact(inputs.factByKey, "taxpayer")?.contributions) > 0;

/*
 * This filing's Schedule C businesses that take a section 179 deduction (an
 * election on a 2025 asset, or a carryover from 2024). "If you are an RDP
 * filing separately, your deduction is limited to 50% of the total allowable"
 * (ftb-pub-737-2025::sec::line-3::b01, section 179(b)(4)); on a joint return the
 * dollar limit, the phase-out and the business income limit take both
 * partners' amounts (section 179(b)(1) to (3)). A farm's section 179 is a gap
 * on Schedule F already (federal/4562/resolveInfo.ts, FARM_DEPRECIATION_GAP).
 */
function ownSection179(inputs: ResolverInputs): boolean {
  return businessesOnReturn(inputs.facts, false).businesses.some(({ value }) => {
    const depreciation = value.depreciation;
    const elected = (depreciation?.assets ?? []).some((asset) => sum(asset.section179Elected) > 0);
    return elected || sum(depreciation?.section179Carryover) > 0;
  });
}

/* Each property's reforestation deduction the taxpayer elects (Form T Part IV), by where it goes. */
const ownStands = (inputs: ResolverInputs, heldFor: TimberStandFactValue["heldFor"]): number[] =>
  readTimberFacts(inputs.facts)
    .stands.filter(({ value }) => value.heldFor === heldFor && value.elects194bDeduction)
    .map(({ value }) => reforestationOf(value));

/*
 * The section 194(b) limit for each qualified timber property: "$10,000
 * ($5,000 if you file as married/RDP filing separately)"
 * (ftb-pub-737-2025::sec::line-3::b02, ::line-24d::b01). A single federal return
 * took up to $10,000. Separately, a property over $5,000 changes; jointly, a
 * property both partners deducted may pass the couple's $10,000, so the line
 * is asked when both partners have an amount on it.
 */
function reforestationChanges(
  amounts: number[],
  mode: RdpMode,
  partnerAmount: number | undefined,
): boolean {
  if (mode === "separate") {
    return amounts.some((amount) => amount > SECTION_194B_LIMIT_MARRIED_SEPARATE);
  }
  return sum(...amounts) > 0 && sum(partnerAmount) !== 0;
}

/* Line 24d: Form T's investment property, or a stated Schedule 1 line 24d amount. */
function line24dChanges(inputs: ResolverInputs, mode: RdpMode, lines: PartnerLines): boolean {
  const stated = sum(num(inputs, ADJUSTMENT_KEYS.reforestation));
  const formT = ownStands(inputs, "investment");
  if (mode === "separate" && stated > 0) return true;
  return reforestationChanges([...formT, stated], mode, lines.c24d);
}

/*
 * Line 12, a qualified performing artist's expenses (Form 2106): "RDPs may only
 * claim expenses as a performing artist if they file jointly, unless they
 * lived apart from their RDP for the entire year"
 * (ftb-pub-737-2025::sec::line-12::b01, section 62(b)(3)); jointly, the $16,000
 * AGI test is the couple's (federal/2106/performingArtist.ts). The partner's
 * line 12 may hold such expenses too (law audit schedule-rdp-F18).
 */
function line12Changes(inputs: ResolverInputs, mode: RdpMode, lines: PartnerLines): boolean {
  const artist = getEmployeeBusinessExpensesFacts(inputs.facts).some(
    ({ value }) =>
      value.qualification === "qualified_performing_artist" &&
      (mode === "joint" || value.livedApartFromSpouseAllYear !== true),
  );
  return artist || (mode === "joint" && sum(lines.c12) !== 0);
}

/*
 * Line 17, the self-employed health insurance deduction: the coverage of the
 * RDP and the RDP's dependents is a positive adjustment, and the months the
 * filer could join a subsidized plan of the RDP's employer a negative one
 * (ftb-pub-737-2025::sec::line-17::b01, section 162(l)(2)(B)). Asked when either
 * partner's return takes the deduction (law audit schedule-rdp-F19).
 */
const line17Changes = (inputs: ResolverInputs, lines: PartnerLines): boolean =>
  getSelfEmployedHealthPlanFacts(inputs.facts).length > 0 || sum(lines.c17) !== 0;

/* Line 3: a Schedule C section 179 deduction, or reforestation of a trade or business. */
const line3Changes = (inputs: ResolverInputs, mode: RdpMode, lines: PartnerLines): boolean =>
  ownSection179(inputs) ||
  reforestationChanges(ownStands(inputs, "trade_or_business"), mode, lines.b3);

/*
 * The stated adjustments this filing must answer:
 * - line 1h, when either partner has W-2 wages: "California allows an
 *   exclusion from gross income for employer-provided accident or health
 *   insurance ... for RDPs" (ftb-pub-737-2025::sec::line-1h::b02), and the
 *   partner's coverage is imputed income in W-2 box 1;
 * - line 20, when this filing contributed to a traditional IRA, and on every
 *   joint return: "If you made contributions to a traditional IRA for 2025,
 *   you may be able to take an IRA deduction" (::line-20::b01), and a partner
 *   who contributed but deducted nothing on a single return prints no line 20;
 * - line 5, when either partner has Schedule E amounts: the rental loss
 *   allowance of a recalculated Form 8582 (::line-5::b01);
 * - line 1e, when this filing has dependent care benefits: the joint
 *   exclusion is $5,000 (::line-1e::b01);
 * - line 8c on a joint return, when this filing excludes qualified principal
 *   residence debt: the couple's limit is $750,000 (::mortgage-forgiveness-debt-relief-act::b01;
 *   law audit schedule-rdp-F15; lines.ts figures a separate return's);
 * - lines 12 and 17, with a performing artist's expenses or a self-employed
 *   health insurance deduction (above);
 * - lines 3 and 24d, with a section 179 deduction or a reforestation
 *   deduction whose limit changes (above; law audit schedule-rdp-F9, F11, F22);
 * - on a separate return, lines 6b and 21 too, which the engine figures only
 *   for a joint one.
 * A former RDP filing single keeps the federal status, so its federal limits
 * stand and nothing is asked.
 */
export function requiredAdjustments(
  inputs: ResolverInputs,
  mode: RdpMode,
  partner: RdpPartnerReturnValue | undefined,
): RdpAdjustmentLine[] {
  if (californiaFilingStatusOf(inputs) === filingStatusOf(inputs)) return [];
  const lines = partner?.lines ?? {};
  const rental =
    resolveScheduleEInfo(inputs).mustFile?.["schedule-e"]?.value === true || sum(lines.b5) !== 0;
  const wages = sumW2Box(inputs, "box1") > 0 || sum(lines["1a"]) > 0;
  const required: Array<[RdpAdjustmentLine, boolean]> = [
    ["1e", sumW2Box(inputs, "box10") > 0],
    ["1h", wages],
    ["b3", line3Changes(inputs, mode, lines)],
    ["b5", rental],
    ["b8c", mode === "joint" && sum(resolve982Info(inputs).principalResidenceExclusion) > 0],
    ["c12", line12Changes(inputs, mode, lines)],
    ["c17", line17Changes(inputs, lines)],
    ["c20", ownIraContributions(inputs) || mode === "joint"],
    ["c24d", line24dChanges(inputs, mode, lines)],
    ["6b", mode === "separate" && inputs.facts.some((fact) => isSocialSecurityFactKey(fact.key))],
    ["c21", mode === "separate" && studentLoanInterestForms(inputs.facts).length > 0],
  ];
  return required.filter(([, needed]) => needed).map(([line]) => line);
}
