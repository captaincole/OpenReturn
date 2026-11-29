/*
 * A made-up taxpayer (README.md): every name and amount is invented. Amico
 * files his own return with one W-2. The return also carries his answers
 * about Corticeira Vale Alto Lda, a made-up Portuguese partnership: in 2025
 * his direct interest changed nine times, each a reportable event under
 * section 6046A, so his Schedule P (Form 8865) prints every row it has. No
 * amount of the partnership or of the events reaches his own forms: each
 * disposition was a gift or a withdrawal on which he recognized no gain.
 */

import {
  makeForeignPartnershipFactKey,
  makeForeignPartnershipSchedulePKey,
  makeW2FactKey,
  type ForeignPartnershipFactValue,
  type ForeignPartnershipSchedulePFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const AMICO_USER_ID = "amico-integration";
export const AMICO_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: AMICO_USER_ID,
  taxYear: AMICO_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const AMICO = {
  firstName: "Amico",
  lastName: "Ferrandell",
  ssn: "400-00-6046",
  street: "2215 Juniper Hollow Road",
  city: "Reno",
  state: "NV",
  zip: "89509",
};

const address = { line1: AMICO.street, city: AMICO.city, state: AMICO.state, zip: AMICO.zip };

// Amico's W-2 from the engineering firm he works for (made up).
const amicoW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Sierra Ridge Engineering Inc.",
  employerEin: "00-0006046",
  employerAddress: { line1: "50 West Liberty Street", city: "Reno", state: "NV", zip: "89501" },
  employee: { firstName: AMICO.firstName, lastName: AMICO.lastName, ssn: AMICO.ssn, address },
  box1: 195000,
  box2: 35600,
  box3: 176100,
  box4: 10918.2,
  box5: 195000,
  box6: 2827.5,
};

/*
 * His answers about the partnership (made up). He never controlled it, and no
 * group of 10% U.S. partners controlled it, so he is only a Category 4 filer:
 * a reportable event under section 6046A (irs-8865-inst-2025::sec::schedule-k-partners-distributive-share-items::b02).
 * His largest share in 2025 was 46%, after the redemption of August 29.
 */
const corticeira: ForeignPartnershipFactValue = {
  name: "Corticeira Vale Alto Lda",
  address: "Rua das Sobreiras 18, Coruche, Santarem, Portugal",
  ein: "00-0006051",
  referenceId: "CORTICEIRAVALEALTO2021",
  country: "Portugal",
  dateOrganized: "06/14/2021",
  principalPlaceOfBusiness: "Coruche, Portugal",
  businessActivityCode: "321900",
  businessActivity: "Cork products",
  functionalCurrency: "EUR",
  interest: {
    ownsDirectInterest: true,
    largestPercent: 46,
    controlledByTenPercentUsPersons: false,
    anotherCategory1Filer: false,
  },
  section6046AEvent: { byContribution: false },
  partnershipFiles: { form1042: false, form8804: false, form1065: false },
  section267ADisallowed: 0,
  section721cPartnership: false,
  specialAllocations: true,
  forms8858: 0,
  classification: "Sociedade por quotas (a partnership)",
  foreignPartners864c8: 0,
  disclosedTransfers: false,
};

/*
 * His 2025 events, in date order. Each changes his direct interest by at
 * least 10 points from the event before, or crosses 10%:
 * 02/10 purchase 0% to 12% (Part I row 1); 03/07 redemption of another
 * partner 12% to 23% (Part III row 1); 04/10 inheritance 23% to 35% (Part I
 * row 2); 05/20 admission of a new partner 35% to 24% (Part III row 2); 07/01
 * purchase with special allocations, 24% to 34% of capital and profits and
 * 40% of losses and deductions (Part I row 3); 08/29 redemption of two
 * partners, to 46% (Part III row 3); 10/15 gift to his daughter, 46% to 35%
 * (Part II row 1); 12/01 withdrawal, 35% to 24% (Part II row 2); 12/29 gift
 * to his son, 24% to 9% (Part II row 3).
 */
const SPECIAL_ALLOCATION = { capital: 34, profits: 34, losses: 40, deductions: 40 };

