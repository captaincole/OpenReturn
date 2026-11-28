/*
 * A made-up single filer (README.md): every name and amount is invented. The
 * Schedule K-1 (Form 1065) is a made PDF in docs/ (generate-docs.ts); the
 * business, the farm, the leave policy and the employees are the taxpayer's
 * own answers from the books and the payroll records.
 */

import {
  PAID_LEAVE_POLICY_KEY,
  makeBusinessFactKey,
  makeK1HoldingFactKey,
  makePaidLeaveEmployeeFactKey,
  makePartnershipK1FactKey,
  type BusinessFactValue,
  type K1HoldingFactValue,
  type PaidLeaveEmployeeFactValue,
  type PaidLeavePolicyFactValue,
  type PartnershipK1FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const DAV_USER_ID = "dav-integration";
export const DAV_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-27T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: DAV_USER_ID,
  taxYear: DAV_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const DAV = {
  taxpayer: { firstName: "Dav", lastName: "Orrinsby", ssn: "400-00-8994" },
  street: "2180 Plumas Street",
  city: "Reno",
  state: "NV",
  zip: "89509",
};

export const BUSINESS_KEY = makeBusinessFactKey("orrinsby-print-works");

/* A commercial print shop: services and printed goods made to order, no inventory kept. */
const printShop: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Commercial printing",
  code: "323100",
  name: "Orrinsby Print Works",
  ein: "00-0008994",
  address: { street: "455 East Fourth Street", city: "Reno", state: "NV", zip: "89512" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 420000,
  expenses: {
    insurance: 7200,
    rentOtherProperty: 36000,
    supplies: 48000,
    utilities: 9600,
    wages: 210000,
  },
  specifiedService: false,
  w2WagesPaid: 210000,
  qualifiedPropertyUbia: 0,
};

/* The written policy: 6 weeks at 100% for a new child, 4 weeks at 75% or 60% for the other FMLA purposes. */
export const POLICY: PaidLeavePolicyFactValue = {
  providesTwoWeeks: true,
  paysHalfOfNormalWages: true,
  nonInterferenceMet: true,
};

type Period = PaidLeaveEmployeeFactValue["leave"][number];

const period = (
  paymentRatePercent: number,
  weeks: number,
  hours: number,
  wagesPaid: number,
  employedOneYearOrMore = true,
): Period => ({ paymentRatePercent, weeks, hours, wagesPaid, employedOneYearOrMore });

const employee = (
  name: string,
  normalHourlyWage: number,
  leave: Period[],
  priorYearCompensation = 52000,
): PaidLeaveEmployeeFactValue => ({
  name,
  employerKey: BUSINESS_KEY,
  priorYearCompensation,
  normalHourlyWage,
  leave,
});

/* The payroll records: each employee's leave in 2025, the policy's rate and what the business paid. */
export const EMPLOYEES: Record<string, PaidLeaveEmployeeFactValue> = {
  // A new child: 6 weeks at 100% of $30 an hour, 40 hours a week.
  "mara-holloway": employee("Mara Holloway", 30, [period(100, 6, 240, 7200)]),
  // A serious health condition: 4 weeks at 75% of $1,000 a week.
  "petra-voss": employee("Petra Voss", 25, [period(75, 4, 160, 3000)]),
  // Caring for a spouse: 14 weeks at 75% of $800 a week; the credit counts 12.
  "owen-fairchild": employee("Owen Fairchild", 20, [period(75, 14, 560, 8400)], 41600),
  // A new child: the leave crossed her first anniversary, so the first 2 weeks do not count.
  "ilse-marrow": employee("Ilse Marrow", 20, [
    period(100, 2, 80, 1600, false),
    period(100, 2, 80, 1600),
  ]),
  // Paid $98,000 in 2024: over the $93,000 limit, not a qualifying employee.
  "garrick-dunmore": employee("Garrick Dunmore", 47.5, [period(100, 4, 160, 7600)], 98000),
  // Part time, 20 hours a week: 3 weeks caring for a parent at 60% of $20 an hour.
  "lenna-brightwater": employee("Lenna Brightwater", 20, [period(60, 3, 60, 720)], 20800),
};

export const OUTFITTER_ID = "galena-creek-outfitters";
export const OUTFITTER_EIN = "00-0008995";

/* A guide service where Dav is a general partner. Box 15 code BB, its paid leave credit. */
export const outfitterK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Galena Creek Outfitters LLC",
  entityEin: OUTFITTER_EIN,
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "general",
  profitPercent: 20,
  lossPercent: 20,
  capitalPercent: 20,
  boxes: [
    { box: "1", amount: 18000 },
    { box: "15", code: "BB", amount: 650 },
  ],
};

const holding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 40000,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: DAV_USER_ID, taxYear: DAV_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-27";
const PAYROLL = `${VERBAL}: the 2025 payroll records and the leave log kept for the credit.`;

export const davFacts: TaxFactRow[] = [
  idFact("name.first", DAV.taxpayer.firstName),
  idFact("name.last", DAV.taxpayer.lastName),
  idFact("ssn", DAV.taxpayer.ssn),
  idFact("dob", "09/03/1979"),
  idFact("address.street", DAV.street),
  idFact("address.city", DAV.city),
  idFact("address.state", DAV.state),
  idFact("address.zip", DAV.zip),
  idFact("occupation", "Print shop owner"),
  idFact("phone", "775-555-0199"),
  fact("self_employment", BUSINESS_KEY, printShop, `${VERBAL}: the print shop's books.`),
  fact("self_employment", PAID_LEAVE_POLICY_KEY, POLICY, `${VERBAL}: the written leave policy.`),
  ...Object.entries(EMPLOYEES).map(([slug, value]) =>
    fact("self_employment", makePaidLeaveEmployeeFactKey(slug), value, PAYROLL),
  ),
  fact(
    "k1",
    makePartnershipK1FactKey(OUTFITTER_ID),
    outfitterK1,
    "Schedule K-1 (Form 1065) (docs/01-schedule-k1-galena-creek-outfitters.pdf).",
  ),
  fact("k1", makeK1HoldingFactKey(OUTFITTER_ID), holding, VERBAL),
];
