/*
 * The rows of "Forms and publications": a form is one row, with the documents that belong to it
 * (its printed form and its instructions). The library names both after the form:
 * irs-8938-face-2025 and irs-8938-inst-2025.
 */
import type { LibraryDocument } from "../kernel/types";

export interface LibraryRow {
  id: string;
  title: string;
  publisher: string;
  /** What a person can open: "Form", "Instructions", or the one document there is. */
  parts: { label: string; document: LibraryDocument }[];
}

export interface LibraryRows {
  forms: LibraryRow[];
  publications: LibraryRow[];
}

const PART_LABELS: Readonly<Record<string, string>> = {
  face: "Form",
  form: "Form and instructions",
  inst: "Instructions",
  booklet: "Instructions",
};
const ORDER = Object.values(PART_LABELS);
const FACE_MARK = " (form face)";

/* The form that a document belongs to, and which part of it this is; no part for a publication. */
function placeOf({ docId }: LibraryDocument): { id: string; label: string | null } {
  const words = docId.split("-");
  const label = PART_LABELS[words.at(-2) ?? ""];
  return label ? { id: words.slice(0, -2).join("-"), label } : { id: docId, label: null };
}

/* "2025 Form 8938" and "Form 8857 (Rev. June 2021)" stand together, by the name of the form. */
const sortName = ({ title }: LibraryRow) => (title.startsWith("2025 ") ? title.slice(5) : title);
const byName = (left: LibraryRow, right: LibraryRow) =>
  right.publisher.localeCompare(left.publisher) ||
  sortName(left).localeCompare(sortName(right), "en", { numeric: true });

/** The rows whose title, or the title of one of whose documents, has what is typed. */
export function libraryRows(documents: LibraryDocument[], typed: string): LibraryRows {
  const words = typed.trim().toLowerCase();
  const forms = new Map<string, LibraryRow>();
  const publications: LibraryRow[] = [];
  for (const document of documents) {
    const { id, label } = placeOf(document);
    const { title, publisher } = document;
    if (label === null) {
      publications.push({ id, title, publisher, parts: [{ label: "Open", document }] });
      continue;
    }
    const row = forms.get(id) ?? { id, title, publisher, parts: [] };
    row.parts.push({ label, document });
    forms.set(id, row);
  }
  for (const row of forms.values()) {
    row.parts.sort((left, right) => ORDER.indexOf(left.label) - ORDER.indexOf(right.label));
    row.title = row.parts[0].document.title.replace(FACE_MARK, "");
  }
  const matches = ({ title, parts }: LibraryRow) =>
    [title, ...parts.map(({ document }) => document.title)].some((one) =>
      one.toLowerCase().includes(words),
    );
  return {
    forms: [...forms.values()].filter(matches).sort(byName),
    publications: publications.filter(matches).sort(byName),
  };
}
