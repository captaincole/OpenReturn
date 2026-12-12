"use client";

import { useAppShell } from "@/components/AppShell";
import { attachmentsOf, kindLabel, waitingLabel, type ReturnAttachment } from "@/lib/attachments";

/*
 * The documents the return must include that are not tax forms: an
 * explanation the taxpayer writes, or an appraisal someone else signs. Cade
 * asks for each one with an upload card; this list shows which are in.
 */
export function AttachmentsCard() {
  const { state } = useAppShell();
  const attachments = attachmentsOf(state);
  if (attachments.length === 0) return null;

  return (
    <section className="card" aria-label="Documents to attach to your return">
      <div className="card-header">
        <span>Documents to attach to your return</span>
        <span className="tracking-normal text-ink-muted normal-case">
          {waitingLabel(attachments)}
        </span>
      </div>
      <ul className="divide-y divide-border-subtle px-5 pb-3">
        {attachments.map((attachment) => (
          <AttachmentRow key={attachment.key} attachment={attachment} />
        ))}
      </ul>
    </section>
  );
}

function AttachmentRow({ attachment }: { attachment: ReturnAttachment }) {
  return (
    <li className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <div className="text-sm text-ink-primary">{attachment.title}</div>
        <div className="mt-0.5 text-xs text-ink-muted">
          {[attachment.about, `Goes with ${attachment.formName}`, kindLabel(attachment.kind)]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>
      {attachment.document ? (
        <a
          href={attachment.document.url}
          target="_blank"
          rel="noopener noreferrer"
          className="max-w-[40%] shrink-0 truncate text-xs text-accent hover:text-accent-hover"
        >
          {attachment.document.filename}
        </a>
      ) : (
        <span className="shrink-0 text-xs text-warn">Waiting for this document</span>
      )}
    </li>
  );
}
