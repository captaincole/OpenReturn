/*
 * Every part of Form T figured from the timber facts, with the links between
 * them: Part I rows feed Part II line 5, Part III rows feed Part II line 11
 * and take their basis from its line 8, and Parts I and III feed Part V.
 */

import type {
  TimberAccountFactValue,
  TimberAcquisitionFactValue,
  TimberFact,
  TimberFacts,
  TimberSaleFactValue,
} from "../../facts/index.js";
import { acquiredFor, acquisitionLines, type AcquisitionLines } from "./acquisitions.js";
import type { RateOf } from "./basisRows.js";
import { combineChanges, landLines, type LandChange, type LandLines } from "./land.js";
import { depletionLines, type DepletionInputs, type DepletionLines } from "./lines.js";
import { reforestationLines, type ReforestationLines } from "./reforestation.js";
import { saleLines, soldFrom, type SaleLines } from "./sales.js";

export interface AccountLines {
  name: string;
  nameContinued: string[];
  unitOfMeasure: string[];
  inputs: DepletionInputs;
  growthYears?: number;
  cutSoldAsLogs?: number;
  elects631a: boolean;
  revokes631a?: boolean;
  revocationEffectiveDate?: string;
  section631aGap?: string;
  lines: DepletionLines;
}

/* Each item is its lines, or the reason the engine cannot figure them. */
export interface FormTFigures {
  /* A timber fact that is not well formed: every line of the form is a gap. */
  gap?: string;
  acquisitions: Array<AcquisitionLines | string>;
  accounts: Array<AccountLines | string>;
  sales: Array<SaleLines | string>;
  reforestation?: ReforestationLines;
  landAccounts: Array<LandLines | string>;
  additionalInformation: string[];
}

export const SECTION_631A_CONFLICT_GAP =
  "Part II lines 18a-18b have contradictory section 631(a) election or revocation answers across timber accounts; under IRC section 631(a) and 26 CFR 1.631-1(a)(4), an election applies to all timber owned or held under a contract right to cut.";

const malformedGap = (keys: string[]) =>
  `The timber answer ${keys.join(", ")} is not well formed (facts/kinds/timber.ts), so the lines it feeds cannot be figured.`;

const unknownLink = (kind: string, slug: string) =>
  `The item names the ${kind} "${slug}", and no timber fact has that name.`;

/* Part II's stated answers with line 5 from Part I and line 11 from Part III. */
function accountInputs(
  account: TimberFact<TimberAccountFactValue>,
  timber: TimberFacts,
): DepletionInputs {
  const { value } = account;
  const acquired = acquiredFor(
    account.slug,
    timber.acquisitions.map((each) => each.value),
  );
  const sold = soldFrom(
    account.slug,
    timber.sales.map((each) => each.value),
  );
  const disposed = sold + (value.otherDisposalQuantity ?? 0);
  return {
    priorQuantity: value.priorYearEnd.quantity,
    priorBasis: value.priorYearEnd.basis,
    correction: value.quantityCorrection,
    growthQuantity: value.growth?.quantity,
    premerchantableQuantity: value.premerchantableTransfers?.quantity,
    premerchantableBasis: value.premerchantableTransfers?.basis,
    deferredQuantity: value.deferredReforestationTransfers?.quantity,
    deferredBasis: value.deferredReforestationTransfers?.basis,
    acquiredQuantity: acquired?.quantity,
    acquiredBasis: acquired?.basis,
    additionToCapital: value.additionToCapital,
    cut: value.quantityCut,
    disposed: disposed > 0 || value.otherDisposalQuantity !== undefined ? disposed : undefined,
    lost: value.quantityLost,
    fmvDecrease: value.casualtyFmvDecrease,
  };
}

function accountLines(
  account: TimberFact<TimberAccountFactValue>,
  timber: TimberFacts,
  section631aGap: string | undefined,
): AccountLines | string {
  const inputs = accountInputs(account, timber);
  const lines = depletionLines(inputs);
  if (typeof lines === "string") return lines;
  const { value } = account;
  return {
    name: value.name,
    nameContinued: value.nameContinued ?? [],
    unitOfMeasure: value.unitOfMeasure,
    inputs,
    growthYears: value.growth?.years,
    cutSoldAsLogs: value.cutSoldAsLogs,
    elects631a: value.section631aElection,
    revokes631a: value.revokesSection631a,
    revocationEffectiveDate: value.revocationEffectiveDate,
    section631aGap,
    lines,
  };
}

function section631aConflict(
  accounts: ReadonlyArray<TimberFact<TimberAccountFactValue>>,
): string | undefined {
  if (accounts.length < 2) return undefined;
  const elections = new Set(accounts.map(({ value }) => value.section631aElection));
  const revocations = new Set(accounts.map(({ value }) => value.revokesSection631a));
  const dates = new Set(accounts.map(({ value }) => value.revocationEffectiveDate));
  return elections.size > 1 || revocations.size > 1 || dates.size > 1
    ? SECTION_631A_CONFLICT_GAP
    : undefined;
}

const linksAcquisitionToAccount = (
  acquisition: TimberAcquisitionFactValue,
  accountSlug: string,
): boolean =>
  (acquisition.allocation?.merchantableTimber ?? []).some(
    (row) => row.timberAccount === accountSlug,
  );

