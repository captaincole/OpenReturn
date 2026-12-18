/*
 * The copies of Form 3468 a return files: one for each property fact, "a
 * separate Form 3468 ... for each facility or property", then one separate
 * form for the unused credits from cooperatives, stated or on a K-1 (codes P
 * to U) (irs-3468-inst-2025::sec::general-instructions::b01 to ::b03).
 * Everything here is figured from the facts, so Form 3800 can read every copy.
 */

import {
  getCooperativeInvestmentCreditFacts,
  getInvestmentCreditPropertyFacts,
  getPwaFacilityFacts,
  MUST_FILE_7220_DECISION,
  type CooperativeCreditAmounts,
  type InvestmentCreditPropertyFact,
  type PwaFacilityFact,
} from "../../facts/index.js";
import { statedBusinessesOnReturn } from "../../facts/kinds/business.js";
import { statedRentalsOnReturn } from "../../facts/kinds/rental.js";
import { roundDollars, sum } from "../../money.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import {
  linkedBasisAfterSection179,
  type InvestmentCreditSection179Activity,
} from "../4562/investmentCreditSection179.js";
import { k1EntitiesWithRoute, type ReceivedItem } from "../passThrough/receipts.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import { inPart, type Cells } from "./cells.js";
import { WAITING } from "./lines.js";
import { cooperativePartI, partILines } from "./partI.js";
import { figuredBeforeForm7220, form7220Check } from "./propertyResult.js";
import { sectionMOverlap } from "./sectionMOverlap.js";

type PartName = InvestmentCreditPropertyFact["value"]["credit"]["part"];

/* Each part: its cells prefix, its Form 3800 Part III line, and its cooperative and total lines. */
export const PARTS: Readonly<
  Record<PartName, { prefix: string; form3800Line: string; cooperative: string; total: string }>
> = {
  advanced_coal_gasification: { prefix: "part2", form3800Line: "1a", cooperative: "6", total: "7" },
  advanced_energy: { prefix: "part3", form3800Line: "1d", cooperative: "2", total: "3" },
  advanced_manufacturing: { prefix: "part4", form3800Line: "1o", cooperative: "2", total: "3" },
  clean_electricity: { prefix: "part5", form3800Line: "1v", cooperative: "10", total: "11" },
  energy: { prefix: "part6", form3800Line: "4a", cooperative: "31", total: "32" },
  rehabilitation: { prefix: "part7", form3800Line: "4k", cooperative: "2", total: "3" },
};

/* The fact field of each part on a cooperative fact. */
export const COOPERATIVE_FIELDS: Record<PartName, keyof CooperativeCreditAmounts> = {
  advanced_coal_gasification: "advancedCoalGasification",
  advanced_energy: "advancedEnergy",
  advanced_manufacturing: "advancedManufacturing",
  clean_electricity: "cleanElectricity",
  energy: "energy",
  rehabilitation: "rehabilitation",
};

/* The K-1 box 15 codes P to U (passThrough box tables) and the part each goes to (irs-1065k1-inst-2025::sec::box-15-credits::b07, ::b08). */
export const K1_COOPERATIVE_DETAILS: Readonly<Record<string, PartName>> = {
  unused_coal: "advanced_coal_gasification",
  unused_advanced_energy: "advanced_energy",
  unused_manufacturing: "advanced_manufacturing",
  unused_clean_electricity: "clean_electricity",
  unused_energy: "energy",
  unused_rehabilitation: "rehabilitation",
};

export interface Form3468Copy {
  /* The property fact, or "cooperatives" for the separate form. */
  key: string;
  cells: Cells;
  /* The part total that reaches Form 3800; undefined for the cooperative copy and while waiting. */
  total?: number | ReturnType<typeof unsupported>;
  part?: PartName;
  waiting: boolean;
  /* What a waiting copy asks for: the property fact, or the Form 7220 fact it needs; absent: the property fact. */
  missing?: string[];
}

export const COOPERATIVES_COPY = "cooperatives";

/*
 * One property's Form 3468, on its qualified basis (qualifiedBasis.ts).
 * `waitsForElection`: a Section M property at a Form 8933 facility with no
 * section 48(a)(15) answer (sectionMOverlap.ts). A property that claims the
 * increased PWA credit waits for the Form 7220 fact that names it
 * (propertyResult.ts), after its own answers and gaps.
 */