const scheduleP: ForeignPartnershipSchedulePFactValue = {
  acquisitions: [
    {
      from: { name: "Joaquim Serrabela", address: "Largo do Pelourinho 4, Coruche, Portugal" },
      date: "02/10/2025",
      fairMarketValue: 96000,
      currency: "EUR",
      basis: 98995,
      percentBefore: 0,
      percentAfter: 12,
    },
    {
      from: {
        name: "Estate of Rosalind Ferrandell",
        address: "1180 Mill Street, Reno, NV 89502",
        identificationNumber: "00-0006047",
      },
      date: "04/10/2025",
      fairMarketValue: 150000,
      basis: 150000,
      percentBefore: 23,
      percentAfter: 35,
    },
    {
      from: {
        name: "Tessaly Varden",
        address: "88 Orchard Lane, Boise, ID 83702",
        identificationNumber: "400-00-6048",
      },
      date: "07/01/2025",
      fairMarketValue: 131500,
      basis: 131500,
      percentBefore: 24,
      percentAfter: SPECIAL_ALLOCATION,
    },
  ],
  dispositions: [
    {
      to: {
        name: "Lucia Ferrandell",
        address: "640 Alder Court, Sacramento, CA 95814",
        identificationNumber: "400-00-6049",
      },
      date: "10/15/2025",
      fairMarketValue: 140000,
      currency: "EUR",
      basis: 117400,
      percentBefore: 46,
      percentAfter: 35,
      section751Statement: false,
      gainOrLoss: 0,
    },
    {
      withdrawal: true,
      date: "12/01/2025",
      fairMarketValue: 104000,
      basis: 117300,
      percentBefore: 35,
      percentAfter: 24,
      section751Statement: true,
      gainOrLoss: 0,
    },
    {
      to: {
        name: "Mateo Ferrandell",
        address: "3301 Canyon Rim Drive, Reno, NV 89523",
        identificationNumber: "400-00-6050",
      },
      date: "12/29/2025",
      fairMarketValue: 142500,
      basis: 159900,
      percentBefore: 24,
      percentAfter: 9,
      section751Statement: false,
      gainOrLoss: 0,
    },
  ],
  changes: [
    {
      description: "Redemption of another partner's interest by the partnership",
      date: "03/07/2025",
      fairMarketValue: 118000,
      basis: 101200,
      percentBefore: 12,
      percentAfter: 23,
    },
    {
      description: "Admission of a new partner for a cash contribution",
      date: "05/20/2025",
      fairMarketValue: 296000,
      basis: 254100,
      percentBefore: 35,
      percentAfter: 24,
    },
    {
      description: "Redemption of two partners' interests by the partnership",
      date: "08/29/2025",
      fairMarketValue: 402000,
      basis: 389300,
      percentBefore: SPECIAL_ALLOCATION,
      percentAfter: 46,
    },
  ],
  notes: [
    {
      part: "I",
      row: 2,
      column: "d",
      text: "basis is the fair market value on the date of death (section 1014)",
    },
    {
      part: "II",
      row: 1,
      column: "c",
      text: "a gift; no gain or loss recognized",
    },
    {
      part: "II",
      row: 2,
      column: "c",
      text: "cash distribution less than his basis; no gain recognized (section 731)",
    },
    {
      part: "II",
      row: 3,
      column: "c",
      text: "a gift; no gain or loss recognized",
    },
    {
      part: "III",
      row: 1,
      column: "c",
      text: "value from the appraisal used for the redemption price",
    },
  ],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: AMICO_USER_ID, taxYear: AMICO_TAX_YEAR, suffix, value });

export const amicoFacts: TaxFactRow[] = [
  idFact("name.first", AMICO.firstName),
  idFact("name.last", AMICO.lastName),
  idFact("ssn", AMICO.ssn),
  idFact("dob", "01/27/1971"),
  idFact("address.street", AMICO.street),
  idFact("address.city", AMICO.city),
  idFact("address.state", AMICO.state),
  idFact("address.zip", AMICO.zip),
  idFact("occupation", "Civil engineer"),
  idFact("phone", "775-555-0146"),
  fact("wages", makeW2FactKey("sierra-ridge"), amicoW2, "W-2 from Sierra Ridge Engineering Inc."),
  fact(
    "foreign",
    makeForeignPartnershipFactKey("corticeira"),
    corticeira,
    "Stated by Amico for Corticeira Vale Alto Lda, 2025.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipSchedulePKey("corticeira"),
    scheduleP,
    "Stated by Amico from the partnership's 2025 transfer records and his own basis records.",
  ),
];
