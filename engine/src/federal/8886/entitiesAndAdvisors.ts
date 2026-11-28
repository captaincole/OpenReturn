/*
 * Form 8886 lines 5 and 6: the entities through which the taxpayer took part
 * (two columns) and the people paid a fee (two rows). More entries than the
 * paper has room for make the line a gap: "Attach additional sheets for more
 * than two entities" (irs-8886-inst-2025::sec::line-5::b01), and the engine
 * writes no additional sheet.
 */

import type {
  ParsedReportableTransaction,
  TransactionEntity,
  TransactionEntityType,
} from "../../facts/index.js";
import type { Unsupported } from "../../types.js";
import { ISODate } from "../../values.js";
import { answer, checked, tooManyEntries, type Answer } from "./copy.js";
import {
  ENTITY_COLUMNS,
  FEE_RECIPIENT_ROWS,
  NO_SCHEDULE_K1,
  einDigits,
  wholeDollars,
} from "./lines.js";

type FeeRecipient = ParsedReportableTransaction["feeRecipients"][number];

const COLUMNS = ["a", "b"] as const;
const ROWS = ["a", "b"] as const;

/* A field of entity `column` (0 or 1); the whole line is a gap with more than two entities. */
function entityLine<T>(
  column: number,
  pick: (entity: Partial<TransactionEntity>) => T | Unsupported | undefined,
): Answer<T> {
  return answer((value) => {
    if (value.entities.length > ENTITY_COLUMNS) {
      return tooManyEntries("5", value.entities.length, ENTITY_COLUMNS, "entities");
    }
    const entity = value.entities[column];
    return entity === undefined ? undefined : pick(entity);
  });
}

const typeBox = (column: number, type: TransactionEntityType) =>
  entityLine(column, (entity) => checked(entity.type === type));

/*
 * Line 5d: "enter the date you received the Schedule K-1 from the entity.
 * Enter 'none' if Schedule K-1 was not received" (line-5::b01). The date
 * prints as MM/DD/YYYY, the form's date style for item B (item-b::b01).
 */
function k1Date(entity: Partial<TransactionEntity>): string | undefined {
  if (entity.k1Received === false) return NO_SCHEDULE_K1;
  if (entity.k1Received !== true || entity.k1ReceivedDate === undefined) return undefined;
  return ISODate.usSlash(entity.k1ReceivedDate as ISODate);
}

function entityColumn(column: number): Record<string, Answer<unknown>> {
  const letter = COLUMNS[column];
  return {
    // "indicate whether each entity is a partnership, S corporation, or trust" (line-5::b01).
    [`0.line.5a_partnership_col_${letter}`]: typeBox(column, "partnership"),
    [`0.line.5a_s_corporation_col_${letter}`]: typeBox(column, "s_corporation"),
    [`0.line.5a_trust_col_${letter}`]: typeBox(column, "trust"),
    // "In addition, if the entity is foreign, check the box for 'Foreign'" (line-5::b01).
    [`0.line.5a_foreign_col_${letter}`]: entityLine(column, (entity) => checked(entity.foreign)),
    // "On line 5b, provide the full name of the entity" (line-5::b01).
    [`0.line.5b_entity_name_col_${letter}`]: entityLine(column, (entity) => entity.name),
    // "On line 5c, enter the entity's EIN (if known)" (line-5::b01): the box holds nine characters.
    [`0.line.5c_entity_ein_col_${letter}`]: entityLine(column, (entity) => einDigits(entity.ein)),
    [`0.line.5d_k1_received_date_col_${letter}`]: entityLine(column, k1Date),
  };
}

/* A field of fee recipient `row` (0 or 1); the whole line is a gap with more than two. */
function feeLine<T>(row: number, pick: (recipient: FeeRecipient) => T | undefined): Answer<T> {
  return answer((value) => {
    if (value.feeRecipients.length > FEE_RECIPIENT_ROWS) {
      return tooManyEntries("6", value.feeRecipients.length, FEE_RECIPIENT_ROWS, "fee recipients");
    }
    const recipient = value.feeRecipients[row];
    return recipient === undefined ? undefined : pick(recipient);
  });
}

/*
 * Line 6: "Enter the name, address, and social security number (SSN) or EIN
 * (if known) for each individual or entity to whom you paid a fee ... Also,
 * enter the approximate fees paid" (line-6::b01), in whole dollars.
 */
function feeRow(row: number): Record<string, Answer<unknown>> {
  const letter = ROWS[row];
  return {
    [`0.line.6${letter}_advisor_name`]: feeLine(row, (recipient) => recipient.name),
    [`0.line.6${letter}_advisor_identifying_number`]: feeLine(
      row,
      (recipient) => recipient.identifyingNumber,
    ),
    [`0.line.6${letter}_fees_paid`]: feeLine(row, (recipient) => wholeDollars(recipient.feesPaid)),
    [`0.line.6${letter}_advisor_street_address`]: feeLine(
      row,
      (recipient) => recipient.address.line1,
    ),
    [`0.line.6${letter}_advisor_city`]: feeLine(row, (recipient) => recipient.address.city),
    [`0.line.6${letter}_advisor_state`]: feeLine(row, (recipient) => recipient.address.state),
    [`0.line.6${letter}_advisor_zip`]: feeLine(row, (recipient) => recipient.address.zip),
  };
}

export function entityAndAdvisorBindings(): Record<string, Answer<unknown>> {
  return {
    ...entityColumn(0),
    ...entityColumn(1),
    ...feeRow(0),
    ...feeRow(1),
  };
}
