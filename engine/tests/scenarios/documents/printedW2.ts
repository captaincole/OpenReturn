/*
 * A W-2 as it is printed, for every W-2 layout. The fact holds one state and no
 * control number; the paper can hold more. A W2FactValue is a PrintedW2.
 */

import type { W2Address, W2FactValue } from "../../../src/facts/index.js";
import type { DocumentParties } from "./layout.js";

export interface W2StateLine {
  box15: string;
  employerStateId?: string;
  box16?: number;
  box17?: number;
  box18?: number;
  box19?: number;
  box20?: string;
}

export type WageBox = "box1" | "box3" | "box5" | "box16";

/* One line between gross pay and the wages in the boxes it names. Amounts are positive. */
export interface W2EarningsLine {
  label: string;
  amount: number;
  boxes: WageBox[];
}

export interface W2Earnings {
  grossPay: number;
  less?: W2EarningsLine[];
  plus?: W2EarningsLine[];
}

export interface PrintedW2 extends W2FactValue {
  controlNumber?: string; // Box d
  employerStateId?: string; // Box 15, beside the state
  box18?: number; // Local wages
  /* The second state of a move during the year. */
  moreStates?: W2StateLine[];
  /*
   * The word "CORRECTED" on the employee's copies: the employer found the error
   * before it filed the W-2 (General Instructions for Forms W-2 and W-3). A
   * correction after that is a Form W-2c, another form.
   */
  corrected?: boolean;
  /* What the summary beside a stacked W-2 adds. Deferrals and life insurance come from box 12. */
  earnings?: W2Earnings;
}

/* A value and the path it is recorded under. */
export interface Entry {
  name: string;
  nameField: string;
  amount: number;
  amountField: string;
}

/* One W-2: what does not fit goes on another with the same names and no wages. */
export interface W2Sheet {
  boxes: Partial<PrintedW2>;
  box12: Entry[];
  box14: Entry[];
  states: Array<Partial<W2StateLine> & { path: string }>;
}

const chunk = <Item>(items: Item[], size: number, index: number): Item[] =>
  items.slice(index * size, (index + 1) * size);

export function w2Sheets(
  w2: PrintedW2,
  room: { box12: number; box14: number; states: number },
): W2Sheet[] {
  const box12 = (w2.box12 ?? []).map(({ code, amount }, index) => ({
    name: code,
    nameField: `box12.${index}.code`,
    amount,
    amountField: `box12.${index}.amount`,
  }));
  const box14 = (w2.box14 ?? []).map(({ label, amount }, index) => ({
    name: label,
    nameField: `box14.${index}.label`,
    amount,
    amountField: `box14.${index}.amount`,
  }));
  const { box15, employerStateId, box16, box17, box18, box19, box20 } = w2;
  const states = [
    { box15, employerStateId, box16, box17, box18, box19, box20, path: "" },
    ...(w2.moreStates ?? []).map((line, index) => ({ ...line, path: `moreStates.${index}.` })),
  ];
  const count = Math.max(
    Math.ceil(box12.length / room.box12),
    Math.ceil(box14.length / room.box14),
    Math.ceil(states.length / room.states),
  );
  return Array.from({ length: count }, (_, index) => ({
    boxes: index === 0 ? w2 : { corrected: w2.corrected, controlNumber: w2.controlNumber },
    box12: chunk(box12, room.box12, index),
    box14: chunk(box14, room.box14, index),
    states: chunk(states, room.states, index),
  }));
}

export interface Person {
  name: string;
  tin: string;
  street: string;
  cityStateZip: string;
}

const streetOf = (address: W2Address): string =>
  [address.line1, address.line2].filter(Boolean).join(" ");
const cityOf = ({ city, state, zip }: W2Address): string => `${city}, ${state} ${zip}`;

/* The names and addresses. The W-2's own come first; the parties fill what it leaves out. */
export function w2People(
  w2: PrintedW2,
  { issuer, recipient }: DocumentParties,
): { employer: Person; employee: Person } {
  const { employee, employerAddress } = w2;
  const fullName =
    employee &&
    [employee.firstName, employee.middleInitial, employee.lastName, employee.suffix]
      .filter(Boolean)
      .join(" ");
  return {
    employer: {
      name: w2.employerName,
      tin: w2.employerEin,
      street: employerAddress ? streetOf(employerAddress) : issuer.street,
      cityStateZip: employerAddress ? cityOf(employerAddress) : issuer.cityStateZip,
    },
    employee: {
      name: fullName ?? recipient.name,
      tin: employee?.ssn ?? recipient.tin,
      street: employee?.address ? streetOf(employee.address) : recipient.street,
      cityStateZip: employee?.address ? cityOf(employee.address) : recipient.cityStateZip,
    },
  };
}

/* The checkboxes of box 13, in the form's order. */
/* "All of the 2025 Forms W-2 ... have been updated to show the new OMB Number" (2025 General Instructions, What's New). */
export const ombOfW2 = (taxYear: number): string =>
  `OMB No. ${taxYear < 2025 ? "1545-0008" : "1545-0029"}`;

export const BOX_13 = [
  ["statutoryEmployee", "Statutory employee"],
  ["retirementPlan", "Retirement plan"],
  ["thirdPartySickPay", "Third-party sick pay"],
] as const;
