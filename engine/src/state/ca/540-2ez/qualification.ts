/*
 * Who may use Form 540 2EZ, from the facts and the other forms' resolvers: the
 * booklet's table and its list of returns that "cannot use Form 540 2EZ"
 * (ca-540-2ez-booklet-2025::sec::check-the-table-below-to-make-sure-you-qualify-to-use-form-540-2ez::b01
 * to b03, ::things-you-need-to-know-before-you-complete-form-540-2ez::b01). Each
 * test that fails gives one reason. The tests that need the federal lines run
 * when the lines are figured (qualificationLines.ts).
 */

import {
  BLINDNESS_KEYS,
  CA_HOUSEHOLD_CREDITS_KEY,
  CA_PAYMENT_KEYS,
  CA_RESIDENCY,
  CA_RESIDENCY_DECISION_KEY,
  CA_RETURN_AMOUNT_KEYS,
  isDividendFactKey,
  isInterestFactKey,
  isStatutoryEmployeeW2,
  isW2FactKey,
  readCaScheduleCaStatedAmounts,
  SPOUSE_KEYS,
  type CaHouseholdCreditsFactValue,
  type DividendFactValue,
  type InterestFactValue,
  type W2FactValue,
} from "../../../facts/index.js";
import { form5471Totals } from "../../../federal/5471/corporations.js";
import { form5471DividendGap } from "../../../federal/5471/receivers.js";
import { k1KeysWithRoute } from "../../../federal/passThrough/receipts.js";
import { sum } from "../../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  num,
  text,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { ssn } from "../../../values.js";
import { californiaWithholdingOtherForms } from "../540/withholding.js";
import { asFullYearResident, FORMS_ONLY_WITH_540 } from "../540nr/californiaForms.js";
import { resolveHsaEarnings } from "../schedule-ca/hsaEarnings.js";
import { resolveSchedulePInfo } from "../schedule-p/resolveInfo.js";

/*
 * The forms that file with Form 540 only and that Form 540 2EZ still allows:
 * FTB 3514 (lines 23a to 23c) and FTB 3853 (line 27: "go to form FTB 3853 to
 * determine if you have an individual shared responsibility penalty",
 * ::line-27-individual-shared-responsibility-isr-penalty::b01). FTB 5805 is not
 * attached: "If you did not pay enough through withholding, you may have an
 * underpayment penalty. The FTB will figure the underpayment penalty for you"
 * (::line-33-tax-due::b01).
 */
const ALLOWED_WITH_2EZ = new Set(["form-3514", "form-3853", "form-5805"]);

const CALIFORNIA = "CA";

/* "General | California resident entire year": undefined while the residency is not stated. */
function residencyReason(inputs: ResolverInputs): string | undefined | "waiting" {
  const residency = inputs.decisionByKey.get(CA_RESIDENCY_DECISION_KEY);
  if (residency === undefined) return "waiting";
  return residency === CA_RESIDENCY.fullYear
    ? undefined
    : "Form 540 2EZ is for a California resident for the entire year; this return files Form 540NR.";
}

/* "Filing Status | Single Married/RDP filing jointly Head of household Qualifying surviving spouse/RDP". */
function filingStatusReason(inputs: ResolverInputs): string | undefined | "waiting" {
  const status = filingStatusOf(inputs);
  if (status === undefined) return "waiting";
  return status === "married_filing_separately"
    ? "A married/RDP person who files a separate return cannot use Form 540 2EZ; file Form 540."
    : undefined;
}

/* "General | ... Not blind": the taxpayer, and the spouse on a joint return. */
function blindReason(inputs: ResolverInputs): string | undefined {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const blind =
    inputs.factByKey.get(BLINDNESS_KEYS.taxpayer) === true ||
    (joint && inputs.factByKey.get(BLINDNESS_KEYS.spouse) === true);
  return blind
    ? "A visually impaired filer claims the blind exemption on Form 540, not Form 540 2EZ."
    : undefined;
}

/* "You made estimate payments or have an estimated tax payment transfer from 2024"; an FTB 3519 payment too (FAQ 3). */
function paymentsReason(inputs: ResolverInputs): string | undefined {
  const paid = sum(...Object.values(CA_PAYMENT_KEYS).map((key) => num(inputs, key)));
  return paid > 0
    ? "A return with California estimated tax, a 2024 overpayment applied or an extension payment cannot use Form 540 2EZ (Payments: only W-2 and 1099-R withholding)."
    : undefined;
}

