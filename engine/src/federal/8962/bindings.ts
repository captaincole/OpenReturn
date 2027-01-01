/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type FormAccessor } from "../../defineForm.js";
import { atLeast, numberOrBlank, roundDollars, sum, wholePart } from "../../money.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { files2555 } from "../2555/results.js";
import { withForm8814 } from "../8814/totals.js";
import {
  ABOVE_CAP_PERCENT,
  annualContributionAmount,
  applicableFigure2025,
  FIGURE_SCALE,
  FPL_2024_CONTIGUOUS_BASE,
  FPL_2024_CONTIGUOUS_PER_PERSON,
  FPL_MULTIPLE_CAP,
  ptcLine5,
} from "./core.js";
import type { Form8962FilingInfo } from "./filingInfo.js";
import { highestPovertyLineState } from "./resolveInfo.js";

const FORM_2555_MAGI =
  "Form 2555 files: Worksheet 1-1 line 3 adds its lines 45 and 50 to the modified AGI, and the engine does not model the premium tax credit with Form 2555.";

// MANUAL EDIT: isApplicableTaxpayer moved to lines.ts, which binds lines 9–36.
import { isApplicableTaxpayer, partsFourFiveBindings, partTwoBindings } from "./lines.js";
import type { Form8962 } from "./types.js";

/* Line 4, Tables 1-1 to 1-3 (the 2024 poverty lines): family size 1, and each person over 1. */
const POVERTY_LINE_48_STATES_DC = {
  base: FPL_2024_CONTIGUOUS_BASE,
  perPerson: FPL_2024_CONTIGUOUS_PER_PERSON,
};
const POVERTY_LINE_ALASKA = { base: 18_810, perPerson: 6_730 };
const POVERTY_LINE_HAWAII = { base: 17_310, perPerson: 6_190 };

const LOWEST_REGULAR_PERCENT = 100;
const MONTHS_PER_YEAR = 12;

const BELOW_POVERTY_LINE =
  "Household income below 100% of the poverty line needs the Marketplace-estimate or lawfully-present tests, which the engine does not model.";

type Info = Form8962FilingInfo;
type Form = FormAccessor<Form8962>;

/* Highest-FPL state across home address, Form 1095-A states, and optional override (26 CFR 1.36B-1(h)). */
function povertyLineState(info: Info): string | undefined {
  return highestPovertyLineState([info.homeAddressState, info.ptcPovertyLineState]);
}

/* Line 2b waits for the dependents' stated modified AGI, or for an answer of a child's Form 8814. */
const dependentsIncomeWaits = (info: Info): boolean =>
  info.dependentsModifiedAgi === undefined || info.form8814Totals?.kind === "waits";

/* The Table 1 row for the highest-FPL state of residence. */
function povertyTable(state: string) {
  if (state === "AK") return POVERTY_LINE_ALASKA;
  if (state === "HI") return POVERTY_LINE_HAWAII;
  return POVERTY_LINE_48_STATES_DC;
}

/* Lines 7–8b: the applicable figure in ten-thousandths; blank when skipped (not an applicable taxpayer). */
function contributionFigure(form: Form, info: Info) {
  const line5 = form["0.line.5_household_income_percent_fpl"];
  if (line5 === undefined || isApplicableTaxpayer(info) !== true) return undefined;
  if (line5 < LOWEST_REGULAR_PERCENT) return unsupported(BELOW_POVERTY_LINE);
  return applicableFigure2025(line5);
}

