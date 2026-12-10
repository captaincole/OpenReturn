import type { InstallmentSaleFactValue } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form4684FilingInfo } from "../4684/filingInfo.js";
import type { Form4797FilingInfo } from "../4797/filingInfo.js";
import { form4797Files, scheduleDGainFromForm4797 } from "../4797/receivers.js";
import type { Form6252FilingInfo } from "../6252/filingInfo.js";
import type { SaleForm } from "../6252/sale.js";
import { routed, type Destination } from "../6252/totals.js";
import type { ScheduleDFilingInfo } from "../schedule-d/filingInfo.js";

/* A binding of any form reads another form's lines through this part of its accessor. */
type CrossFormReader = { readonly [crossFormFieldId: string]: unknown };

/*
 * The Schedule D amounts from property not held for investment, by holding
 * period, in whole dollars: what lines 4d and 4e take out of Schedule D.
 */
export interface NotHeldForInvestment {
  shortTerm: number;
  longTerm: number;
}

const NONE: NotHeldForInvestment = { shortTerm: 0, longTerm: 0 };

/* What the parts below read: the forms that send Schedule D lines 4 and 11 an amount. */
export interface DispositionsInfo
  extends
    BaseFilingInfo,
    Pick<Form4797FilingInfo, "form4797" | "form4797Gap" | "form4797SummaryGap">,
    Pick<Form4684FilingInfo, "form4684CapitalGains" | "businessCasualtyEvents">,
    Pick<Form6252FilingInfo, "form6252Totals">,
    Pick<ScheduleDFilingInfo, "scheduleDSaleDocuments"> {}

type Part = number | Unsupported | undefined;

const INCOME_PRODUCING_CASUALTY_GAP =
  "Form 4797's section 1231 gain on Schedule D line 11 nets a Form 4684 Section B casualty of income-producing property, which is property held for investment, with the business property, and the engine does not split the net gain for Form 4952 line 4d (irs-4952-form-2025::sec::line-4d::b01).";

/*
 * Form 4797 Part I, Schedule D line 11: "Gain from Form 4797, Part I"
 * (irs-1040sd-face-2025::sec::face-part-ii), the net section 1231 gain on
 * property used in a trade or business (rental property included). It is not
 * property held for investment (irs-4952-form-2025::sec::specific-instructions::b02;
 * 26 U.S.C. 163(d)(5)), except a casualty of income-producing property that
 * Form 4684 Section B sends to Form 4797 line 3: then the net gain is a gap.
 */
function section1231Part(info: DispositionsInfo): Part {
  if (!form4797Files(info)) return 0;
  const gain = scheduleDGainFromForm4797(info);
  if (typeof gain === "object") return gain;
  if (gain === undefined) return info.form4797?.waitsForLine8 ? undefined : 0;
  const incomeProducing = (info.businessCasualtyEvents ?? []).some((each) =>
    each.event.properties.some((property) => property.use === "income_producing"),
  );
  return gain > 0 && incomeProducing ? unsupported(INCOME_PRODUCING_CASUALTY_GAP) : gain;
}

/*
 * Form 4684 lines 4 and 11 of Schedule D: Section A's net gain, on property
 * "for personal use" (irs-4684-inst-2025::sec::line-15::b01), not property
 * held for investment.
 */
function personalCasualtyPart(info: DispositionsInfo, period: "shortTerm" | "longTerm"): Part {
  const gains = info.form4684CapitalGains;
  if (gains === undefined || info.mustFile?.["form-4684"]?.value !== true) return 0;
  if (gains.gap !== undefined) return unsupported(gains.gap);
  if (gains.waits) return undefined;
  return gains[period] ?? 0;
}

/*
 * A Form 6252 sale of personal-use property: code 2, "Sale by an individual of
 * personal-use property (within the meaning of section 1275(b)(3))"
 * (irs-6252-form-2025::sec::specific-instructions::b01), or a code 1 timeshare
 * or lot the taxpayer did not hold for investment.
 */
const personalUseSale = (sale: InstallmentSaleFactValue): boolean =>
  sale.use === "capital_asset" &&
  (sale.propertyCode === 2 || (sale.propertyCode === 1 && sale.heldForInvestment === false));

/* A code 1 capital asset whose answer is missing: Form 4952 asks for its fact. */
export const waitsForInvestmentAnswer = (sale: InstallmentSaleFactValue): boolean =>
  sale.use === "capital_asset" && sale.propertyCode === 1 && sale.heldForInvestment === undefined;

/*
 * A Form 8949 row of real estate held for personal use (a main home, a vacation
 * home; schedule-d/realEstateSales.ts): its column (h), the taxable gain after
 * the exclusion, is not from property held for investment. A loss row's (h) is
 * 0 (code L).
 */
