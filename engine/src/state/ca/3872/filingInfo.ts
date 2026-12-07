import type { CaDisasterDocumentation, ForeignAddressFactValue } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { Phone } from "../../../values.js";

/* The request's lines as they print; a line is undefined while its answer waits. */
export interface DisasterReliefRequest {
  /* Part I line 1. */
  disaster?: string;
  /* Part I line 2, mm/dd/yyyy. */
  dateBegan?: string;
  /* Part I line 3. */
  location?: string;
  /* Part II line 1, boxes a to g; undefined while no kind is stated. */
  documentation?: ReadonlySet<CaDisasterDocumentation>;
  /* Part II line 2. */
  explanation?: string;
  /* Part III, a joint request filed without the return: ten digits. */
  spousePhone?: Phone;
}

/* Optional mailing-address header answers from RETURN_HEADER_KEYS (facts/kinds/returnHeader.ts). */
export interface Form3872HeaderAddress {
  additionalAddressInformation?: string;
  privateMailbox?: string;
  foreignAddress?: ForeignAddressFactValue;
}

export interface Form3872FilingInfo extends BaseFilingInfo {
  /* The copy's request (copy 0 is the first); undefined when the form does not file or no request is stated. */
  disasterReliefRequest?: DisasterReliefRequest;
  /* One copy of the form for each request that files: Part I holds one disaster. */
  disasterReliefRequests?: DisasterReliefRequest[];
  /*
   * Form 540, Form 540NR, or Form 540 2EZ files, so the form is attached to it
   * and not signed: "If form FTB 3872 is attached to a California tax return,
   * no signature is needed" (ca-3872-inst-2025::sec::d-signature::b01).
   */
  form3872Attached?: boolean;
  /* Additional information, PMB, and foreign mailing address for the header (facts/kinds/returnHeader.ts). */
  form3872HeaderAddress?: Form3872HeaderAddress;
}
