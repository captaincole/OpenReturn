import {
  foreignPartnershipPartnerK1sOf,
  k1FormOfKey,
  makeForeignPartnershipPartnerK1sKey,
  readForeignPartnershipFacts,
  readK1Facts,
  type ForeignPartnershipFact,
  type ForeignPartnershipK1FactValue,
  type PartnerK1Share,
} from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { needsScheduleG } from "../8865-schedule-g/resolveInfo.js";
import { categoriesFiled, filesForm8865, schedulesCompleted } from "../8865/categories.js";
import { ownK1WaitsOn } from "../8865/ownK1.js";
import { isOwnedOnReturn } from "../8865/ownership.js";
import type { Form8865ScheduleK1FilingInfo, ScheduleK1Copy } from "./filingInfo.js";

type Facts = ResolverInputs["facts"];

const DECISION_KEY = "decisions.scope.must_file_8865_schedule_k_1";

const NO_PARTNERSHIP =
  "Schedule K-1 (Form 8865) files by decision, but no foreign_partnership fact asks the filer " +
  "to complete one.";

/*
 * The filer may attach the Form 1065 schedules instead when the partnership
 * files Form 1065 (irs-8865-inst-2025::sec::relief-for-category-1-and-2-filers-when-the::b01,
 * ::b02). The filer uses it when his own K-1 is the Form 1065 one, or when he
 * names none: then every K-1 he attaches is the partnership's own.
 */
function usesForm1065Relief(fact: ForeignPartnershipFact): boolean {
  const named = fact.value.k1Key;
  return (
    fact.value.partnershipFiles.form1065 && (named === undefined || k1FormOfKey(named) !== "8865")
  );
}

/* The filer's own K-1: the Schedule K-1 (Form 8865) fact the partnership fact names. */
function filerCopy(fact: ForeignPartnershipFact, facts: Facts): ScheduleK1Copy | undefined {
  const completes = schedulesCompleted(fact.value, categoriesFiled(fact.value));
  if (!completes.ownScheduleK1 || usesForm1065Relief(fact)) return undefined;
  const base: ScheduleK1Copy = {
    slug: fact.slug,
    partnership: fact.value,
    partner: { kind: "filer", owner: fact.value.owner },
  };
  const waitsOn = ownK1WaitsOn(fact, completes, facts);
  if (waitsOn !== undefined) return { ...base, waitsOn };
  const recorded = readK1Facts(facts).k1s.find((row) => row.key === fact.value.k1Key);
  // ownK1WaitsOn found it, and the relief is not used, so it is the Form 8865 K-1.
  const k1 = recorded?.value as ForeignPartnershipK1FactValue;
  return { ...base, k1 };
}

interface OtherPartner {
  name: string;
  address: string;
  identificationNumber?: string;
}

/*
 * The other partners the filer completes a K-1 for. "Category 1 filers must
 * also complete Schedule K-1 (Form 8865) for each U.S. person that directly
 * owns a 10% or greater direct interest in the partnership"
 * (irs-8865-inst-2025::sec::schedule-k-1::b01): the U.S. persons of Schedule
 * A-1, which lists "all U.S. persons who owned at least a 10% direct interest"
 * (schedule-a-1-certain-partners-of::b01). "If the gain deferral method is
 * applied and a section 721(c) partnership doesn't have a filing obligation
 * under section 6031, the U.S. transferor must obtain a Schedule K-1 (Form
 * 8865) for each direct or indirect partner that is related to the U.S.
 * transferor ... and that isn't a U.S. person", and it "must be filed and
 * attached to the Form 8865" (schedule-k-1::b03): the related rows of
 * Schedule A-2. A partner listed twice is one K-1.
 */
