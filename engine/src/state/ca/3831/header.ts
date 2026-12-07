/*
 * FTB 3831's header: the names on the return and the taxpayer's number, then
 * the taxpayer generating the credit. "Complete this section even if it is the
 * same taxpayer that appears on the California return. Do not enter the word
 * 'same'" (ca-3831-form-2025::sec::specific-line-instructions::b01).
 * - A business of the taxpayer's own: its owner, the taxpayer or the spouse,
 *   with an SSN.
 * - No business and a single K-1 credit: the entity that passed it through,
 *   with its FEIN and its Secretary of State file number.
 * - Otherwise (several K-1 credits, or only a carryover): the taxpayer, the
 *   first name on the return (QUESTIONS.md), as FTB 3554 does.
 * An individual files with an SSN or ITIN, and the Secretary of State file
 * number is an LLC's or a corporation's, so the first one is blank.
 */

import type { BindingFn } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import type { Form3831FilingInfo } from "./filingInfo.js";
import type { Form3831 } from "./types.js";

type Info = Form3831FilingInfo;
type Bindings = Partial<{ [K in keyof Form3831]: BindingFn<Form3831, Info, K> }>;

interface Generator {
  name?: string;
  idType: "ssn_or_itin" | "fein";
  id?: string;
  sosFileNumber?: string;
}

const fullName = (first: string | undefined, last: string | undefined) =>
  first === undefined || last === undefined ? undefined : `${first} ${last}`;

function generatorOf(info: Info): Generator | undefined {
  const inputs = info.form3831;
  if (inputs === undefined) return undefined;
  if (inputs.business?.owner === "spouse") {
    return {
      name: fullName(info.spouseFirstName, info.spouseLastName),
      idType: "ssn_or_itin",
      id: info.spouseSSN,
    };
  }
  const rows = inputs.passThroughRows;
  if (!inputs.businessStated && rows.length === 1) {
    return {
      name: rows[0].entityName,
      idType: "fein",
      id: rows[0].entityId,
      sosFileNumber: rows[0].entitySosFileNumber,
    };
  }
  return {
    name: fullName(info.taxpayerFirstName, info.taxpayerLastName),
    idType: "ssn_or_itin",
    id: info.taxpayerSSN,
  };
}

export const header: Bindings = {
  "0.header.id_number_type": (_, info) => (info.form3831 ? "ssn_or_itin" : undefined),
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
  "0.header.generating_taxpayer_id_number_type": (_, info) => generatorOf(info)?.idType,
  "0.header.generating_taxpayer_id_number": (_, info) => generatorOf(info)?.id,
  "0.header.generating_taxpayer_name": (_, info) => generatorOf(info)?.name,
  "0.header.generating_taxpayer_sos_file_number": (_, info) => generatorOf(info)?.sosFileNumber,
};
