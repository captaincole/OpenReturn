/*
 * A made-up single filer in Sacramento, California (README.md), who amends
 * her 2025 California return: the original return entered too little
 * California withholding from her W-2. Every name, number and address is
 * invented. No fact has a document.
 */

import {
  CA_AMENDED_RETURN_CATEGORY,
  CA_AMENDED_RETURN_KEY,
  CA_AMENDED_RETURN_REASONS,
  makeW2FactKey,
  type CaAmendedReturnFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ZAIDA_USER_ID = "zaida-synthetic";
export const ZAIDA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const HOME = { line1: "4418 Laurel Bend Way", city: "Sacramento", state: "CA", zip: "95822" };
const TAXPAYER = { firstName: "Zaida", lastName: "Fenmarsh", ssn: "400-00-0581" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ZAIDA_USER_ID,
  taxYear: ZAIDA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ZAIDA_USER_ID, taxYear: ZAIDA_TAX_YEAR, suffix, value });

/* The W-2 as issued: $3,900 of California tax withheld (the original return entered $3,100). */
const libraryW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Delta River Regional Library",
  employerEin: "12-3456581",
  employerAddress: { line1: "800 Capitol Mall", city: "Sacramento", state: "CA", zip: "95814" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 72000,
  box2: 7800,
  box3: 72000,
  box4: 4464,
  box5: 72000,
  box6: 1044,
  box14: [{ label: "CA SDI", amount: 864 }],
  box15: "CA",
  box16: 72000,
  box17: 3900,
};

/*
 * The original return: withholding entered as $3,100 and a $60 renter's
 * credit she did not qualify for, so tax of $2,475 and $625 overpaid: a $525
 * refund and $100 applied to 2026 estimated tax. The FTB disallowed the
 * renter's credit and billed $60, which she paid. Line 10: $200 of the new
 * refund goes to 2026 estimated tax.
 */
export const zaidaOriginalReturn: CaAmendedReturnFactValue = {
  originalRefund: 525,
  originalAppliedToEstimatedTax: 100,
  paidWithOriginalReturn: 0,
  paidAfterFiling: 60,
  appliedTo2026EstimatedTax: 200,
  reasons: [CA_AMENDED_RETURN_REASONS.g],
  explanation:
    "Form 540 line 71, California income tax withheld: the original return entered $3,100. " +
    "The Form W-2 from Delta River Regional Library shows $3,900 in box 17. " +
    "Corrected line 71 to $3,900. A copy of the Form W-2 is attached.",
};

export const zaidaFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "08/30/1986"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Sacramento"),
  idFact("occupation", "Archivist"),
  idFact("phone", "916-555-0158"),
  fact("wages", makeW2FactKey("delta-river-library"), libraryW2, "W-2 from Delta River Library."),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("use_tax", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
  fact(
    CA_AMENDED_RETURN_CATEGORY,
    CA_AMENDED_RETURN_KEY,
    zaidaOriginalReturn,
    "Verbal: the original 2025 Form 540, its refund notice and the FTB balance-due notice.",
  ),
];
