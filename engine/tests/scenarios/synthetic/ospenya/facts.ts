/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the W-2, 1099-INT and 1099-DIV facts hold the boxes as the forms
 * would print them, and the two disclosure statements are her own answers.
 */

import {
  OTHER_INCOME_KEYS,
  makeDisclosureStatementFactKey,
  makeDividendFactKey,
  makeInterestFactKey,
  makeW2FactKey,
  type DisclosureStatementFactValue,
  type DividendFactValue,
  type InterestFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { OWN_ITEMS } from "./items.js";

export const OSPENYA_USER_ID = "ospenya-synthetic";
export const OSPENYA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: OSPENYA_USER_ID,
  taxYear: OSPENYA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const OSPENYA = {
  firstName: "Ospenya",
  lastName: "Brightwater",
  ssn: "400-00-8275",
  street: "2210 Alder Crest Ave",
  city: "Seattle",
  state: "WA",
  zip: "98122",
};

const address = {
  line1: OSPENYA.street,
  city: OSPENYA.city,
  state: OSPENYA.state,
  zip: OSPENYA.zip,
};

/* W-2 from a made-up software company. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Larkspur Data Systems Inc",
  employerEin: "00-0002750",
  employerAddress: { line1: "400 Westlake Ave N", city: "Seattle", state: "WA", zip: "98109" },
  employee: { firstName: OSPENYA.firstName, lastName: OSPENYA.lastName, ssn: OSPENYA.ssn, address },
  box1: 96000,
  box2: 14900,
  box3: 96000,
  box4: 5952,
  box5: 96000,
  box6: 1392,
};

const interest: InterestFactValue = { payerName: "Harbor Point Credit Union", box1: 820 };

/* A bond fund: a regulated investment company, so a pass-through entity (face-part-iii::b01). */
const dividends: DividendFactValue = { payerName: "Cascade Short-Term Bond Fund", box1a: 1350 };

/* Statement 1: her own seven items, one Form 8275. */
const ownStatement: DisclosureStatementFactValue = { items: OWN_ITEMS };

/* Statement 2: the fund's dividends, a pass-through item on a separate Form 8275 (how-to-file::b01). */
const fundStatement: DisclosureStatementFactValue = {
  items: [
    {
      item: "RIC dividends",
      description:
        "Ordinary dividends from Cascade Short-Term Bond Fund, a pass-through entity (RIC)",
      formOrSchedule: "Form 1040",
      line: "3b",
      amountField: "form-1040.line.3b",
      explanation:
        "The fund reported all of its distributions as ordinary dividends. I report them in full as the fund reported them and disclose the item because the fund's tax year ends October 31.",
    },
  ],
  passThroughEntity: {
    nameAndAddress: "Cascade Short-Term Bond Fund\n800 Pike Street, Suite 2100\nSeattle, WA 98101",
    identifyingNumber: "00-0008275",
    taxYearBegin: "2024-11-01",
    taxYearEnd: "2025-10-31",
    efiled: true,
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: OSPENYA_USER_ID, taxYear: OSPENYA_TAX_YEAR, suffix, value });

export const ospenyaFacts: TaxFactRow[] = [
  idFact("name.first", OSPENYA.firstName),
  idFact("name.last", OSPENYA.lastName),
  idFact("ssn", OSPENYA.ssn),
  idFact("dob", "07/14/1986"),
  idFact("address.street", OSPENYA.street),
  idFact("address.city", OSPENYA.city),
  idFact("address.state", OSPENYA.state),
  idFact("address.zip", OSPENYA.zip),
  idFact("occupation", "Software Engineer"),
  idFact("phone", "206-555-0175"),
  fact("wages", makeW2FactKey("larkspur"), w2, "W-2 from Larkspur Data Systems Inc."),
  fact(
    "investment_income",
    makeInterestFactKey("harbor-point"),
    interest,
    "1099-INT from Harbor Point Credit Union.",
  ),
  fact(
    "investment_income",
    makeDividendFactKey("cascade-bond-fund"),
    dividends,
    "1099-DIV from Cascade Short-Term Bond Fund.",
  ),
  fact(
    "other",
    OTHER_INCOME_KEYS.otherItems,
    [{ description: "Settlement of an employment claim", amount: 6500 }],
    `${VERBAL}: the settlement paid to her in 2025, not wages.`,
  ),
  fact(
    "other",
    makeDisclosureStatementFactKey("own-items"),
    ownStatement,
    `${VERBAL}: she discloses seven items of her own.`,
  ),
  fact(
    "other",
    makeDisclosureStatementFactKey("cascade-bond-fund"),
    fundStatement,
    `${VERBAL}: she discloses the fund's dividends as a pass-through item.`,
  ),
];
