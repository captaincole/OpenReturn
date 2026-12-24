/* W-2s for householdLayouts.test.ts: an ordinary one, a move, gross pay, and every box full. */

import type { PrintedW2, W2EarningsLine } from "../../scenarios/documents/printedW2.js";

export const W2: PrintedW2 = {
  employerName: "Larkmoor Instruments Inc.",
  employerEin: "00-0008801",
  box1: 412386.52,
  box2: 85104.77,
  box3: 176100,
  box4: 10918.2,
  box5: 435886.52,
  box6: 8443.34,
  box12: [
    { code: "C", amount: 714.36 },
    { code: "D", amount: 23500 },
    { code: "W", amount: 4300 },
    { code: "DD", amount: 18211.44 },
  ],
  box13: { retirementPlan: true },
  box14: [
    { label: "RSU", amount: 138220.19 },
    { label: "ESPP", amount: 3140 },
  ],
  box15: "TX",
  controlNumber: "004417 R9K/7QX",
};

/* Texas until June, California after. */
export const W2_MOVE: PrintedW2 = {
  ...W2,
  box14: [
    { label: "CASDI", amount: 2662.85 },
    { label: "RSU", amount: 138220.19 },
  ],
  moreStates: [{ box15: "CA", employerStateId: "123-4567-8", box16: 221904.18, box17: 18402.66 }],
};

const everyBox: W2EarningsLine["boxes"] = ["box1", "box3", "box5", "box16"];

/* The gross pay and the deductions explain the boxes to the cent. */
export const W2_GROSS: PrintedW2 = {
  ...W2,
  earnings: {
    grossPay: 442372.16,
    less: [
      { label: "medical, dental and vision (Cafe 125)", amount: 5200, boxes: everyBox },
      { label: "dependent care FSA (Cafe 125)", amount: 2000, boxes: everyBox },
    ],
  },
};

export const W2_FULL: PrintedW2 = {
  owner: "spouse",
  employerName:
    "Northern Cascade Regional Integrated Health, Hospital and Research Systems Association of the Pacific Coast, Incorporated",
  employerEin: "00-0008899",
  employerAddress: {
    line1: "One Commerce Exchange Plaza, North Tower",
    line2: "41st Floor, Mail Stop 41-207",
    city: "Rancho Santa Margarita",
    state: "CA",
    zip: "92688-4417",
  },
  employee: {
    firstName: "Maximiliana",
    middleInitial: "T",
    lastName: "Vandersloot-Featherstonehaugh",
    suffix: "III",
    ssn: "400-00-8802",
    address: {
      line1: "28841 Avenida de las Estrellas del Norte",
      line2: "Apt 1207-B",
      city: "Rancho Santa Margarita",
      state: "CA",
      zip: "92688-4417",
    },
  },
  box1: 1912386.52,
  box2: 685104.77,
  box3: 163659.45,
  box4: 10918.2,
  box5: 1948886.52,
  box6: 44208.85,
  box7: 12440.55,
  box8: 1015.25,
  box10: 5000,
  box11: 125000,
  box12: [
    { code: "C", amount: 1714.36 },
    { code: "D", amount: 31000 },
    { code: "W", amount: 8550 },
    { code: "DD", amount: 28211.44 },
    { code: "AA", amount: 7500 },
    { code: "V", amount: 412000.5 },
    { code: "II", amount: 640.12 },
    { code: "L", amount: 980 },
    { code: "BB", amount: 23500 },
  ],
  box13: { statutoryEmployee: true, retirementPlan: true, thirdPartySickPay: true },
  box14: [
    { label: "CASDI", amount: 23386.64 },
    { label: "RSU", amount: 1138220.19 },
    { label: "QUALIFIED TIPS", amount: 12440.55 },
    { label: "QUAL OT PREMIUM", amount: 4210.4 },
    { label: "ESPP DISQUALIFYING DISP", amount: 3140 },
    { label: "UNION DUES", amount: 988 },
    { label: "IMPUTED AUTO", amount: 7200.25 },
  ],
  box15: "CA",
  employerStateId: "123-4567-8",
  box16: 1211040.1,
  box17: 131906.77,
  box18: 1912386.52,
  box19: 1204.08,
  box20: "SF CITY",
  moreStates: [
    {
      box15: "OR",
      employerStateId: "0012345-6",
      box16: 701346.42,
      box17: 62218.03,
      box18: 701346.42,
      box19: 512.6,
      box20: "TRIMET",
    },
    { box15: "AZ", employerStateId: "07-123456 Q", box16: 1200, box17: 30 },
  ],
  corrected: true,
  controlNumber: "0000441788219930100012 RSM",
};

/* These details leave a rest, which the summary prints as other items. */
export const W2_FULL_GROSS: PrintedW2 = {
  ...W2_FULL,
  earnings: {
    grossPay: 1989172.16,
    plus: [{ label: "relocation gross-up", amount: 12000, boxes: everyBox }],
    less: [
      { label: "medical, dental and vision (Cafe 125)", amount: 18200, boxes: everyBox },
      {
        label: "health savings account (Cafe 125)",
        amount: 4300,
        boxes: ["box1", "box3", "box5"],
      },
      { label: "parking and transit", amount: 3900, boxes: everyBox },
      { label: "health care FSA (Cafe 125)", amount: 3300, boxes: everyBox },
    ],
  },
};