/* "Payments | Only withholding shown on federal Form(s) W-2 and 1099-R"; Form 592-B / 593 withholding rules out 2EZ. */
function otherWithholdingReason(
  inputs: ResolverInputs,
  retirement: number | undefined,
): string | undefined {
  const realEstateOrOther = sum(
    num(inputs, CA_RETURN_AMOUNT_KEYS.withholding592B),
    num(inputs, CA_RETURN_AMOUNT_KEYS.withholding593),
  );
  if (realEstateOrOther > 0) {
    return "California withholding from Form 592-B or Form 593 cannot go on Form 540 2EZ (Payments: only W-2 and 1099-R withholding); file Form 540.";
  }
  const other = sum(
    californiaWithholdingOtherForms(inputs),
    retirement === undefined ? 0 : -retirement,
  );
  return other > 0
    ? "California tax withheld on a form other than a W-2 or a 1099-R cannot go on Form 540 2EZ (Payments: only W-2 and 1099-R withholding)."
    : undefined;
}

/*
 * "You have income from a source outside of California" (line-9-total-wages::b01):
 * a non-statutory W-2 whose state box names another state, or with box 1 > 0
 * where box 15/16 is blank or box 16 is below box 1 (out-of-state wages).
 */
function otherStateWagesReason(inputs: ResolverInputs): string | undefined {
  const w2s = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue)
    .filter((w2) => !isStatutoryEmployeeW2(w2));
  const otherState = w2s.some((w2) => {
    const state = w2.box15?.trim().toUpperCase();
    if (state !== undefined && state !== "" && !state.startsWith(CALIFORNIA)) return true;
    if (sum(w2.box1) <= 0) return false;
    return (
      state === undefined || state === "" || w2.box16 === undefined || sum(w2.box16) < sum(w2.box1)
    );
  });
  return otherState
    ? "A W-2 with wages outside California (non-CA box 15, blank box 15/16, or box 16 below box 1) cannot use Form 540 2EZ; file Form 540 (line-9-total-wages::b01)."
    : undefined;
}

/*
 * Line 13: capital gain distributions only "if ... The federal Form 1099-DIV
 * does not have amounts in box 2b, 2c, or 2d"; line 11: exempt-interest
 * dividends or Form 5471 CFC dividends may be a federal/state difference.
 */
function dividendReason(inputs: ResolverInputs): string | undefined {
  const forms = factsInCategory(inputs, "investment_income")
    .filter((row) => isDividendFactKey(row.key))
    .map((row) => row.value as DividendFactValue);
  if (forms.some((form) => sum(form.box2b, form.box2d) > 0)) {
    return "A 1099-DIV with an amount in box 2b, 2c or 2d is a capital gain that Form 540 2EZ cannot report (line-13::b01).";
  }
  if (forms.some((form) => sum(form.box12) > 0)) {
    return "Exempt-interest dividends may be taxed by California and not federally, a difference Form 540 2EZ cannot report (line-11::b01).";
  }
  const taxpayerSsn = text(inputs, "identity.ssn");
  const spouseSsn = text(inputs, SPOUSE_KEYS.ssn);
  const cfcDividendGap = form5471DividendGap(form5471Totals(inputs), {
    filingStatus: filingStatusOf(inputs),
    taxpayerSSN: taxpayerSsn === undefined ? undefined : ssn(taxpayerSsn),
    spouseSSN: spouseSsn === undefined ? undefined : ssn(spouseSsn),
  });
  return cfcDividendGap !== undefined
    ? "Form 5471 Schedule I reports foreign corporation dividends that Form 540 2EZ cannot report (line-11-total-dividend-income::b01); file Form 540."
    : undefined;
}

/*
 * Any stated Schedule CA (540) Part I addition or subtraction (lines 1b–1i, 2b,
 * 3b, 4b, 5b, etc.) is a federal/state income or adjustment difference that
 * Form 540 2EZ cannot report because Schedule CA does not file with it.
 */
function scheduleCaAdjustmentsReason(inputs: ResolverInputs): string | undefined {
  const stated = readCaScheduleCaStatedAmounts(inputs.facts);
  const partIEntry = [
    ...Object.entries(stated.subtractions),
    ...Object.entries(stated.additions),
  ].find(([line, amount]) => !line.startsWith("p2_") && (amount ?? 0) !== 0);
  return partIEntry !== undefined
    ? `Stated Schedule CA (540) federal/state difference on line ${partIEntry[0]} cannot be reported on Form 540 2EZ; file Form 540.`
    : undefined;
}

/*
 * Line 10 takes 1099-INT box 1 only (line-10-total-interest-income::b01).
 * Federally exempt interest (box 8) from non-California bonds is taxed by
 * California: Form 540 adds it on Schedule CA line 2 column C
 * (ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b03), and the 2EZ
 * has no line for it ("income from a source not listed on this form"). The
 * 1099-INT does not name the issuing state, so any box 8 amount rules the
 * form out, as an exempt-interest dividend and a K-1's tax-exempt interest do.
 */
