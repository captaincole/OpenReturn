import { alexExpected } from "../../../engine/tests/scenarios/alex/expected";
import { alex540Expected } from "../../../engine/tests/scenarios/alex/expected-540";
import { alexFacts } from "../../../engine/tests/scenarios/alex/facts";
import { decisionsOf, documentsOf, factsOf, readStored } from "./rows.ts";

const REQUIRED_DECISIONS: Record<string, unknown> = {
  "decisions.scope.filing_status": "single",
  "decisions.scope.must_file_federal": true,
  "decisions.scope.must_file_ca_540": true,
};

const W2_BOXES = [
  "box1",
  "box2",
  "box3",
  "box4",
  "box5",
  "box6",
  "box12",
  "box13",
  "box14",
  "box15",
  "box16",
  "box17",
] as const;

function normalizeBox(box: string, value: unknown): string {
  if (value === undefined || value === null) return "(missing)";
  if (box === "box13") {
    const flags = Object.entries(value as Record<string, unknown>).filter(
      ([, flag]) => flag === true,
    );
    return (
      flags
        .map(([key]) => key)
        .sort()
        .join(",") || "(none)"
    );
  }
  if (box === "box12" || box === "box14") {
    const rows = (value as Array<Record<string, unknown>>).map(
      (row) =>
        `${String(row.code ?? row.label)
          .replace(/\s+/g, "")
          .toUpperCase()} ${row.amount}`,
    );
    return rows.sort().join(", ") || "(none)";
  }
  return JSON.stringify(value);
}

export async function w2Problems(filing: string): Promise<string[]> {
  const facts = [...(await factsOf(filing)).values()];
  const stored = facts.findLast((fact) => fact.category === "wages")?.value as
    Record<string, unknown> | undefined;
  if (!stored) return ["no W-2 fact stored"];
  const want = alexFacts.find((fact) => fact.category === "wages")!.value as Record<
    string,
    unknown
  >;
  return W2_BOXES.flatMap((box) => {
    const [wanted, got] = [normalizeBox(box, want[box]), normalizeBox(box, stored[box])];
    return wanted === got ? [] : [`${box}: want ${wanted}, got ${got}`];
  });
}

export async function decisionProblems(filing: string): Promise<string[]> {
  const got = await decisionsOf(filing);
  return Object.entries(REQUIRED_DECISIONS)
    .filter(([key, want]) => got.get(key) !== want)
    .map(
      ([key, want]) => `${key}: want ${JSON.stringify(want)}, got ${JSON.stringify(got.get(key))}`,
    );
}

export async function fieldProblems(filing: string): Promise<string[]> {
  const sidecar = await latestFormsData(filing);
  if (!sidecar) return ["no forms data file"];
  const values = new Map(
    Object.values(sidecar.forms).flatMap((form) =>
      form.fields.map(
        (field) => [field.fieldId, field.result.ok ? field.result.value : undefined] as const,
      ),
    ),
  );
  const expected = { ...alexExpected.engineFields, ...alex540Expected.engineFields };
  return Object.entries(expected)
    .filter(([fieldId, want]) => values.get(fieldId) !== want)
    .map(([fieldId, want]) => `${fieldId}: want ${want}, got ${String(values.get(fieldId))}`);
}

interface FormsData {
  forms: Record<
    string,
    { fields: Array<{ fieldId: string; result: { ok: boolean; value?: unknown } }> }
  >;
}

/* The JSON of every line, which generate-tax-documents stores next to the PDFs. */
export async function latestFormsData(filing: string): Promise<FormsData | undefined> {
  const file = (await documentsOf(filing, "drafts")).find(({ path }) => path.endsWith(".json"));
  return file
    ? (JSON.parse((await readStored(file.path)).toString("utf8")) as FormsData)
    : undefined;
}

/** The forms (by short id) whose stored PDF is missing, or is not a PDF. */
export async function pdfProblems(filing: string, forms: string[]): Promise<string[]> {
  const drafts = await documentsOf(filing, "drafts");
  const problems: string[] = [];
  for (const form of forms) {
    const draft = drafts.find(({ path }) => path.split("/").pop()!.startsWith(`${form}-2025-`));
    const start = draft ? (await readStored(draft.path)).subarray(0, 5).toString() : "(no file)";
    if (start !== "%PDF-") problems.push(`${form}: ${start}`);
  }
  return problems;
}
