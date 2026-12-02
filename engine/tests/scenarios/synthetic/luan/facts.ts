/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents: the facts are the W-2 boxes and the tip record as they would
 * read, and the answers the couple states for Schedule 1-A.
 */

import {
  makeBusinessFactKey,
  makeBusinessQualifiedTipsFactKey,
  makeCarLoanFactKey,
  makeEmployeeQualifiedOvertimeFactKey,
  makeEmployeeQualifiedTipsFactKey,
  makeTipsFactKey,
  makeW2FactKey,
  SPOUSE_KEYS,
  type BusinessFactValue,
  type BusinessQualifiedTipsValue,
  type CarLoanFactValue,
  type EmployeeQualifiedOvertimeValue,
  type EmployeeQualifiedTipsValue,
  type TipsFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const LUAN_USER_ID = "luan-integration";
export const LUAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: LUAN_USER_ID,
  taxYear: LUAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const LUAN = {
  firstName: "Luan",
  lastName: "Halvorsen",
  ssn: "400-00-1141",
  spouseFirstName: "Mireille",
  spouseSsn: "400-00-1142",
  street: "1960 Sagebrush Bend",
  city: "Reno",
  state: "NV",
  zip: "89509",
};

const address = { line1: LUAN.street, city: LUAN.city, state: LUAN.state, zip: LUAN.zip };

/* W-2 from the Truckee Lantern Hotel (made up): bartender; $21,350 of tips reported on Forms 4070 (box 7). */
const lanternW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Truckee Lantern Hotel LLC",
  employerEin: "00-0001141",
  employerAddress: { line1: "88 Riverwalk Plaza", city: "Reno", state: "NV", zip: "89501" },
  employee: { firstName: LUAN.firstName, lastName: LUAN.lastName, ssn: LUAN.ssn, address },
  box1: 64800,
  box2: 6900,
  box3: 43450,
  box4: 2693.9,
  box5: 64800,
  box6: 939.6,
  box7: 21350,
};

/* His daily tip record: $2,630.50 of cash and card tips he did not report (Form 4137). */
const lanternTips: TipsFactValue = {
  employerName: "Truckee Lantern Hotel LLC",
  employerEin: "00-0001141",
  tipsReceived: 23980.5,
  tipsReported: 21350,
};

/*
 * Every tip is from bartending (TTOC 101) at a hotel bar, not an SSTB: the
 * box 7 tips (worksheet column (b)) and Form 4137 column (c), all of it.
 */
const lanternQualifiedTips: EmployeeQualifiedTipsValue = {
  reportedTips: 21350,
  form4137Tips: 23980.5,
};

/* W-2 from Sierra Basin Medical Center (made up): Mireille, a staff nurse paid hourly (FLSA non-exempt). */
const sierraW2: W2FactValue = {
  owner: "spouse",
  employerName: "Sierra Basin Medical Center",
  employerEin: "00-0001142",
  employerAddress: { line1: "1500 Wells Avenue", city: "Reno", state: "NV", zip: "89502" },
  employee: {
    firstName: LUAN.spouseFirstName,
    lastName: LUAN.lastName,
    ssn: LUAN.spouseSsn,
    address,
  },
  box1: 212400,
  box2: 39800,
  box3: 176100,
  box4: 10918.2,
  box5: 212400,
  box6: 3079.8,
};

/* Her pay stubs: $38,250 for the overtime hours at time-and-a-half (method 2: divide by 3). */
const sierraOvertime: EmployeeQualifiedOvertimeValue = {
  overtime: { method: "overtime_pay", overtimePay: 38250, rateMultiple: 1.5 },
};

const BUSINESS_ID = "halvorsen-frames";

/* Luan's event photography business (Schedule C); the SUV's business share of interest is on line 16b. */
const photography: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Private event photography",
  code: "541920",
  name: "Halvorsen Frames",
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 41600,
  expenses: {
    advertising: 860,
    insurance: 1150,
    otherInterest: 612.69,
    office: 495,
    supplies: 2140,
  },
};

/*
 * Customers' tips on the booking platform's Form 1099-K box 1a, from his tip
 * log (private event photographers, TTOC 503). Column (c): the deductible part
 * of self-employment tax (Schedule 1 line 15), his only other deduction.
 */
const photographyTips: BusinessQualifiedTipsValue = {
  tipsOnForms1099: 2640,
  otherAllocableDeductions: 2568,
};

/* Two new vehicles bought on loans in 2025, both assembled in the United States. */
const pickupLoan: CarLoanFactValue = {
  owner: "taxpayer",
  vin: "7ZZLH25T8SR000417",
  meetsRequirements: true,
  interestPaid: 3120.4,
};
/* The SUV: 25% business use for the photography business, whose Schedule C deducts that share. */
const suvLoan: CarLoanFactValue = {
  owner: "taxpayer",
  vin: "7ZZSN31K2SR000928",
  meetsRequirements: true,
  interestPaid: 2450.76,
  interestDeductedElsewhere: 612.69,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: LUAN_USER_ID, taxYear: LUAN_TAX_YEAR, suffix, value });

export const luanFacts: TaxFactRow[] = [
  idFact("name.first", LUAN.firstName),
  idFact("name.last", LUAN.lastName),
  idFact("ssn", LUAN.ssn),
  idFact("dob", "07/14/1984"),
  idFact("address.street", LUAN.street),
  idFact("address.city", LUAN.city),
  idFact("address.state", LUAN.state),
  idFact("address.zip", LUAN.zip),
  idFact("occupation", "Bartender"),
  idFact("phone", "775-555-0141"),
  fact("identity", SPOUSE_KEYS.firstName, LUAN.spouseFirstName, "verbal"),
  fact("identity", SPOUSE_KEYS.lastName, LUAN.lastName, "verbal"),
  fact("identity", SPOUSE_KEYS.ssn, LUAN.spouseSsn, "verbal"),
  fact("identity", SPOUSE_KEYS.dob, "05/09/1959", "verbal"),
  fact("identity", SPOUSE_KEYS.occupation, "Registered nurse", "verbal"),
  fact("wages", makeW2FactKey("truckee-lantern"), lanternW2, "W-2 from the Truckee Lantern Hotel."),
  fact(
    "wages",
    makeTipsFactKey("truckee-lantern"),
    lanternTips,
    "Daily tip record, Truckee Lantern.",
  ),
  fact(
    "wages",
    makeEmployeeQualifiedTipsFactKey("truckee-lantern"),
    lanternQualifiedTips,
    "Stated by Luan: all his tips are from bartending (Forms 4070 and his tip record).",
  ),
  fact("wages", makeW2FactKey("sierra-basin"), sierraW2, "W-2 from Sierra Basin Medical Center."),
  fact(
    "wages",
    makeEmployeeQualifiedOvertimeFactKey("sierra-basin"),
    sierraOvertime,
    "Stated by Mireille: her pay stubs' overtime pay, at time-and-a-half.",
  ),
  fact(
    "self_employment",
    makeBusinessFactKey(BUSINESS_ID),
    photography,
    "Stated by Luan: his photography business's books.",
  ),
  fact(
    "self_employment",
    makeBusinessQualifiedTipsFactKey(BUSINESS_ID),
    photographyTips,
    "Stated by Luan: his tip log and the platform's Form 1099-K.",
  ),
  fact(
    "other",
    makeCarLoanFactKey("pickup"),
    pickupLoan,
    "Stated by Luan: the lender's year-end statement.",
  ),
  fact(
    "other",
    makeCarLoanFactKey("suv"),
    suvLoan,
    "Stated by Luan: the lender's year-end statement.",
  ),
];
