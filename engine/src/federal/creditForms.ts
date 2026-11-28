/*
 * The business credit forms: Form 3800; Form 8582-CR, which limits a credit
 * from a passive activity before Form 3800 takes it; Form 8834, whose passive
 * credit Form 8582-CR limits too; Form 4136, the refundable credit for federal
 * tax paid on fuels used in a business; Form 8912, the credit for holders
 * of tax credit bonds; Form 8846, the credit for employer social security
 * and Medicare taxes on tips; Form 5884, the work opportunity credit for the
 * taxpayer's own employees; Form 8844, the empowerment zone employment
 * credit, which adds a source to Form 3800 Part III line 3; Form 8609-A, the
 * low-income housing credit of each building an owner holds directly; Form
 * 8586, which totals the Forms 8609-A and the K-1 low-income housing credits
 * for Form 3800; Form 8826, the disabled access credit; Form 8881, the
 * credits for the retirement plan of the taxpayer's own business or farm;
 * Form 8882, the credit for employer-provided childcare facilities and
 * services; Form 6765, the credit for increasing research activities; Form
 * 6478, the biofuel producer credit a pass-through entity allocates from a tax
 * year that began in 2024; Form 7210, the clean hydrogen production credit of
 * each facility the taxpayer owns; Form 8864, the small agri-biodiesel
 * producer credit; Form 8820, the orphan drug credit; Form 7211, the clean
 * electricity production credit of each facility the taxpayer owns; and Form
 * 8835, the renewable electricity production credit of each facility, which
 * adds sources to Form 3800 lines 4e and 1f; Form 7213, the nuclear power
 * production credit of each facility the taxpayer owns; Form 7218, the clean
 * fuel production credit of each fuel facility, which adds a source to Form
 * 3800 Part III line 1q; Form 7207, the advanced manufacturing production
 * credit of each facility, which adds a source to Form 3800 Part III line 1b;
 * Form 8874, the new markets credit of each qualified equity investment;
 * Form 8900, the railroad track maintenance credit; Form 8941, the credit for
 * small employer health insurance premiums; Form 8932, the credit for
 * employer differential wage payments; Form 8994, the employer credit for
 * paid family and medical leave; Form 8896, the low sulfur diesel fuel
 * production credit of a small business refiner, which adds a source to Form
 * 3800 Part III line 1m; Form 8906, the distilled spirits credit of the
 * taxpayer's own businesses, which adds a source to Form 3800 Part III line
 * 1n; and Form 8908, the energy efficient home credit of each home the
 * taxpayer built, which adds a source to Form 3800 Part III line 1p; and
 * Schedule A (Form 8911), one for each item of refueling property, which
 * Form 8911 totals for Form 3800 Part III line 1s.
 * Schedule A (Form 8936), the credit amount of each clean vehicle, which Form
 * 8936 totals.
 * Form 8933 with its Schedules A to F (carbonOxideForms.ts), which adds a
 * source to Form 3800 Part III line 1x.
 * They are joined here, in this order, and filingInfo.ts takes them as one, so
 * that file stays under its line limit. A new credit form adds its type and
 * resolver here, not to filingInfo.ts.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form3800FilingInfo } from "./3800/filingInfo.js";
import { resolve3800Info } from "./3800/resolveInfo.js";
import type { Form4136FilingInfo } from "./4136/filingInfo.js";
import { resolve4136Info } from "./4136/resolveInfo.js";
import type { Form5884FilingInfo } from "./5884/filingInfo.js";
import { resolve5884Info } from "./5884/resolveInfo.js";
import type { Form6478FilingInfo } from "./6478/filingInfo.js";
import { resolve6478Info } from "./6478/resolveInfo.js";
import type { Form6765FilingInfo } from "./6765/filingInfo.js";
import { resolve6765Info } from "./6765/resolveInfo.js";
import type { Form7207FilingInfo } from "./7207/filingInfo.js";
import { resolve7207Info } from "./7207/resolveInfo.js";
import type { Form7210FilingInfo } from "./7210/filingInfo.js";
import { resolve7210Info } from "./7210/resolveInfo.js";
import type { Form7211FilingInfo } from "./7211/filingInfo.js";
import { resolve7211Info } from "./7211/resolveInfo.js";
import type { Form7213FilingInfo } from "./7213/filingInfo.js";
import { resolve7213Info } from "./7213/resolveInfo.js";
import type { Form7218FilingInfo } from "./7218/filingInfo.js";
import { resolve7218Info } from "./7218/resolveInfo.js";
import type { Form8582CRFilingInfo } from "./8582-cr/filingInfo.js";
import { resolve8582CRInfo } from "./8582-cr/resolveInfo.js";
import type { Form8586FilingInfo } from "./8586/filingInfo.js";
import { resolve8586Info } from "./8586/resolveInfo.js";
import type { Form8609AFilingInfo } from "./8609-a/filingInfo.js";
import { resolve8609AInfo } from "./8609-a/resolveInfo.js";
import type { Form8820FilingInfo } from "./8820/filingInfo.js";
import { resolve8820Info } from "./8820/resolveInfo.js";
import type { Form8826FilingInfo } from "./8826/filingInfo.js";
import { resolve8826Info } from "./8826/resolveInfo.js";
import type { Form8834FilingInfo } from "./8834/filingInfo.js";
import { resolve8834Info } from "./8834/resolveInfo.js";
import type { Form8835FilingInfo } from "./8835/filingInfo.js";
import { resolve8835Info } from "./8835/resolveInfo.js";
import type { Form8844FilingInfo } from "./8844/filingInfo.js";
import { resolve8844Info } from "./8844/resolveInfo.js";
import type { Form8846FilingInfo } from "./8846/filingInfo.js";
import { resolve8846Info } from "./8846/resolveInfo.js";
import type { Form8864FilingInfo } from "./8864/filingInfo.js";
import { resolve8864Info } from "./8864/resolveInfo.js";
import type { Form8874FilingInfo } from "./8874/filingInfo.js";
import { resolve8874Info } from "./8874/resolveInfo.js";
import type { Form8881FilingInfo } from "./8881/filingInfo.js";
import { resolve8881Info } from "./8881/resolveInfo.js";
import type { Form8882FilingInfo } from "./8882/filingInfo.js";
import { resolve8882Info } from "./8882/resolveInfo.js";
import type { Form8896FilingInfo } from "./8896/filingInfo.js";
import { resolve8896Info } from "./8896/resolveInfo.js";
import type { Form8900FilingInfo } from "./8900/filingInfo.js";
import { resolve8900Info } from "./8900/resolveInfo.js";
import type { Form8906FilingInfo } from "./8906/filingInfo.js";
import { resolve8906Info } from "./8906/resolveInfo.js";
import type { Form8908FilingInfo } from "./8908/filingInfo.js";
import { resolve8908Info } from "./8908/resolveInfo.js";
import type { Form8911ScheduleAFilingInfo } from "./8911-schedule-a/filingInfo.js";
import { resolve8911ScheduleAInfo } from "./8911-schedule-a/resolveInfo.js";
import type { Form8912FilingInfo } from "./8912/filingInfo.js";
import { resolve8912Info } from "./8912/resolveInfo.js";
import type { Form8932FilingInfo } from "./8932/filingInfo.js";
import { resolve8932Info } from "./8932/resolveInfo.js";
import type { Form8936ScheduleAFilingInfo } from "./8936-schedule-a/filingInfo.js";
import { resolve8936ScheduleAInfo } from "./8936-schedule-a/resolveInfo.js";
import type { Form8941FilingInfo } from "./8941/filingInfo.js";
import { resolve8941Info } from "./8941/resolveInfo.js";
import type { Form8994FilingInfo } from "./8994/filingInfo.js";
import { resolve8994Info } from "./8994/resolveInfo.js";
import {
  CARBON_OXIDE_FORMS_RESOLVERS,
  type CarbonOxideFormsFilingInfo,
} from "./carbonOxideForms.js";

export type CreditFormsFilingInfo = Form3800FilingInfo &
  Form8582CRFilingInfo &
  Form8834FilingInfo &
  Form4136FilingInfo &
  Form8912FilingInfo &
  Form8846FilingInfo &
  Form5884FilingInfo &
  Form8844FilingInfo &
  Form8609AFilingInfo &
  Form8586FilingInfo &
  Form8826FilingInfo &
  Form8881FilingInfo &
  Form8882FilingInfo &
  Form6765FilingInfo &
  Form6478FilingInfo &
  Form7210FilingInfo &
  Form8864FilingInfo &
  Form8820FilingInfo &
  Form7211FilingInfo &
  Form8835FilingInfo &
  Form7213FilingInfo &
  Form7218FilingInfo &
  Form7207FilingInfo &
  Form8874FilingInfo &
  Form8900FilingInfo &
  Form8941FilingInfo &
  Form8932FilingInfo &
  Form8994FilingInfo &
  Form8896FilingInfo &
  Form8906FilingInfo &
  Form8908FilingInfo &
  Form8911ScheduleAFilingInfo &
  Form8936ScheduleAFilingInfo &
  CarbonOxideFormsFilingInfo;

export const CREDIT_FORMS_RESOLVERS: ReadonlyArray<(inputs: ResolverInputs) => BaseFilingInfo> = [
  resolve3800Info,
  resolve8582CRInfo,
  resolve8834Info,
  resolve4136Info,
  resolve8912Info,
  resolve8846Info,
  resolve5884Info,
  resolve8844Info,
  resolve8609AInfo,
  resolve8586Info,
  resolve8826Info,
  resolve8881Info,
  resolve8882Info,
  resolve6765Info,
  resolve6478Info,
  resolve7210Info,
  resolve8864Info,
  resolve8820Info,
  resolve7211Info,
  resolve8835Info,
  resolve7213Info,
  resolve7218Info,
  resolve7207Info,
  resolve8874Info,
  resolve8900Info,
  resolve8941Info,
  resolve8932Info,
  resolve8994Info,
  resolve8896Info,
  resolve8906Info,
  resolve8908Info,
  resolve8911ScheduleAInfo,
  resolve8936ScheduleAInfo,
  ...CARBON_OXIDE_FORMS_RESOLVERS,
];
