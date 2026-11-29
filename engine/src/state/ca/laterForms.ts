/*
 * The California forms that resolve after the federal forms, in this order.
 * filingInfo.ts takes them as one. A new California form whose resolver has no
 * place among the earlier forms adds its filing info type and its resolver here.
 */

import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import type { Form3461FilingInfo } from "./3461/filingInfo.js";
import { resolve3461Info } from "./3461/resolveInfo.js";
import type { Form3503FilingInfo } from "./3503/filingInfo.js";
import { resolve3503Info } from "./3503/resolveInfo.js";
import type { Form3504FilingInfo } from "./3504/filingInfo.js";
import { resolve3504Info } from "./3504/resolveInfo.js";
import type { Form3507FilingInfo } from "./3507/filingInfo.js";
import { resolve3507Info } from "./3507/resolveInfo.js";
import type { Form3510FilingInfo } from "./3510/filingInfo.js";
import { resolve3510Info } from "./3510/resolveInfo.js";
import type { Form3521FilingInfo } from "./3521/filingInfo.js";
import { resolve3521Info } from "./3521/resolveInfo.js";
import type { Form3523FilingInfo } from "./3523/filingInfo.js";
import { resolve3523Info } from "./3523/resolveInfo.js";
import type { Form3540FilingInfo } from "./3540/filingInfo.js";
import { resolve3540Info } from "./3540/resolveInfo.js";
import type { Form3541FilingInfo } from "./3541/filingInfo.js";
import { resolve3541Info } from "./3541/resolveInfo.js";
import type { Form3547FilingInfo } from "./3547/filingInfo.js";
import { resolve3547Info } from "./3547/resolveInfo.js";
import type { Form3548FilingInfo } from "./3548/filingInfo.js";
import { resolve3548Info } from "./3548/resolveInfo.js";
import type { Form3554FilingInfo } from "./3554/filingInfo.js";
import { resolve3554Info } from "./3554/resolveInfo.js";
import type { Form3568FilingInfo } from "./3568/filingInfo.js";
import { resolve3568Info } from "./3568/resolveInfo.js";
import type { Form3592FilingInfo } from "./3592/filingInfo.js";
import { resolve3592Info } from "./3592/resolveInfo.js";
import type { Form3596FilingInfo } from "./3596/filingInfo.js";
import { resolve3596Info } from "./3596/resolveInfo.js";
import type { Form3800CaFilingInfo } from "./3800-ca/filingInfo.js";
import { resolve3800CaInfo } from "./3800-ca/resolveInfo.js";
import type { Form3801CRFilingInfo } from "./3801-cr/filingInfo.js";
import { resolve3801CRInfo } from "./3801-cr/resolveInfo.js";
import type { Form3801FilingInfo } from "./3801/filingInfo.js";
import { resolve3801Info } from "./3801/resolveInfo.js";
import type { Form3803FilingInfo } from "./3803/filingInfo.js";
import { resolve3803Info } from "./3803/resolveInfo.js";
import type { Form3804CRFilingInfo } from "./3804-cr/filingInfo.js";
import { resolve3804CRInfo } from "./3804-cr/resolveInfo.js";
import type { Form3805EFilingInfo } from "./3805e/filingInfo.js";
import { resolve3805EInfo } from "./3805e/resolveInfo.js";
import type { Form3805VFilingInfo } from "./3805v/filingInfo.js";
import { resolve3805VInfo } from "./3805v/resolveInfo.js";
import type { Form3805ZFilingInfo } from "./3805z/filingInfo.js";
import { resolve3805ZInfo } from "./3805z/resolveInfo.js";
import type { Form3807FilingInfo } from "./3807/filingInfo.js";
import { resolve3807Info } from "./3807/resolveInfo.js";
import type { Form3809FilingInfo } from "./3809/filingInfo.js";
import { resolve3809Info } from "./3809/resolveInfo.js";
import type { Form3814FilingInfo } from "./3814/filingInfo.js";
import { resolve3814Info } from "./3814/resolveInfo.js";
import type { Form3835FilingInfo } from "./3835/filingInfo.js";
import { resolve3835Info } from "./3835/resolveInfo.js";
import type { Form3840FilingInfo } from "./3840/filingInfo.js";
import { resolve3840Info } from "./3840/resolveInfo.js";
import type { Form3853FilingInfo } from "./3853/filingInfo.js";
import { resolve3853Info } from "./3853/resolveInfo.js";
import type { Form3872FilingInfo } from "./3872/filingInfo.js";
import { resolve3872Info } from "./3872/resolveInfo.js";
import type { Form3913FilingInfo } from "./3913/filingInfo.js";
import { resolve3913Info } from "./3913/resolveInfo.js";
import type { Form4197FilingInfo } from "./4197/filingInfo.js";
import { resolve4197Info } from "./4197/resolveInfo.js";
import type { Form540TwoEZFilingInfo } from "./540-2ez/filingInfo.js";
import { resolve540TwoEZInfo } from "./540-2ez/resolveInfo.js";
import type { Form540NRFilingInfo } from "./540nr/filingInfo.js";
import { resolve540NRInfo } from "./540nr/resolveInfo.js";
import type { Form5805FFilingInfo } from "./5805f/filingInfo.js";
import { resolve5805FInfo } from "./5805f/resolveInfo.js";
import type { Form5870AFilingInfo } from "./5870a/filingInfo.js";
import { resolve5870AInfo } from "./5870a/resolveInfo.js";
import type { ScheduleCa540NRFilingInfo } from "./schedule-ca-540nr/filingInfo.js";
import { resolveScheduleCa540NRInfo } from "./schedule-ca-540nr/resolveInfo.js";
import type { ScheduleD1FilingInfo } from "./schedule-d-1/filingInfo.js";
import { resolveScheduleD1Info } from "./schedule-d-1/resolveInfo.js";
import type { ScheduleD540NRFilingInfo } from "./schedule-d-540nr/filingInfo.js";
import { resolveScheduleD540NRInfo } from "./schedule-d-540nr/resolveInfo.js";
import type { ScheduleG1FilingInfo } from "./schedule-g-1/filingInfo.js";
import { resolveScheduleG1Info } from "./schedule-g-1/resolveInfo.js";
import type { ScheduleP540NRFilingInfo } from "./schedule-p-540nr/filingInfo.js";
import { resolveScheduleP540NRInfo } from "./schedule-p-540nr/resolveInfo.js";
import type { ScheduleSFilingInfo } from "./schedule-s/filingInfo.js";
import { resolveScheduleSInfo } from "./schedule-s/resolveInfo.js";

