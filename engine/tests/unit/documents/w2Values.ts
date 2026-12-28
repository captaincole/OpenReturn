/* The W-2 of issuerLayouts.test.ts. Gross pay and the deductions explain boxes 1, 3, 5 and 16 to the cent. */

import type { W2FactValue } from "../../../src/facts/index.js";
import type { StackedW2Options } from "../../scenarios/documents/formW2Stacked.js";

export const W2: W2FactValue = {
  employerName: "Larkmoor Instruments Inc.",
  employerEin: "00-0008801",
  employerAddress: {
    line1: "4100 Quarry Bend Road",
    city: "Sacramento",
    state: "CA",
    zip: "95899",
  },
  employee: {
    firstName: "Dana",
    middleInitial: "R",
    lastName: "Hollowell",
    ssn: "400-00-8801",
    address: { line1: "118 Birchrow Lane", city: "Sacramento", state: "CA", zip: "95899" },
  },
  box1: 87034.8,
  box2: 11208.44,
  box3: 93922.8,
  box4: 5823.21,
  box5: 93922.8,
  box6: 1361.88,
  box12: [
    { code: "C", amount: 142.8 },
    { code: "D", amount: 6888 },
    { code: "W", amount: 1500 },
    { code: "DD", amount: 9842.16 },
  ],
  box13: { retirementPlan: true },
  box14: [{ label: "CASDI", amount: 1125.36 }],
  box15: "CA",
  box16: 88534.8,
  box17: 4310.62,
};

export const W2_OPTIONS: StackedW2Options = {
  employerStateId: "123-4567-8",
  controlNumber: "004417 R9K/7QX",
  earnings: {
    grossPay: 98400,
    less: [
      {
        label: "medical, dental and vision (Cafe 125)",
        amount: 3120,
        boxes: ["box1", "box3", "box5", "box16"],
      },
      /* California taxes what goes into a health savings account. */
      {
        label: "health savings account (Box 12, code W)",
        amount: 1500,
        boxes: ["box1", "box3", "box5"],
      },
    ],
  },
};