function personalRealEstatePart(info: DispositionsInfo, period: "shortTerm" | "longTerm"): Part {
  const gains = info.scheduleDSaleDocuments?.personalUseRealEstate;
  if (gains === undefined) return 0;
  return gains.gap === undefined ? gains[period] : unsupported(gains.gap);
}

function destinationPart(destination: Destination | undefined): Part {
  if (destination === undefined) return 0;
  if (destination.gap !== undefined) return unsupported(`Form 6252: ${destination.gap}`);
  if (destination.waits) return undefined;
  return sum(...destination.amounts);
}

/* What the personal-use installment sales send to Schedule D lines 4 and 11. */
function personalInstallmentParts(info: DispositionsInfo): [Part, Part] {
  const forms: SaleForm[] = info.form6252Totals?.forms ?? [];
  if (forms.some((form) => waitsForInvestmentAnswer(form.sale))) return [undefined, undefined];
  const sent = routed(forms.filter((form) => personalUseSale(form.sale)));
  return [destinationPart(sent.scheduleDLine4), destinationPart(sent.scheduleDLine11)];
}

/*
 * Line 4d: "the excess, if any, of your total gains over your total losses from
 * the disposition of property held for investment"
 * (irs-4952-form-2025::sec::line-4d::b01). Schedule D also holds sales of
 * property used in a business or held for personal use; these parts come out.
 * Every other Schedule D amount is from property held for investment: Form
 * 8949 sales of securities, digital assets (1099-B, 1099-DA) and investment
 * real estate (a main home or vacation home comes out), Form 6781
 * contracts, Form 8824 exchanges of investment property, a QEF's gain, a K-1's
 * portfolio gains (boxes 8 and 9a), capital gain distributions and the loss
 * carryovers the instructions include.
 */
export function notHeldForInvestment(
  info: DispositionsInfo,
): NotHeldForInvestment | Unsupported | undefined {
  const [installmentShort, installmentLong] = personalInstallmentParts(info);
  const shortParts = [
    personalCasualtyPart(info, "shortTerm"),
    installmentShort,
    personalRealEstatePart(info, "shortTerm"),
  ];
  const longParts = [
    section1231Part(info),
    personalCasualtyPart(info, "longTerm"),
    installmentLong,
    personalRealEstatePart(info, "longTerm"),
  ];
  const all = [...shortParts, ...longParts];
  const gap = all.find((part): part is Unsupported => typeof part === "object");
  if (gap !== undefined) return gap;
  if (all.some((part) => part === undefined)) return undefined;
  return { shortTerm: roundDollars(sum(...shortParts)), longTerm: roundDollars(sum(...longParts)) };
}

/*
 * Form 4952 line 4d (FTB 3526 line 4b): total gains over total losses from
 * dispositions, with capital gain distributions and loss carryovers: Schedule D
 * line 16 includes all of them, less the amounts from property not held for
 * investment. Without a Schedule D, 1040 line 7a is the capital gain
 * distributions alone. FTB 3526 takes nothing out yet (docs/law-audit/fixes/4952.md).
 */
export function netGainFromDispositions(
  form: CrossFormReader,
  excluded: NotHeldForInvestment = NONE,
): number | undefined {
  const scheduleDLine16 = form["schedule-d.1.line.16_combined_gain_loss"];
  if (typeof scheduleDLine16 === "number") {
    return scheduleDLine16 - excluded.shortTerm - excluded.longTerm;
  }
  const form1040Line7a = form["form-1040.line.7a"];
  return typeof form1040Line7a === "number" ? form1040Line7a : undefined;
}

/*
 * Net long-term capital gain over net short-term capital loss (Form 4952 line
 * 4e, FTB 3526 line 4c), from property held for investment only
 * (irs-4952-form-2025::sec::line-4e::b01). Capital gain distributions are
 * long-term, so without a Schedule D the whole amount counts.
 */
export function netCapitalGainFromDispositions(
  form: CrossFormReader,
  excluded: NotHeldForInvestment = NONE,
): number {
  const scheduleDLine15 = form["schedule-d.0.line.15_net_long_term_gain_loss"];
  if (typeof scheduleDLine15 !== "number") {
    return atLeast(0, form["form-1040.line.7a"]);
  }
  const scheduleDLine7 = form["schedule-d.0.line.7_net_short_term_gain_loss"];
  const shortTerm =
    typeof scheduleDLine7 === "number" ? scheduleDLine7 - excluded.shortTerm : undefined;
  const shortTermLoss = shortTerm !== undefined && shortTerm < 0 ? -shortTerm : 0;
  return atLeast(0, atLeast(0, scheduleDLine15 - excluded.longTerm) - shortTermLoss);
}
