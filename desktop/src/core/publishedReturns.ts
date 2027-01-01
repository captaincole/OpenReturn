/*
 * Returns that anybody can open in Analyze a Return with no file of their own. Each candidate
 * for governor of California gave a federal return to the Secretary of State, who published it.
 * The files here are the engine's copies (engine/tests/scenarios/): every line has the amount of
 * the published return. The Social Security numbers, the addresses, the names of children and
 * some names of employers are made up.
 */
import { mergePdfs } from "./mergePdfs";

export interface PublishedReturn {
  id: string;
  /** "Katie Porter" */
  name: string;
  taxYear: number;
  /** What a person finds in it. */
  about: string;
}

export const PUBLISHED_RETURNS: readonly PublishedReturn[] = [
  {
    id: "mahan",
    name: "Matt Mahan",
    taxYear: 2025,
    about: "A married couple with two jobs, two children, and a household employee.",
  },
  {
    id: "porter",
    name: "Katie Porter",
    taxYear: 2025,
    about: "A head of household with two jobs and a small business as an author.",
  },
  {
    id: "becerra",
    name: "Xavier Becerra",
    taxYear: 2025,
    about: "A married couple with four rentals, two businesses, a pension and a home sale.",
  },
];

/* The address of each form, by its path. A build holds the files too. */
const FORMS = import.meta.glob<string>(
  "../../../engine/tests/scenarios/{mahan,porter,becerra}/docs/*-Golden.pdf",
  { query: "?url", import: "default", eager: true },
);

/** The forms of a return, Form 1040 first. */
export const formsOf = (id: string): string[] =>
  Object.keys(FORMS)
    .filter((path) => path.includes(`/scenarios/${id}/`))
    .sort((left, right) => Number(right.includes("-1040-")) - Number(left.includes("-1040-")));

async function bytesAt(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`A form of this return could not be opened (${url}).`);
  return new Uint8Array(await response.arrayBuffer());
}

/** The return as one PDF, named for the person and the year. */
export async function publishedReturnFile({ id, name, taxYear }: PublishedReturn): Promise<File> {
  const forms = await Promise.all(formsOf(id).map((path) => bytesAt(FORMS[path])));
  const bytes = await mergePdfs(forms);
  return new File([bytes as BlobPart], `${name} ${taxYear}.pdf`, { type: "application/pdf" });
}
