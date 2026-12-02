/*
 * A made-up single filer (README.md): every name and amount is invented. No
 * input documents: the facts are the boxes as the documents would print them,
 * and the answers she states.
 */

import {
  ADJUSTMENT_KEYS,
  OTHER_INCOME_KEYS,
  STATE_REFUND_KEYS,
  makeGovernmentPaymentsFactKey,
  makeK1HoldingFactKey,
  makeTrustK1FactKey,
  makeW2FactKey,
  type GovernmentPaymentsFactValue,
  type K1HoldingFactValue,
  type TrustK1FactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const NARENWIN_USER_ID = "narenwin-synthetic";
export const NARENWIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-02T00:00:00Z";
const VERBAL = "Verbal, 2026-12-02";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: NARENWIN_USER_ID,
  taxYear: NARENWIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const NARENWIN = {
  firstName: "Narenwin",
  lastName: "Halvessa",
  ssn: "400-00-7121",
  street: "2210 West Riverside Avenue",
  city: "Spokane",
  state: "WA",
  zip: "99201",
};

const address = {
  line1: NARENWIN.street,
  city: NARENWIN.city,
  state: NARENWIN.state,
  zip: NARENWIN.zip,
};
const employee = {
  firstName: NARENWIN.firstName,
  lastName: NARENWIN.lastName,
  ssn: NARENWIN.ssn,
  address,
};

/*
 * W-2 from Evergreen Home Care Partners (made up): her pay for caring for her
 * brother, who lives with her. Box 1 includes $12,600 of Medicaid waiver
 * payments that are not taxable (Schedule 1 line 8s).
 */
const homeCareW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Evergreen Home Care Partners",
  employerEin: "00-0007121",
  employerAddress: {
    line1: "88 North Division Street",
    city: "Spokane",
    state: "WA",
    zip: "99202",
  },
  employee,
  box1: 64000,
  box2: 6100,
  box3: 64000,
  box4: 3968,
  box5: 64000,
  box6: 928,
};

/*
 * W-2 from Larkspur Outfitters (made up), her former employer: a distribution
 * from its nonqualified deferred compensation plan, in box 1 and box 11
 * (Schedule 1 line 8t, off Form 1040 line 1a).
 */
const deferredCompW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Larkspur Outfitters Inc",
  employerEin: "00-0007122",
  employerAddress: { line1: "410 Mill Road", city: "Bend", state: "OR", zip: "97701" },
  employee,
  box1: 9500,
  box2: 1900,
  box3: 0,
  box4: 0,
  box5: 0,
  box6: 0,
  box11: 9500,
};

/*
 * W-2 from Washington Correctional Industries (made up): pay for work in a
 * prison program early in 2025 (Schedule 1 line 8u, off Form 1040 line 1a).
 */
const inmateW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Washington Correctional Industries",
  employerEin: "00-0007123",
  employerAddress: { line1: "801 88th Avenue SE", city: "Tumwater", state: "WA", zip: "98501" },
  employee,
  box1: 1850,
  box2: 0,
  box3: 0,
  box4: 0,
  box5: 0,
  box6: 0,
};

// 1099-G from the Washington Employment Security Department (made up): she repaid $600 of it in 2025.
const unemployment: GovernmentPaymentsFactValue = {
  payerName: "Washington Employment Security Department",
  box1: 4800,
  box4: 480,
};

// 1099-G from the Oregon Department of Revenue (made up): her 2024 Oregon income tax refund.
const oregonRefund: GovernmentPaymentsFactValue = {
  payerName: "Oregon Department of Revenue",
  box2: 2950,
  box3: "2024",
};

/* Schedule K-1 (Form 1041) from her grandmother's trust in its final year: box 11 code A. */
const TRUST_ID = "halvessa-family-trust";
const trustK1: TrustK1FactValue = {
  form: "1041",
  entityName: "Halvessa Family Trust",
  entityEin: "00-0007124",
  finalK1: true,
  amendedK1: false,
  isEstate: false,
  finalYearOfEntity: true,
  boxes: [{ box: "11", code: "A", amount: 1900 }],
};
const trustHolding: K1HoldingFactValue = { owner: "taxpayer" };

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: NARENWIN_USER_ID, taxYear: NARENWIN_TAX_YEAR, suffix, value });

const stated = (key: string, value: unknown, note: string) =>
  fact("other", key, value, `${VERBAL}: ${note}`);

