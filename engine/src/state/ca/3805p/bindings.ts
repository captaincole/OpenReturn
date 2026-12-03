/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../../defineForm.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import type { Form3805pFilingInfo } from "./filingInfo.js";
import { partIBindings } from "./partI.js";
import { partIIBindings } from "./partII.js";
import { msaOwner, partIIIBindings } from "./partIII.js";
import type { Form3805p } from "./types.js";

/*
 * The header names the person who took the distribution: "Each spouse/RDP must
 * complete a separate form FTB 3805P for taxes attributable to his or her
 * distribution" (ca-3805p-inst-2025::sec::b-who-must-file::b03). The resolver
 * sets the owner when one person took every early distribution.
 */
function ownerField<T>(info: Form3805pFilingInfo, taxpayer: T, spouse: T): T | undefined {
  /*
   * MANUAL EDIT: with no early distribution, the person with the MSA (Part III),
   * then the one person with an education or ABLE amount (Part II).
   */
  const msa = msaOwner(info);
  const education = info.educationAbleOwners ?? [];
  const owner =
    info.earlyDistributionOwner ??
    (typeof msa === "string" ? msa : undefined) ??
    (education.length === 1 ? education[0] : undefined);
  if (owner === undefined) return undefined;
  return owner === "spouse" ? spouse : taxpayer;
}

export function register(): void {
  defineForm<Form3805p, Form3805pFilingInfo>("form-3805p", {
    bindings: withRdpPartnerGaps("form-3805p", {
      // MANUAL EDIT: Part I (partI.ts), Part II and the signature area (partII.ts), Part III (partIII.ts).
      ...partIBindings,
      ...partIIBindings,
      ...partIIIBindings,
      "0.header.first_name": (_, info) =>
        ownerField(info, info.taxpayerFirstName, info.spouseFirstName),
      "0.header.middle_initial": (_, info) =>
        ownerField(info, info.taxpayerMiddleInitial, info.spouseMiddleInitial),
      "0.header.last_name": (_, info) =>
        ownerField(info, info.taxpayerLastName, info.spouseLastName),
      "0.header.ssn": (_, info) => ownerField(info, info.taxpayerSSN, info.spouseSSN),
      // The engine prepares an original form, never an amended one.
      "0.header.is_amended_form": () => false,
      "0.header.address": (_, info) => info.homeAddressLine1,
      "0.header.apartment": (_, info) => info.homeAddressApt,
      "0.header.city": (_, info) => info.homeAddressCity,
      "0.header.state": (_, info) => info.homeAddressState,
      "0.header.zip": (_, info) => info.homeAddressZip,
    }),
  });
}
