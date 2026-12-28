/* What the two W-2 layouts of a payroll provider share. */

import type { W2Address, W2FactValue } from "../../../src/facts/index.js";
import type { FormW2Options } from "./formW2.js";

export interface ProviderW2Options extends FormW2Options {
  controlNumber?: string; // Box d
}

export interface Person {
  name: string;
  tin: string;
  street: string;
  cityStateZip: string;
}

const person = (name: string, tin: string, address: W2Address | undefined): Person => ({
  name,
  tin,
  street: [address?.line1, address?.line2].filter(Boolean).join(" "),
  cityStateZip: address ? `${address.city}, ${address.state} ${address.zip}` : "",
});

export function w2People(w2: W2FactValue): { employer: Person; employee: Person } {
  const { employee, employerName, employerEin, employerAddress } = w2;
  const { firstName, middleInitial, lastName, suffix } = employee ?? {};
  const fullName = [firstName, middleInitial, lastName, suffix].filter(Boolean).join(" ");
  return {
    employer: person(employerName, employerEin, employerAddress),
    employee: person(fullName, employee?.ssn ?? "", employee?.address),
  };
}

/* A value that the layout has no line for would be missing from the page. */
export function checkRoom(w2: W2FactValue, room: { box12: number; box14: number }) {
  for (const box of ["box12", "box14"] as const) {
    const count = w2[box]?.length ?? 0;
    if (count > room[box])
      throw new Error(`${w2.employerName}: ${box} has ${count} entries, room for ${room[box]}`);
  }
}

/* "All of the 2025 Forms W-2 ... have been updated to show the new OMB Number" (2025 General Instructions, What's New). */
export const OMB_NUMBER = "OMB No. 1545-0029";

/* The checkboxes of box 13, in the form's order. */
export const BOX_13 = [
  ["statutoryEmployee", "Statutory employee"],
  ["retirementPlan", "Retirement plan"],
  ["thirdPartySickPay", "Third-party sick pay"],
] as const;
