/*
 * The header of FTB 3531. An individual files with an SSN or ITIN; the
 * Secretary of State file number is for an LLC or a corporation, so it is
 * blank. "Enter the name of the credit owner or the name of the entity that
 * generated the tax credit. Also, enter the California Corporation number,
 * federal employer identification number (FEIN), or the California Secretary
 * of State file number of the credit owner in the space provided. If the
 * name shown on the California return is the same name as the credit owner,
 * enter 'same'" (ca-3531-inst-2025::sec::specific-line-instructions::b01):
 * the entity when one pass-through entity generated the whole credit, else
 * "same" (QUESTIONS.md). The owner's number boxes take a CA corporation
 * number or a FEIN, and the file number line a Secretary of State number.
 */

import type { BindingFn } from "../../../defineForm.js";
import type { Info } from "./creditUsed.js";
import type { CompetesPassThroughRow } from "./filingInfo.js";
import type { Form3531 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form3531]: BindingFn<Form3531, Info, K> }>;

/*
 * The only entity behind the whole credit: no agreement of the taxpayer's
 * own, one K-1 credit, and every carryover row of that K-1's agreement.
 */
function soleEntity(info: Info): CompetesPassThroughRow | undefined {
  const competes = info.competes;
  if (competes === undefined || competes.agreements.length > 0) return undefined;
  if (competes.passThroughRows.length !== 1) return undefined;
  const entity = competes.passThroughRows[0];
  const carriedElsewhere = (competes.carryovers ?? []).some(
    (row) => row.agreementNumber !== entity.agreementNumber,
  );
  return carriedElsewhere ? undefined : entity;
}

export const header: Bindings = {
  "0.header.id_number_type": () => "ssn_or_itin",
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.sos_file_number": () => undefined,
  "0.header.credit_owner_name": (_, info) =>
    info.competes === undefined ? undefined : (soleEntity(info)?.entityName ?? "same"),
  "0.header.credit_owner_id_type": (_, info) => {
    const type = soleEntity(info)?.entityIdType;
    return type === "fein" || type === "ca_corporation_number" ? type : undefined;
  },
  "0.header.credit_owner_id_number": (_, info) => {
    const entity = soleEntity(info);
    return entity?.entityIdType === "sos_file_number" ? undefined : entity?.entityId;
  },
  "0.header.credit_owner_sos_file_number": (_, info) => {
    const entity = soleEntity(info);
    return entity?.entityIdType === "sos_file_number" ? entity.entityId : undefined;
  },
};
