/*
 * Required attachments: the documents a return must include that are not a
 * form of the IRS or the FTB. It is the "who must file" decision for a
 * document with no form: Schedule C line 34 says "If 'Yes,' attach
 * explanation", and Form 8283 says "you must attach a complete copy of the
 * signed appraisal" for art of $20,000 or more.
 *
 * A form declares its attachments in its own folder (`requiredAttachments.ts`) and
 * names them in its spec. After the forms settle, this module asks each form
 * that files which documents it needs. Each one waits on a fact that names
 * the document (facts/kinds/attachedDocument.ts, decision facts-7): while the
 * fact is missing, its key is a missing input of the form, so the return is
 * not ready to file and Cade asks for the document. An attachment never
 * changes a line. A document the lines cannot be right without is a gap, not
 * an attachment.
 */

import { attachedDocumentId, attachmentFactKey } from "./facts/index.js";
import type { FilingInfo } from "./filingInfo.js";
import type { AnyFormField, DerivationContext, EvaluatedForm } from "./types.js";

/*
 * Who makes the document: the taxpayer writes a statement; another person
 * (an appraiser, a donee) signs a document and gives it to the taxpayer.
 */
export type AttachmentKind = "taxpayer_statement" | "from_another_person";

/* One document a return needs. `instance` tells two of the same attachment apart (one for each business). */
export interface AttachmentNeed {
  instance?: string;
  /* What this one is about, in the taxpayer's words: the business, the gift. */
  about?: string;
}

/* What a form's requiredAttachments.ts declares for one kind of document. */
export interface DeclaredAttachment<TInfo> {
  /* Starts with the form's short id: "schedule-c.inventory-change-explanation". */
  id: string;
  title: string;
  kind: AttachmentKind;
  /* The block id of the text that says to attach it. */
  source: string;
  /* The documents this return needs: none, one, or one for each instance. */
  requiredFor(info: TInfo): readonly AttachmentNeed[];
}

/* The part of a form's spec this module reads. */
export interface FormWithAttachments {
  formId: string;
  attachments?: ReadonlyArray<DeclaredAttachment<FilingInfo>>;
}

/* A document this return must include, and the stored document that satisfies it, if any. */
export interface RequiredAttachment {
  /* The fact key that names the document. */
  key: string;
  formId: string;
  attachmentId: string;
  title: string;
  about?: string;
  kind: AttachmentKind;
  source: string;
  /* Undefined while the return waits for the document. */
  documentId: string | undefined;
}

interface SettledForms {
  filingInfo: FilingInfo;
  ctx: DerivationContext;
  forms: Map<string, EvaluatedForm<AnyFormField>>;
}

const files = (form: EvaluatedForm<AnyFormField> | undefined): boolean =>
  form !== undefined && form.mustFile.ok && form.mustFile.value === true;

function attachmentsOf(
  spec: FormWithAttachments,
  declared: DeclaredAttachment<FilingInfo>,
  run: SettledForms,
): RequiredAttachment[] {
  return declared.requiredFor(run.filingInfo).map((need) => {
    const key = attachmentFactKey(declared.id, need.instance);
    return {
      key,
      formId: spec.formId,
      attachmentId: declared.id,
      title: declared.title,
      about: need.about,
      kind: declared.kind,
      source: declared.source,
      documentId: attachedDocumentId(run.ctx.facts.get(key)?.value),
    };
  });
}

/*
 * The attachments of the forms that file, in registry order, and the forms
 * with each waiting attachment's key added to its form's missing inputs. A
 * form that does not file needs no attachment.
 */
export function withRequiredAttachments<TRun extends SettledForms>(
  run: TRun,
  specs: readonly FormWithAttachments[],
): TRun & { attachments: RequiredAttachment[] } {
  const forms = new Map(run.forms);
  const attachments: RequiredAttachment[] = [];
  for (const spec of specs) {
    const form = forms.get(spec.formId);
    if (!spec.attachments || !form || !files(form)) continue;
    const own = spec.attachments.flatMap((declared) => attachmentsOf(spec, declared, run));
    const waiting = own.filter((attachment) => attachment.documentId === undefined);
    attachments.push(...own);
    if (waiting.length === 0) continue;
    const keys = waiting.map((attachment) => attachment.key);
    forms.set(spec.formId, { ...form, missingInputs: [...form.missingInputs, ...keys] });
  }
  return { ...run, forms, attachments };
}
