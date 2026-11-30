/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1118ScheduleLInfo } from "./resolveInfo.js";

/*
 * DECISION (2026-11-29, by the author, 1118-schedule-l-1): one copy, so no
 * copies entry. The instructions ask for a "TOTAL" Schedule L, "even if you
 * only have one separate category of income", with Part IV "only once in the
 * 'TOTAL' version", and "a separate Schedule L for each category of income"
 * (irs-1118-schl-inst-2025::sec::computer-generated-schedule-l::b01). The IRS
 * list of forms accepted on an individual return allows 1 Schedule L (Form
 * 1118) (engine/scripts/formLists/federal-2025.json). The engine prints one
 * Schedule L for the fact's one category, with Part IV on it: with one
 * category, a TOTAL copy would repeat the same amounts.
 */
export const form1118ScheduleLSpec = makeFormSpec({
  formId: "form-1118-schedule-l",
  shortId: "1118-schedule-l",
  displayName: "Schedule L (Form 1118)",
  relativeDir: "federal/1118-schedule-l",
  register,
  resolveInfo: resolve1118ScheduleLInfo,
});