const linksSaleToAccount = (sale: TimberSaleFactValue, accountSlug: string): boolean =>
  (sale.basis.merchantableTimber ?? []).some((row) => row.timberAccount === accountSlug);

/* The timber accounts and land accounts an item names that have no fact. */
function brokenLink(
  timber: TimberFacts,
  links: { accounts: Array<string | undefined>; land: string | undefined },
): string | undefined {
  const accountSlugs = new Set(timber.accounts.map((account) => account.slug));
  const landSlugs = new Set(timber.landAccounts.map((land) => land.slug));
  const account = links.accounts.find((slug) => slug !== undefined && !accountSlugs.has(slug));
  if (account !== undefined) return unknownLink("timber account", account);
  if (links.land !== undefined && !landSlugs.has(links.land)) {
    return unknownLink("land account", links.land);
  }
  return undefined;
}

const saleLinks = (sale: TimberSaleFactValue) => ({
  accounts: (sale.basis.merchantableTimber ?? []).map((row) => row.timberAccount),
  land: sale.landAccount,
});

/* The land rows that name a land account, or the gap of one that cannot be figured. */
function landChange<T extends { landAccount?: string }>(
  slug: string,
  items: ReadonlyArray<{
    value: T;
    lines: { rows?: { landAcres: number; landBasis: number } } | string;
  }>,
): LandChange | undefined | string {
  const named = items.filter((item) => item.value.landAccount === slug);
  const gap = named.find((item) => typeof item.lines === "string");
  if (gap !== undefined)
    return `A sale or acquisition of the land account has a gap: ${gap.lines as string}`;
  const changes = named.flatMap((item) => {
    const rows = (item.lines as { rows?: { landAcres: number; landBasis: number } }).rows;
    return rows === undefined ? [] : [{ acres: rows.landAcres, basis: rows.landBasis }];
  });
  return combineChanges(changes);
}

/* Every part of the form, or a gap for the form when a timber fact is malformed. */
export function formTFigures(
  timber: TimberFacts,
  marriedFilingSeparately: boolean | undefined,
): FormTFigures {
  const additionalInformation = timber.additionalInformation ?? [];
  const empty = {
    acquisitions: [],
    accounts: [],
    sales: [],
    landAccounts: [],
    additionalInformation,
  };
  if (timber.malformedKeys.length > 0) return { ...empty, gap: malformedGap(timber.malformedKeys) };
  const acquisitions = timber.acquisitions.map(({ value }) => {
    const accountsNamed = (value.allocation?.merchantableTimber ?? []).map(
      (row) => row.timberAccount,
    );
    return (
      brokenLink(timber, { accounts: accountsNamed, land: value.landAccount }) ??
      acquisitionLines(value)
    );
  });
  const section631aGap = section631aConflict(timber.accounts);
  const initialAccounts = timber.accounts.map((account) => {
    const failedAcq = acquisitions.find(
      (acqResult, acqIndex) =>
        typeof acqResult === "string" &&
        linksAcquisitionToAccount(timber.acquisitions[acqIndex]!.value, account.slug),
    );
    if (typeof failedAcq === "string") {
      return `A Part I acquisition of the timber account has a gap: ${failedAcq}`;
    }
    return accountLines(account, timber, section631aGap);
  });
  const rateOf: RateOf = (slug) => {
    const index = timber.accounts.findIndex((account) => account.slug === slug);
    const lines = initialAccounts[index];
    if (lines === undefined) return { gap: unknownLink("timber account", slug) };
    if (typeof lines === "string") return { gap: `Timber account "${slug}": ${lines}` };
    return lines.lines.line8 ?? { gap: `Timber account "${slug}" has no unit rate on line 8.` };
  };
  const sales = timber.sales.map(
    ({ value }) => brokenLink(timber, saleLinks(value)) ?? saleLines(value, rateOf),
  );
  const accounts = initialAccounts.map((lines, index) => {
    if (typeof lines === "string") return lines;
    const slug = timber.accounts[index]!.slug;
    const failedSale = sales.find(
      (saleResult, saleIndex) =>
        typeof saleResult === "string" && linksSaleToAccount(timber.sales[saleIndex]!.value, slug),
    );
    return typeof failedSale === "string"
      ? `A Part III sale of the timber account has a gap: ${failedSale}`
      : lines;
  });
  const acquired = timber.acquisitions.map((item, index) => ({
    value: item.value,
    lines: acquisitions[index],
  }));
  const sold = timber.sales.map((item, index) => ({ value: item.value, lines: sales[index] }));
  const landAccounts = timber.landAccounts.map(({ slug, value }) => {
    const bought = landChange(slug, acquired);
    if (typeof bought === "string") return bought;
    const out = landChange(slug, sold);
    return typeof out === "string" ? out : landLines(value, bought, out);
  });
  const reforestation =
    timber.stands.length === 0
      ? undefined
      : reforestationLines(
          timber.stands.map((stand) => stand.value),
          marriedFilingSeparately,
        );
  return { acquisitions, accounts, sales, reforestation, landAccounts, additionalInformation };
}