export function register(): void {
  defineForm<Form8962, Form8962FilingInfo>("form-8962", {
    bindings: {
      // MANUAL EDIT: no combined-name fact; concatenate first + last. The MFJ spouse name is not modeled.
      "0.header.taxpayer_name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      "0.header.a_mfs_exception": (_, info) => {
        if (info.filingStatus === undefined) return undefined;
        if (info.filingStatus !== "married_filing_separately") return false;
        return info.ptcMfsException;
      },
      /*
       * MANUAL EDIT: you (if not claimable as another's dependent), an MFJ spouse
       * (if not claimable), and each claimed dependent (irs-8962-inst-2025::sec::terms-you-may-need-to-know::b01).
       */
      "0.line.1_tax_family_size": (_, info) => {
        if (info.filingStatus === undefined || info.dependentCount === undefined) return undefined;
        const taxpayer = info.claimableTaxpayer === true ? 0 : 1;
        const spouse =
          info.filingStatus === "married_filing_jointly" && info.claimableSpouse !== true ? 1 : 0;
        return taxpayer + spouse + info.dependentCount;
      },
      /*
       * MANUAL EDIT: Worksheet 1-1. Line 3 (Form 2555 lines 45 and 50) is 0 without
       * Form 2555; with it, a gap. Waits while Form 1040 line 2a waits on a K-1's
       * tax-exempt interest (gapsOnRead handles an unsupported line 2a).
       */
      "0.line.2a_modified_agi": (form, info) => {
        if (files2555(info)) return unsupported(FORM_2555_MAGI);
        const agi = numberOrBlank(form["form-1040.line.11a"]);
        if (agi === undefined) return undefined;
        const taxExemptInterest = numberOrBlank(form["form-1040.line.2a"]);
        if (
          taxExemptInterest === undefined &&
          info.passThroughTaxExemptInterest?.kind === "waiting"
        ) {
          return undefined;
        }
        const benefits = numberOrBlank(form["form-1040.line.6a"]);
        const taxable = numberOrBlank(form["form-1040.line.6b"]);
        if (benefits !== undefined && taxable === undefined) return undefined;
        const nontaxableBenefits = atLeast(0, sum(benefits) - sum(taxable));
        return sum(agi, taxExemptInterest, nontaxableBenefits);
      },
      /*
       * MANUAL EDIT: Worksheet 1-2, the stated modified AGI of the dependents who
       * must file a return, and each child's income on Form 8814. Blank when
       * neither applies ("Complete line 2b only if your dependent(s) is required
       * to file an income tax return", irs-8962-inst-2025::sec::line-2b-2::b01).
       *
       * DECISION (2026-12-23, by the author, 8962-2): a child on Form 8814 counts
       * here with the income that is not in the parents' AGI. The instructions:
       * "you must include on line 1 of Worksheet 1-2 the sum of the tax-exempt
       * interest from Form 8814, line 1b; the lesser of Form 8814, line 4 or line
       * 5" (::line-2b::b01). Section 36B(d)(2)(A)(ii) adds only the family members
       * who "were required to file a return", and section 1(g)(7)(A) says that such
       * a child "shall not be required to file a return". The engine follows the
       * instructions, because the regulation settles it: the taxpayer's modified
       * AGI includes "the modified adjusted gross income of a child for whom an
       * election under section 1(g)(7) is made" (cfr-26-2025::sec::s1.36b-1::e).
       */
      "0.line.2b_dependents_modified_agi": (_, info) => {
        if (dependentsIncomeWaits(info)) return undefined;
        const stated = roundDollars(info.dependentsModifiedAgi);
        return withForm8814(
          info.form8814Totals,
          stated === 0 ? undefined : stated,
          (totals) => totals.ptcWorksheet12Line1,
        );
      },
      // "Combine them even if one or both of them are negative. If the total is less than zero, enter -0- on line 3."
      "0.line.3_household_income": (form, info) => {
        const line2a = form["0.line.2a_modified_agi"];
        if (line2a === undefined || dependentsIncomeWaits(info)) return undefined;
        return atLeast(0, sum(line2a, form["0.line.2b_dependents_modified_agi"]));
      },
      // MANUAL EDIT: 26 CFR 1.36B-1(h) — highest FPL across home address, Form 1095-A states, and optional override.
      "0.line.4_alaska": (_, info) => {
        const state = povertyLineState(info);
        return state === undefined ? undefined : state === "AK";
      },
      "0.line.4_hawaii": (_, info) => {
        const state = povertyLineState(info);
        return state === undefined ? undefined : state === "HI";
      },
      "0.line.4_other_48_states_dc": (_, info) => {
        const state = povertyLineState(info);
        return state === undefined ? undefined : state !== "AK" && state !== "HI";
      },
      "0.line.4_federal_poverty_line": (form, info) => {
        const familySize = form["0.line.1_tax_family_size"];
        const state = povertyLineState(info);
        if (familySize === undefined || state === undefined) return undefined;
        if (familySize < 1) return undefined;
        const table = povertyTable(state);
        return table.base + table.perPerson * (familySize - 1);
      },
      // Worksheet 2: "Do not round"; drop the decimals. Below 100 still prints.
      "0.line.5_household_income_percent_fpl": (form) => {
        const line3 = form["0.line.3_household_income"];
        const line4 = form["0.line.4_federal_poverty_line"];
        if (line3 === undefined || line4 === undefined) return undefined;
        if (Number.isInteger(line3) && Number.isInteger(line4) && line4 > 0 && line3 >= 0) {
          return ptcLine5(line4, line3);
        }
        if (line3 > line4 * FPL_MULTIPLE_CAP) return ABOVE_CAP_PERCENT;
        return wholePart((line3 * 100) / line4);
      },
      // Printed as Table 2 prints it ("0.0603").
      "0.line.7_applicable_figure": (form, info) => {
        const figure = contributionFigure(form, info);
        if (typeof figure !== "number") return figure;
        return `0.${String(figure).padStart(4, "0")}`;
      },
      "0.line.8a_annual_contribution_amount": (form, info) => {
        const figure = contributionFigure(form, info);
        if (typeof figure !== "number") return figure;
        const line3 = form["0.line.3_household_income"];
        if (line3 === undefined) return undefined;
        return Number.isInteger(line3) && line3 >= 0
          ? annualContributionAmount(line3, figure)
          : roundDollars((line3 * figure) / FIGURE_SCALE);
      },
      "0.line.8b_monthly_contribution_amount": (form, info) => {
        const figure = contributionFigure(form, info);
        if (typeof figure !== "number") return figure;
        const line8a = form["0.line.8a_annual_contribution_amount"];
        return line8a === undefined ? undefined : roundDollars(line8a / MONTHS_PER_YEAR);
      },
      ...partTwoBindings(),
      ...partsFourFiveBindings(),
    },

    // MANUAL EDIT: the SSN renders with dashes.
    formatters: {
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