function otherPartners(fact: ForeignPartnershipFact): OtherPartner[] {
  const partnership = fact.value;
  if (usesForm1065Relief(fact)) return [];
  const usTenPercent = categoriesFiled(partnership).category1
    ? (partnership.tenPercentPartners ?? []).filter((row) => row.foreignPerson !== true)
    : [];
  const relatedForeign =
    needsScheduleG(partnership) && !partnership.partnershipFiles.form1065
      ? (partnership.foreignPartnersOf721c ?? []).filter((row) => row.relatedToTransferor)
      : [];
  const rows: OtherPartner[] = [
    ...usTenPercent.map(({ name, address, identificationNumber }) => ({
      name,
      address,
      identificationNumber,
    })),
    ...relatedForeign.map(({ name, address, usTaxpayerId }) => ({
      name,
      address,
      identificationNumber: usTaxpayerId,
    })),
  ];
  return rows.filter((row, index) => rows.findIndex((each) => each.name === row.name) === index);
}

/* Another partner's K-1 from the partner K-1s fact, matched by name; it waits on that fact without one. */
function otherCopy(
  fact: ForeignPartnershipFact,
  partner: OtherPartner,
  stated: PartnerK1Share | undefined,
): ScheduleK1Copy {
  const base: ScheduleK1Copy = {
    slug: fact.slug,
    partnership: fact.value,
    partner: { kind: "other", ...partner },
  };
  return stated === undefined
    ? { ...base, waitsOn: makeForeignPartnershipPartnerK1sKey(fact.slug) }
    : { ...base, k1: stated };
}

function copiesOf(fact: ForeignPartnershipFact, facts: Facts): ScheduleK1Copy[] {
  const own = filerCopy(fact, facts);
  const stated = foreignPartnershipPartnerK1sOf(facts, fact.slug)?.partners ?? [];
  const statedFor = (name: string) => stated.find((entry) => entry.name === name)?.k1;
  const others = otherPartners(fact).map((partner) =>
    otherCopy(fact, partner, statedFor(partner.name)),
  );
  return [...(own ? [own] : []), ...others];
}

/*
 * Who files: "All Category 1 and 2 filers must complete Schedule K-1 (Form
 * 8865) for any direct interest they hold in the partnership"
 * (irs-8865-inst-2025::sec::schedule-k-1::b01), and the K-1s of the other
 * partners above (otherPartners). One copy for each K-1, for each partnership
 * that files Form 8865; the explicit decision still wins, both ways. With the
 * relief for a partnership that files Form 1065, the filer attaches the
 * partnership's Form 1065 K-1s instead, and no copy prints.
 *
 * What it reads: the partnership fact, the filer's own Schedule K-1 (Form
 * 8865) fact (k1Key) and the partner K-1s fact
 * (foreign_partnership.<slug>.partner_k1s). A copy whose fact is missing
 * leaves its lines blank and lists the fact as missing.
 *
 * What it sends: nothing. The filer's own share reaches Form 1040 through his
 * K-1 fact and the pass-through layers (federal/passThrough/README.md); this
 * form only prints it, and the other partners' K-1s are not his income.
 */
export function resolve8865ScheduleK1Info(inputs: ResolverInputs): Form8865ScheduleK1FilingInfo {
  const { partnerships } = readForeignPartnershipFacts(inputs.facts);
  const filing = partnerships.filter(
    (fact) => isOwnedOnReturn(fact.value.owner, inputs) && filesForm8865(fact.value),
  );
  const copies = filing.flatMap((fact) => copiesOf(fact, inputs.facts));
  const triggering = [...new Set(copies.map((copy) => copy.slug))];
  const keys = filing.filter((fact) => triggering.includes(fact.slug)).map((fact) => fact.key);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: DECISION_KEY,
    fallbacks: [
      {
        rule: "fact: a Form 8865 filer completes a Schedule K-1 (Form 8865)",
        value: copies.length > 0,
        triggeredByFactKeys: keys,
      },
    ],
  });
  const filed = { mustFile: { "form-8865-schedule-k-1": mustFile } };
  if (mustFile.value !== true) return filed;
  if (copies.length === 0) return { ...filed, form8865ScheduleK1Gap: NO_PARTNERSHIP };
  const waiting = copies.flatMap((copy) => copy.waitsOn ?? []);
  return {
    ...filed,
    form8865ScheduleK1Copies: copies,
    missingInputs: {
      "form-8865-schedule-k-1": missingInputs(
        Object.fromEntries(waiting.map((key) => [key, undefined])),
      ),
    },
  };
}
