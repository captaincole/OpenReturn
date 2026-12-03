import {
  CLEAN_ENERGY_CARRYFORWARD_KEY,
  getCleanEnergyPropertyFacts,
  HOME_ENERGY_KEYS,
  isEnergyInvoiceFactKey,
  readBusinessFacts,
  type CleanEnergyPropertyFact,
  type EnergyInvoiceFactValue,
  type EnergyItemKind,
} from "../../facts/index.js";
import {
  factsInCategory,
  filingStatusOf,
  missingInputs,
  num,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { Form5695FilingInfo } from "./filingInfo.js";
import { mainHomeViews, spouseHomeAddressWaits } from "./mainHomes.js";
import {
  hasEnablingProperty,
  hasSectionA,
  isEnergyProperty,
  itemWaits,
  residenceAnswerNeeded,
} from "./partII.js";

/*
 * A property fact waits while an answer inside it is missing: a battery's
 * capacity (line 5a), a fuel cell's main-home answer (line 7a) and, at a main
 * home, its capacity (line 10). The resolver lists the fact again.
 */
function propertyWaits({ value }: CleanEnergyPropertyFact): boolean {
  if (value.kind === "battery_storage") return value.capacityKwh === undefined;
  if (value.kind !== "fuel_cell") return false;
  return value.mainHomeInUs === undefined || (value.mainHomeInUs && value.capacityKw === undefined);
}

/*
 * An invoice waits while an item waits (itemWaits): specified property with no
 * valid QMID ("you must provide a valid QMID for each item",
 * irs-5695-inst-2025::sec::part-ii::b01); with a home office, an item with no
 * nonbusiness share; with line 17e Yes, Section B property that does not say
 * whether it is related to the construction of the home (decision 5695-2); for
 * the spouse's separate main home, an invoice with no address.
 */
const invoiceWaits = (info: Form5695FilingInfo, invoice: EnergyInvoiceFactValue): boolean =>
  invoice.items.some((item) => itemWaits(info, item)) || spouseHomeAddressWaits(info, invoice);

/* A business on the return uses part of the home: a home office by either method. */
function homeHasBusinessUse(inputs: ResolverInputs): boolean {
  return readBusinessFacts(inputs.facts).businesses.some(
    ({ value }) => value.homeOffice !== undefined || value.homeOfficeActual !== undefined,
  );
}

/* The answers Part II needs, each only for the property that needs it, at either main home. */
function partIIAnswers(info: Form5695FilingInfo): Record<string, boolean | undefined> {
  const items = info.energyItems ?? [];
  const has = (keep: (kind: EnergyItemKind) => boolean) => items.some((i) => keep(i.kind));
  const anyHome = (test: (view: Form5695FilingInfo) => boolean) => mainHomeViews(info).some(test);
  return {
    ...(items.length > 0 ? { [HOME_ENERGY_KEYS.mainHomeInUs]: info.homeEnergyMainHomeInUs } : {}),
    ...(anyHome(hasSectionA)
      ? {
          [HOME_ENERGY_KEYS.originalUser]: info.homeEnergyOriginalUser,
          [HOME_ENERGY_KEYS.ownsMainHome]: info.homeEnergyOwnsMainHome,
          [HOME_ENERGY_KEYS.lastsFiveYears]: info.homeEnergyLastsFiveYears,
          [HOME_ENERGY_KEYS.newConstruction]: info.homeEnergyNewConstruction,
        }
      : {}),
    ...(anyHome(residenceAnswerNeeded)
      ? { [HOME_ENERGY_KEYS.residenceInUs]: info.homeEnergyResidenceInUs }
      : {}),
    ...(has(isEnergyProperty)
      ? { [HOME_ENERGY_KEYS.placedInServiceByYou]: info.homeEnergyPlacedInServiceByYou }
      : {}),
    ...(anyHome(hasEnablingProperty)
      ? { [HOME_ENERGY_KEYS.enablingBothIn2025]: info.homeEnergyEnablingBothIn2025 }
      : {}),
    ...(has((kind) => kind === "home_energy_audit")
      ? { [HOME_ENERGY_KEYS.auditQualifies]: info.homeEnergyAuditQualifies }
      : {}),
  };
}

export function resolve5695Info(inputs: ResolverInputs): Form5695FilingInfo {
  const rows = factsInCategory(inputs, "home_energy").filter((row) =>
    isEnergyInvoiceFactKey(row.key),
  );
  const invoices = rows
    .map((row) => ({ key: row.key, value: row.value as EnergyInvoiceFactValue }))
    .filter((row) => (row.value.items ?? []).length > 0);
  const energyItems = invoices.flatMap((row) => row.value.items);
  const property = getCleanEnergyPropertyFacts(inputs.facts);
  const carryforward = num(inputs, CLEAN_ENERGY_CARRYFORWARD_KEY);
  const answer = (key: string): boolean | undefined => {
    const value = inputs.factByKey.get(key);
    return typeof value === "boolean" ? value : undefined;
  };
  const info: Form5695FilingInfo = {
    energyItems: energyItems.length > 0 ? energyItems : undefined,
    energyInvoices: invoices.length > 0 ? invoices.map((row) => row.value) : undefined,
    homeEnergyMainHomeInUs: answer(HOME_ENERGY_KEYS.mainHomeInUs),
    homeEnergyOriginalUser: answer(HOME_ENERGY_KEYS.originalUser),
    homeEnergyOwnsMainHome: answer(HOME_ENERGY_KEYS.ownsMainHome),
    homeEnergyResidenceInUs: answer(HOME_ENERGY_KEYS.residenceInUs),
    homeEnergyPlacedInServiceByYou: answer(HOME_ENERGY_KEYS.placedInServiceByYou),
    homeEnergyAuditQualifies: answer(HOME_ENERGY_KEYS.auditQualifies),
    homeEnergyBusinessUse: energyItems.length > 0 && homeHasBusinessUse(inputs),
    homeEnergyLastsFiveYears: answer(HOME_ENERGY_KEYS.lastsFiveYears),
    homeEnergyNewConstruction: answer(HOME_ENERGY_KEYS.newConstruction),
    homeEnergyEnablingBothIn2025: answer(HOME_ENERGY_KEYS.enablingBothIn2025),
    cleanEnergyProperty: property.length > 0 ? property.map((row) => row.value) : undefined,
    cleanEnergyCarryforward: carryforward,
  };
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5695",
    fallbacks: [
      {
        rule: "fallback: an energy improvement invoice with an item is recorded",
        value: energyItems.length > 0,
        triggeredByFactKeys: rows.map((row) => row.key),
      },
      /*
       * Part I: property, or a carryforward from 2024. "File this form even if
       * you can't use any of your credit in 2025" (irs-5695-inst-2025::sec::line-16::b01).
       */
      {
        rule: "fallback: residential clean energy property or a 2024 carryforward is recorded",
        value: property.length > 0 || (carryforward ?? 0) > 0,
        triggeredByFactKeys: [
          ...property.map((row) => row.key),
          ...((carryforward ?? 0) > 0 ? [CLEAN_ENERGY_CARRYFORWARD_KEY] : []),
        ],
      },
    ],
  });
  // The form's own view with the filing status, which another resolver returns.
  const view = { ...info, filingStatus: filingStatusOf(inputs) };
  const required = {
    ...partIIAnswers(view),
    ...Object.fromEntries(
      invoices.filter((row) => invoiceWaits(view, row.value)).map((row) => [row.key, undefined]),
    ),
    ...Object.fromEntries(property.filter(propertyWaits).map((row) => [row.key, undefined])),
  };
  return {
    ...info,
    mustFile: { "form-5695": resolution },
    missingInputs: { "form-5695": missingInputs(required) },
  };
}
