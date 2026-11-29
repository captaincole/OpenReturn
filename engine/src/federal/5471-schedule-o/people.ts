/*
 * How Schedule O prints a person. A row that names "filer" takes the person
 * filing Form 5471 from the return: the name and identifying number Form 5471
 * prints (federal/5471/printed.ts) and the home address.
 */

import type { ScheduleOPerson } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import { filerName, filerSsn } from "../5471/printed.js";
import type { ScheduleOCopy } from "./copies.js";

export interface PrintedPerson {
  name?: string;
  address?: string;
  identifyingNumber?: string;
}

/* The filer's home address in one entry: "2214 Bluebonnet Ridge Road, Apt 4, Austin, TX 78704". */
export function homeAddress(info: BaseFilingInfo): string | undefined {
  const { homeAddressLine1, homeAddressApt, homeAddressCity, homeAddressState, homeAddressZip } =
    info;
  if (!homeAddressLine1 || !homeAddressCity || !homeAddressState || !homeAddressZip) {
    return undefined;
  }
  const street = homeAddressApt ? `${homeAddressLine1}, ${homeAddressApt}` : homeAddressLine1;
  return `${street}, ${homeAddressCity}, ${homeAddressState} ${homeAddressZip}`;
}

export function printedPerson(
  person: ScheduleOPerson,
  copy: ScheduleOCopy,
  info: BaseFilingInfo,
): PrintedPerson {
  if (person !== "filer") return person;
  return {
    name: filerName(copy.corporation, info),
    address: homeAddress(info),
    identifyingNumber: filerSsn(copy.corporation, info),
  };
}

/*
 * Section A column (a): "Name, address, and identifying number of
 * shareholder(s) filing this schedule" in one entry; blank until all three
 * are known.
 */
export function nameAddressAndNumber(person: PrintedPerson): string | undefined {
  const { name, address, identifyingNumber } = person;
  if (!name || !address || !identifyingNumber) return undefined;
  return `${name}, ${address}, ${identifyingNumber}`;
}