/* Her answers about the 2024 Oregon return (the State and Local Income Tax Refund Worksheet). */
const refundAnswers: TaxFactRow[] = [
  stated(STATE_REFUND_KEYS.deductedIncomeTaxes2024, true, "itemized in 2024, income taxes."),
  stated(STATE_REFUND_KEYS.pub525Case, false, "none of the nine cases applies."),
  stated(STATE_REFUND_KEYS.scheduleALine5d2024, 12400, "2024 Schedule A line 5d."),
  stated(STATE_REFUND_KEYS.scheduleALine5e2024, 10000, "2024 Schedule A line 5e."),
  stated(STATE_REFUND_KEYS.scheduleALine17_2024, 18200, "2024 Schedule A line 17."),
  stated(STATE_REFUND_KEYS.filingStatus2024, "single", "single in 2024."),
  stated(STATE_REFUND_KEYS.boxesChecked2024, 0, "no age or blindness box in 2024."),
];

/* Her other income and adjustments, each stated. */
const scheduleOneAnswers: TaxFactRow[] = [
  stated(OTHER_INCOME_KEYS.form1099KAmountInError, 700, "a couch sold at a loss on a marketplace."),
  stated(OTHER_INCOME_KEYS.unemploymentRepaid, 600, "repaid an overpayment to the department."),
  stated(OTHER_INCOME_KEYS.hobbyIncome, 1375, "pottery sold at craft fairs, not for profit."),
  stated(OTHER_INCOME_KEYS.personalPropertyRental, 3200, "rents out her camper van for profit."),
  stated(
    OTHER_INCOME_KEYS.olympicMedalsAndPrizes,
    15000,
    "Paralympic medal and USOC prize money, 1099-MISC box 3.",
  ),
  stated(
    OTHER_INCOME_KEYS.ableTaxableDistributions,
    420,
    "taxable part of her ABLE account distributions (Pub. 907).",
  ),
  stated(OTHER_INCOME_KEYS.scholarshipsNotOnW2, 2800, "graduate grant used for room and board."),
  stated(
    OTHER_INCOME_KEYS.medicaidWaiverInW2Box1,
    12600,
    "nontaxable Medicaid waiver payments in the home care W-2.",
  ),
  stated(OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1, 9500, "the Larkspur W-2, box 11."),
  stated(OTHER_INCOME_KEYS.inmateWagesInW2Box1, 1850, "the correctional industries W-2."),
  stated(OTHER_INCOME_KEYS.digitalAssetIncome, 640, "staking rewards."),
  stated(ADJUSTMENT_KEYS.personalPropertyRentalExpenses, 1150, "the camper van's rental expenses."),
  stated(
    ADJUSTMENT_KEYS.chaplain403bContributions,
    2000,
    "403(b) contributions as a volunteer hospital chaplain.",
  ),
];

export const narenwinFacts: TaxFactRow[] = [
  idFact("name.first", NARENWIN.firstName),
  idFact("name.last", NARENWIN.lastName),
  idFact("ssn", NARENWIN.ssn),
  idFact("dob", "07/14/1991"),
  idFact("address.street", NARENWIN.street),
  idFact("address.city", NARENWIN.city),
  idFact("address.state", NARENWIN.state),
  idFact("address.zip", NARENWIN.zip),
  idFact("occupation", "Adaptive sports coach"),
  idFact("phone", "509-555-0171"),
  fact(
    "wages",
    makeW2FactKey("evergreen-home-care"),
    homeCareW2,
    "W-2 from Evergreen Home Care Partners.",
  ),
  fact(
    "wages",
    makeW2FactKey("larkspur-outfitters"),
    deferredCompW2,
    "W-2 from Larkspur Outfitters Inc.",
  ),
  fact(
    "wages",
    makeW2FactKey("wa-correctional-industries"),
    inmateW2,
    "W-2 from Washington Correctional Industries.",
  ),
  fact(
    "other",
    makeGovernmentPaymentsFactKey("wa-esd", "unemployment-2025"),
    unemployment,
    "1099-G, Washington ESD.",
  ),
  fact(
    "other",
    makeGovernmentPaymentsFactKey("oregon-dor", "refund-2024"),
    oregonRefund,
    "1099-G, Oregon DOR.",
  ),
  fact(
    "k1",
    makeTrustK1FactKey(TRUST_ID),
    trustK1,
    "Schedule K-1 (Form 1041), Halvessa Family Trust, final year.",
  ),
  fact("k1", makeK1HoldingFactKey(TRUST_ID), trustHolding, `${VERBAL}: she is the beneficiary.`),
  ...refundAnswers,
  ...scheduleOneAnswers,
];
