/*
 * Form 1040 page 1 header boxes that read stated answers (answers.ts): the tax
 * year, the boxes at the top (301.9100-2, combat zone, other), the foreign
 * address, the Presidential Election Campaign boxes and the choice to treat a
 * nonresident or dual-status spouse as a U.S. resident. Block ids are in
 * irs-1040-inst-2025::sec:: unless named.
 */

import type { Form1040Answers, Form1040FilingInfo } from "./filingInfo.js";

const answers = (info: Form1040FilingInfo): Form1040Answers | undefined => info.form1040Answers;
const joint = (info: Form1040FilingInfo) => info.filingStatus === "married_filing_jointly";

/*
 * Blank by rule: "For the year Jan. 1–Dec. 31, 2025, or other tax year
 * beginning , 2025, ending , 20" (irs-1040-face-2025::sec::face-page-1::b01).
 * The engine figures the 2025 calendar-year return of an individual, so no
 * return it computes has another tax year.
 */
export const headerTaxYearBeginning = () => undefined;
export const headerTaxYearEndingMonthDay = () => undefined;
export const headerTaxYearEndingYear = () => undefined;

/*
 * "Write “Filed pursuant to section 301.9100-2” on the amended return"
 * (irs-4952-form-2025::sec::line-4g::b04): the 2025 form has a box for it
 * (irs-1040-face-2025::sec::face-page-1::b01). The filer states that the
 * return makes a late election under that section; blank otherwise.
 */
export const headerFiledPursuant91002 = (_: unknown, info: Form1040FilingInfo) =>
  answers(info)?.filedPursuant91002 === true ? true : undefined;

/*
 * "Combat zone" (irs-1040-face-2025::sec::face-page-1::b01): a filer who
 * served in a combat zone (irs-pub-3-2025::sec::serving-in-a-combat-zone::b01)
 * checks the box and names the zone in the entry space. Blank with no answer.
 */
export const headerCombatZoneCheckbox = (_: unknown, info: Form1040FilingInfo) =>
  answers(info)?.combatZone !== undefined ? true : undefined;
export const headerCombatZoneText = (_: unknown, info: Form1040FilingInfo) =>
  answers(info)?.combatZone;

/*
 * "Other" (irs-1040-face-2025::sec::face-page-1::b01): the instructions in the
 * corpus say nothing more (QUESTIONS.md). The stated notation checks the box
 * and fills the entry spaces: the notation, its amount and its detail.
 */
const other = (info: Form1040FilingInfo) => answers(info)?.otherNotation;
export const headerOtherCheckbox = (_: unknown, info: Form1040FilingInfo) =>
  other(info) !== undefined ? true : undefined;
export const headerOtherDescription = (_: unknown, info: Form1040FilingInfo) =>
  other(info)?.notation;
export const headerOtherAmount = (_: unknown, info: Form1040FilingInfo) => other(info)?.amount;
export const headerOtherAdditional = (_: unknown, info: Form1040FilingInfo) => other(info)?.detail;

/*
 * "If you have a foreign address, enter the city name on the appropriate line
 * ... but do complete the spaces below that line (Foreign country name,
 * Foreign province/state/county, and Foreign postal code). Don’t abbreviate
 * the country name" (foreign-address::b01). The fact is Form 540's
 * (facts/kinds/returnHeader.ts). Blank for a U.S. address.
 */
const foreign = (info: Form1040FilingInfo) => answers(info)?.foreignAddress;
export const headerForeignCountryName = (_: unknown, info: Form1040FilingInfo) =>
  foreign(info)?.country;
export const headerForeignProvinceStateCounty = (_: unknown, info: Form1040FilingInfo) =>
  foreign(info)?.provinceStateCounty;
export const headerForeignPostalCode = (_: unknown, info: Form1040FilingInfo) =>
  foreign(info)?.postalCode;

/*
 * "If you want $3 to go to this fund, check the box. If you are filing a joint
 * return, your spouse can also have $3 go to the fund. If you check a box,
 * your tax or refund won’t change" (presidential-election::b01).
 */
export const headerPresidentialCampaignYou = (_: unknown, info: Form1040FilingInfo) =>
  answers(info)?.presidentialCampaignTaxpayer === true ? true : undefined;
export const headerPresidentialCampaignSpouse = (_: unknown, info: Form1040FilingInfo) =>
  joint(info) && answers(info)?.presidentialCampaignSpouse === true ? true : undefined;

/*
 * "If you and your spouse are making either of these choices to be treated as
 * U.S. residents for 2025, check the box in the Filing Status section and
 * enter the name of the nonresident spouse or dual-status spouse(s)"; "To make
 * either choice for 2025, you and your spouse must file a joint return and
 * attach a statement" (married-filing-jointly::b03). A joint return only. The
 * signed statement is the couple's; the engine writes no attachment.
 */
const residentSpouse = (info: Form1040FilingInfo) =>
  joint(info) ? answers(info)?.residentSpouseChoice : undefined;
export const headerNonresidentAlienSpouseCheckbox = (_: unknown, info: Form1040FilingInfo) =>
  residentSpouse(info) !== undefined ? true : undefined;
export const headerNonresidentAlienSpouseName = (_: unknown, info: Form1040FilingInfo) =>
  residentSpouse(info);