function interestReason(inputs: ResolverInputs): string | undefined {
  if (k1KeysWithRoute(inputs, "form_1040_line_2a").length > 0) {
    return "Tax-exempt interest on a Schedule K-1 may be taxed by California, an addition Form 540 2EZ has no line for (line-10-total-interest-income::b01); file Form 540.";
  }
  const exempt = factsInCategory(inputs, "investment_income")
    .filter((row) => isInterestFactKey(row.key))
    .some((row) => sum((row.value as InterestFactValue).box8) > 0);
  return exempt
    ? "Tax-exempt interest (1099-INT box 8) from non-California bonds is taxed by California, an addition Form 540 2EZ has no line for (line-10-total-interest-income::b01); file Form 540."
    : undefined;
}

/*
 * California taxes the interest and dividends an HSA earns each year, on
 * Schedule CA lines 2 and 3 column C
 * (ftb-pub-1001-2025::sec::health-savings-account-hsa::b01); the 2EZ has no
 * line for them ("income from a source not listed on this form"). Stated
 * earnings above 0 rule the form out; 0 does not. While an HSA's earnings are
 * not stated the form asks for them (resolveInfo.ts).
 */
function hsaEarningsReason(inputs: ResolverInputs): string | undefined {
  const earnings = resolveHsaEarnings(inputs).caHsaEarnings;
  if (earnings === undefined || earnings === "waits") return undefined;
  return earnings.interest > 0 || earnings.dividends > 0
    ? "The HSA earned interest or dividends, which California taxes on Schedule CA (540) lines 2 and 3 column C; Form 540 2EZ has no line for them. File Form 540."
    : undefined;
}

/*
 * DECISION (2026-11-28, by the author): Tier 2 railroad retirement benefits
 * rule the form out. Text A, the table: "Types of Income | ... Tier 1 and
 * Tier 2 railroad retirement payments" (check-the-table...::b01). Text B, line
 * 12: a federal/state difference arises from "Tier 2 railroad retirement
 * benefits ... If you have a federal/state difference in the taxable amount of
 * pension income, you cannot file Form 540 2EZ" (line-12-total-pension-income::b01).
 * The engine follows Text B, the line's own rule; Tier 1 benefits are social
 * security, which the form leaves out. The engine reads no RRB-1099-R, so no
 * test is needed today: a Tier 2 1099-R would come with that document's facts.
 */

/* Form 540-only household credits (Joint Custody HOH code 170, Dependent Parent code 173, Senior HOH code 163). */
function householdCreditsReason(inputs: ResolverInputs): string | undefined {
  const household = inputs.factByKey.get(CA_HOUSEHOLD_CREDITS_KEY);
  const claimed =
    typeof household === "object" &&
    household !== null &&
    Object.values(household as CaHouseholdCreditsFactValue).some((value) => value === true);
  return claimed
    ? "This return claims a Form 540 household credit (Joint Custody HOH, Dependent Parent, or Senior HOH) that Form 540 2EZ cannot carry; file Form 540."
    : undefined;
}

/*
 * A form that files with Form 540 only and that the return would need: each
 * is a credit, an income, a tax or an adjustment that Form 540 2EZ has no line
 * for ("You have income from a source not listed on this form"; "Credits |
 * Nonrefundable Renter's Credit ... Refundable Foster Youth Tax Credit").
 */
function formsOnly540Reason(inputs: ResolverInputs): string | undefined {
  const resident = asFullYearResident(inputs);
  const needed = FORMS_ONLY_WITH_540.filter(
    ({ formId, resolve }) =>
      !ALLOWED_WITH_2EZ.has(formId) && resolve(resident).mustFile?.[formId]?.value === true,
  ).map(({ name }) => name);
  if (resolveSchedulePInfo(resident).mustFile?.["schedule-p"]?.value === true) {
    needed.push("Schedule P (540)");
  }
  return needed.length > 0
    ? `This return needs ${needed.join(", ")}, which Form 540 2EZ cannot carry; file Form 540.`
    : undefined;
}

export interface FactQualification {
  reasons: string[];
  waits: boolean;
}

/* Every test the facts settle. */
export function factQualification(
  inputs: ResolverInputs,
  retirementCaWithholding: number | undefined,
): FactQualification {
  const settled = [residencyReason(inputs), filingStatusReason(inputs)];
  const reasons = [
    ...settled,
    blindReason(inputs),
    paymentsReason(inputs),
    otherWithholdingReason(inputs, retirementCaWithholding),
    otherStateWagesReason(inputs),
    dividendReason(inputs),
    interestReason(inputs),
    scheduleCaAdjustmentsReason(inputs),
    hsaEarningsReason(inputs),
    householdCreditsReason(inputs),
    formsOnly540Reason(inputs),
  ].filter((reason): reason is string => typeof reason === "string" && reason !== "waiting");
  return { reasons, waits: settled.includes("waiting") };
}
