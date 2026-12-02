/*
 * Form 1040 page 2 from the third party designee down: the designee, Sign
 * Here (the occupations, the IP PINs, the phone and email) and the paid
 * preparer. The signatures and their dates have no fields.
 */

import type { Form1040FilingInfo } from "./filingInfo.js";

export const signingTaxpayerOccupation = (_: unknown, info: Form1040FilingInfo) =>
  info.taxpayerOccupation;

/*
 * MANUAL EDIT: "If you are filing a joint return, your spouse must also sign
 * ... enter your occupation(s)" (irs-1040-inst-2025::sec::sign-your-return::b01).
 * Only a joint return has the spouse's signature line.
 */
export const signingSpouseOccupation = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "married_filing_jointly" ? info.spouseOccupation : undefined;

export const signingTaxpayerPhone = (_: unknown, info: Form1040FilingInfo) => info.taxpayerPhone;

export const signingTaxpayerEmail = (_: unknown, info: Form1040FilingInfo) => info.taxpayerEmail;

const answers = (info: Form1040FilingInfo) => info.form1040Answers;
const isDigit = (character: string) => character >= "0" && character <= "9";
const digits = (value: string | undefined) => value?.split("").filter(isDigit).join("");

/*
 * "If you received an IP PIN from the IRS, enter it in the IP PIN spaces
 * provided next to the space for your occupation ... If you didn’t receive an
 * IP PIN, leave these spaces blank ... If you are filing a joint return and
 * both taxpayers receive an IP PIN, enter both IP PINs"
 * (irs-1040-inst-2025::sec::identity-protection::b01). The spouse's on a joint return.
 */
export const signingTaxpayerIpPin = (_: unknown, info: Form1040FilingInfo) =>
  digits(answers(info)?.ipPinTaxpayer);
export const signingSpouseIpPin = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "married_filing_jointly" ? digits(answers(info)?.ipPinSpouse) : undefined;

/*
 * "If you want to allow your preparer, a friend, a family member, or any other
 * person you choose to discuss your 2025 tax return with the IRS, check the
 * “Yes” box ... Also enter the designee’s name, phone number, and any five
 * digits the designee chooses as their personal identification number (PIN)"
 * (irs-1040-inst-2025::sec::figuring-the-penalty::b02). The stated answer; no
 * answer leaves both boxes blank.
 */
const designee = (info: Form1040FilingInfo) => answers(info)?.thirdPartyDesignee;
const authorizedDesignee = (info: Form1040FilingInfo) =>
  designee(info)?.authorized === true ? designee(info) : undefined;

export const designeeYes = (_: unknown, info: Form1040FilingInfo) =>
  designee(info)?.authorized === true ? true : undefined;
export const designeeNo = (_: unknown, info: Form1040FilingInfo) =>
  designee(info)?.authorized === false ? true : undefined;
export const designeeName = (_: unknown, info: Form1040FilingInfo) =>
  authorizedDesignee(info)?.name;
export const designeePhone = (_: unknown, info: Form1040FilingInfo) =>
  digits(authorizedDesignee(info)?.phone);
export const designeePin = (_: unknown, info: Form1040FilingInfo) =>
  digits(authorizedDesignee(info)?.pin);

/*
 * "Generally, anyone you pay to prepare your return must sign it and include
 * their Preparer Tax Identification Number (PTIN) in the space provided ...
 * If your paid preparer is self-employed, then they should check the
 * “self-employed” checkbox" (irs-1040-inst-2025::sec::paid-preparer-must::b01).
 * The stated preparer, Form 540's fact (facts/kinds/returnPreparer.ts); blank on
 * a self-prepared return. The preparer's signature and date are not fields:
 * the preparer signs the paper.
 */
const preparer = (info: Form1040FilingInfo) => answers(info)?.preparer;

export const preparerSelfEmployed = (_: unknown, info: Form1040FilingInfo) =>
  preparer(info)?.selfEmployed === true ? true : undefined;
export const preparerName = (_: unknown, info: Form1040FilingInfo) => preparer(info)?.name;
export const preparerPtin = (_: unknown, info: Form1040FilingInfo) => preparer(info)?.ptin;
/* "Firm’s name": with none stated, the self-employed preparer's own name, as on Form 540 (QUESTIONS.md). */
export const preparerFirmName = (_: unknown, info: Form1040FilingInfo) =>
  preparer(info)?.firmName ?? preparer(info)?.name;
export const preparerPhone = (_: unknown, info: Form1040FilingInfo) =>
  digits(preparer(info)?.phone);
export const preparerFirmAddress = (_: unknown, info: Form1040FilingInfo) =>
  preparer(info)?.firmAddress;
/* The EIN box holds ten characters: the nine digits as an EIN prints, "XX-XXXXXXX". */
const EIN_PREFIX_DIGITS = 2;
export const preparerFirmEin = (_: unknown, info: Form1040FilingInfo) => {
  const ein = digits(preparer(info)?.firmEin);
  return ein === undefined
    ? undefined
    : `${ein.slice(0, EIN_PREFIX_DIGITS)}-${ein.slice(EIN_PREFIX_DIGITS)}`;
};