export function propertyCopy(
  fact: InvestmentCreditPropertyFact,
  activities: readonly InvestmentCreditSection179Activity[] = [],
  waitsForElection = false,
  pwaFacts: readonly PwaFacilityFact[] = [],
  form7220Declined = false,
): Form3468Copy {
  const part = fact.value.credit.part;
  const prefix = PARTS[part].prefix;
  const figured = figuredBeforeForm7220(fact, linkedBasisAfterSection179(fact, activities));
  const ownWait = figured === WAITING || waitsForElection;
  const check =
    ownWait || figured.reason !== undefined ? {} : form7220Check(fact, pwaFacts, form7220Declined);
  if (ownWait || check.wait !== undefined) {
    const missing = check.wait === undefined ? [fact.key] : [check.wait];
    return { key: fact.key, cells: partILines(fact.value), part, waiting: true, missing };
  }
  const result = figured.result;
  const reason = figured.reason ?? check.gap;
  const total = reason === undefined ? result.total : unsupported(reason);
  const lines =
    reason === undefined ? result.lines : { ...result.lines, [PARTS[part].total]: total };
  return {
    key: fact.key,
    cells: { ...partILines(figured.fact.value), ...inPart(prefix, lines) },
    total,
    part,
    waiting: false,
  };
}

/* The K-1 codes P to U on the return, with their part. */
export function k1CooperativeItems(
  inputs: ResolverInputs,
): Array<ReceivedItem & { part: PartName }> {
  return k1EntitiesWithRoute(inputs, "form_3800").flatMap((received) => {
    const part = K1_COOPERATIVE_DETAILS[received.item.detail ?? ""];
    return part === undefined ? [] : [{ ...received, part }];
  });
}

const K1_STATEMENT_GAP =
  "The K-1 prints STMT for an unused investment credit from cooperatives, and the K-1 fact does not hold the amount.";

/* The separate Form 3468 for cooperatives, or undefined with none. */
export function cooperativeCopy(inputs: ResolverInputs): Form3468Copy | undefined {
  const stated = getCooperativeInvestmentCreditFacts(inputs.facts);
  const k1 = k1CooperativeItems(inputs);
  if (stated.length === 0 && k1.length === 0) return undefined;
  const cells: Cells = cooperativePartI();
  for (const [part, layout] of Object.entries(PARTS) as Array<
    [PartName, (typeof PARTS)[PartName]]
  >) {
    const field = COOPERATIVE_FIELDS[part];
    const statedAmounts = stated.flatMap((fact) => fact.value.credits[field] ?? []);
    const fromK1 = k1.filter((item) => item.part === part);
    if (statedAmounts.length === 0 && fromK1.length === 0) continue;
    const missing = fromK1.some((item) => item.item.amount === undefined);
    const amount = missing
      ? unsupported(K1_STATEMENT_GAP)
      : sum(
          ...statedAmounts.map(roundDollars),
          ...fromK1.map((item) => roundDollars(item.item.amount ?? 0)),
        );
    Object.assign(
      cells,
      inPart(layout.prefix, { [layout.cooperative]: amount, [layout.total]: amount }),
    );
  }
  return { key: COOPERATIVES_COPY, cells, waiting: false };
}

/* Every copy, the properties in the order recorded and the cooperative form last. */
export function form3468Copies(inputs: ResolverInputs): Form3468Copy[] {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const activities: InvestmentCreditSection179Activity[] = [
    ...statedBusinessesOnReturn(inputs.facts, joint).businesses,
    ...statedRentalsOnReturn(inputs.facts, joint).properties,
  ];
  // A Section M property whose facility the taxpayer did not elect files no Form 3468 (DECISION 8933-1).
  const pwaFacts = getPwaFacilityFacts(inputs.facts);
  const declined = inputs.decisionByKey.get(MUST_FILE_7220_DECISION) === false;
  const properties = getInvestmentCreditPropertyFacts(inputs.facts).flatMap((fact) => {
    const overlap = sectionMOverlap(fact, inputs.facts);
    if (overlap === "not_elected") return [];
    return [propertyCopy(fact, activities, overlap === "waits", pwaFacts, declined)];
  });
  const cooperatives = cooperativeCopy(inputs);
  return cooperatives === undefined ? properties : [...properties, cooperatives];
}
