/*
 * Replaces canon/src/db/libsql.ts in the desktop bundle: the exports that Canon's search,
 * law and workflow code use. The library files are open read-only in the Rust kernel, which
 * runs Canon's SQL as it is (corpus_query), so no schema is made here and nothing writes.
 */
import type { Client, InStatement, ResultSet } from "@libsql/client";
import { lawLibrary, type LawLibrary, type Library } from "../../../canon/src/db/libraryNames";
import { ALL_JURISDICTIONS, type Jurisdiction } from "../../../canon/src/jurisdiction";
import { hostKernel } from "../cadeHost/host";
import { createKernelLibsqlClient } from "../kernel/libsqlClient";
import type { SqlResult, SqlValue } from "../kernel/types";

export * from "../../../canon/src/db/libraryNames";

/* The law files a person switched off in Settings: Canon reads each as not installed. */
const switchedOff = new Set<LawLibrary>();

export function setLawSwitches(off: readonly LawLibrary[]): void {
  switchedOff.clear();
  for (const library of off) switchedOff.add(library);
}

export function getLibraryDb(library: Library): Client {
  const query = (sql: string, params: SqlValue[] = []) =>
    hostKernel().corpus.query(library, sql, params);
  const run = async (sql: string, params?: SqlValue[]): Promise<SqlResult> => ({
    rows: await query(sql, params),
    rowsAffected: 0,
  });
  return createKernelLibsqlClient({
    query,
    run,
    execute: run,
    batch: (statements) => Promise.all(statements.map(({ sql, params }) => run(sql, params))),
  });
}

export const openLibraryDb = (library: Library): Promise<Client> =>
  Promise.resolve(getLibraryDb(library));

/* False for a file that is missing, empty or switched off: a missing file is an error of the kernel. */
export async function libraryInstalled(library: Library): Promise<boolean> {
  if (switchedOff.has(library as LawLibrary)) return false;
  const statement: InStatement = "SELECT EXISTS(SELECT 1 FROM ref_documents) AS found";
  const found: ResultSet | null = await getLibraryDb(library)
    .execute(statement)
    .catch(() => null);
  return Number(found?.rows[0]?.found ?? 0) === 1;
}

export async function installedLawJurisdictions(
  of: readonly Jurisdiction[] = ALL_JURISDICTIONS,
): Promise<Jurisdiction[]> {
  const installed: Jurisdiction[] = [];
  for (const jurisdiction of ALL_JURISDICTIONS)
    if (of.includes(jurisdiction) && (await libraryInstalled(lawLibrary(jurisdiction))))
      installed.push(jurisdiction);
  return installed;
}

export async function lawInstalled(jurisdiction?: Jurisdiction): Promise<boolean> {
  return (
    (await installedLawJurisdictions(jurisdiction === undefined ? undefined : [jurisdiction]))
      .length > 0
  );
}
