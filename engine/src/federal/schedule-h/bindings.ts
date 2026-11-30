import { defineForm } from "../../defineForm.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { SSN } from "../../values.js";
import type { ScheduleHFilingInfo } from "./filingInfo.js";
import {
  ADDITIONAL_MEDICARE_WITHHOLDING_THRESHOLD,
  line9,
  lineA,
  lineAEmployees,
  lineB,
  lineC,
  lines7to9,
  partI,
} from "./lines.js";
import { page2Bindings } from "./page2Bindings.js";
import type { ScheduleH } from "./types.js";

const yes = (value: boolean | undefined) => (value === undefined ? undefined : value);
const no = (value: boolean | undefined) => (value === undefined ? undefined : !value);

export function register(): void {
  defineForm<ScheduleH, ScheduleHFilingInfo>("schedule-h", {
    bindings: {
      "0.header.employer_name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      // The EIN widget is a 9-box comb: digits only.
      "0.header.ein": (_, info) => info.householdEmployerEin?.replace(/\D/g, ""),
      "0.line.A_yes": (_, info) => yes(lineA(info)),
      "0.line.A_no": (_, info) => no(lineA(info)),
      "0.line.B_yes": (_, info) => yes(lineB(info)),
      "0.line.B_no": (_, info) => no(lineB(info)),
      "0.line.C_yes": (_, info) => yes(lineC(info)),
      "0.line.C_no": (_, info) => no(lineC(info)),
      "0.line.1": (_, info) =>
        partI(info)
          ? roundDollars(
              sum(...lineAEmployees(info).map((employee) => employee.socialSecurityWages)),
            )
          : undefined,
      // 12.4%: employee and employer share together.
      "0.line.2": (form) =>
        form["0.line.1"] === undefined ? undefined : roundDollars(form["0.line.1"] * 0.124),
      "0.line.3": (_, info) =>
        partI(info)
          ? roundDollars(sum(...lineAEmployees(info).map((employee) => employee.medicareWages)))
          : undefined,
      "0.line.4": (form) =>
        form["0.line.3"] === undefined ? undefined : roundDollars(form["0.line.3"] * 0.029),
      "0.line.5": (_, info) =>
        partI(info)
          ? roundDollars(
              sum(
                ...lineAEmployees(info).map((employee) =>
                  atLeast(0, employee.medicareWages - ADDITIONAL_MEDICARE_WITHHOLDING_THRESHOLD),
                ),
              ),
            )
          : undefined,
      "0.line.6": (form) =>
        form["0.line.5"] === undefined ? undefined : roundDollars(form["0.line.5"] * 0.009),
      "0.line.7": (_, info) =>
        lines7to9(info)
          ? roundDollars(
              sum(
                ...(info.householdEmployees ?? []).map((employee) => employee.federalTaxWithheld),
              ),
            )
          : undefined,
      "0.line.8": (form, info) =>
        lines7to9(info)
          ? sum(form["0.line.2"], form["0.line.4"], form["0.line.6"], form["0.line.7"])
          : undefined,
      "0.line.9_yes": (_, info) => yes(line9(info)),
      "0.line.9_no": (_, info) => no(line9(info)),
      // Parts II to IV (page2Bindings.ts).
      ...page2Bindings,
    },

    formatters: {
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
