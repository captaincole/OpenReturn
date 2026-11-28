/* The binding and accessor types that the Form 540 2EZ section files share. */

import type { BindingFn, FormAccessor } from "../../../defineForm.js";
import type { Form540TwoEZFilingInfo } from "./filingInfo.js";
import type { Form540TwoEZ } from "./types.js";

/* The method for one Form 540 2EZ field. */
export type Form540TwoEZLine<K extends keyof Form540TwoEZ> = BindingFn<
  Form540TwoEZ,
  Form540TwoEZFilingInfo,
  K
>;

export type Form540TwoEZForm = FormAccessor<Form540TwoEZ>;