export type LaterCaliforniaFormsFilingInfo = Form540NRFilingInfo &
  ScheduleCa540NRFilingInfo &
  ScheduleD540NRFilingInfo &
  ScheduleSFilingInfo &
  Form3801FilingInfo &
  Form3510FilingInfo &
  Form3803FilingInfo &
  Form3800CaFilingInfo &
  ScheduleG1FilingInfo &
  Form3913FilingInfo &
  Form3461FilingInfo &
  Form3853FilingInfo &
  Form3804CRFilingInfo &
  ScheduleD1FilingInfo &
  Form3805EFilingInfo &
  Form3840FilingInfo &
  Form3805VFilingInfo &
  Form5870AFilingInfo &
  Form3801CRFilingInfo &
  Form5805FFilingInfo &
  Form3541FilingInfo &
  Form3507FilingInfo &
  Form3805ZFilingInfo &
  Form3807FilingInfo &
  Form3809FilingInfo &
  Form3503FilingInfo &
  Form3547FilingInfo &
  Form3548FilingInfo &
  Form3554FilingInfo &
  Form3592FilingInfo &
  Form3521FilingInfo &
  Form3523FilingInfo &
  Form3814FilingInfo &
  Form3835FilingInfo &
  Form3540FilingInfo &
  ScheduleP540NRFilingInfo &
  Form3504FilingInfo &
  Form3568FilingInfo &
  Form3596FilingInfo &
  Form3872FilingInfo &
  Form4197FilingInfo &
  Form540TwoEZFilingInfo;

export const LATER_CALIFORNIA_FORMS_RESOLVERS: ReadonlyArray<
  (inputs: ResolverInputs) => BaseFilingInfo
> = [
  resolve540NRInfo,
  resolveScheduleCa540NRInfo,
  resolveScheduleD540NRInfo,
  resolveScheduleSInfo,
  resolve3801Info,
  resolve3510Info,
  resolve3803Info,
  resolve3800CaInfo,
  resolveScheduleG1Info,
  resolve3913Info,
  resolve3461Info,
  resolve3853Info,
  resolve3804CRInfo,
  resolveScheduleD1Info,
  resolve3805EInfo,
  resolve3840Info,
  resolve3805VInfo,
  resolve5870AInfo,
  resolve3801CRInfo,
  resolve5805FInfo,
  resolve3541Info,
  resolve3507Info,
  resolve3805ZInfo,
  resolve3807Info,
  resolve3809Info,
  resolve3503Info,
  resolve3547Info,
  resolve3548Info,
  resolve3554Info,
  resolve3592Info,
  resolve3521Info,
  resolve3523Info,
  resolve3814Info,
  resolve3835Info,
  resolve3540Info,
  resolve3568Info,
  resolve3872Info,
  resolveScheduleP540NRInfo,
  resolve3504Info,
  resolve3596Info,
  resolve4197Info,
  resolve540TwoEZInfo,
];
