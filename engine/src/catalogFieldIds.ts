/*
 * Every field id of every catalog the registry loads (registry.ts). A run may
 * evaluate a few forms with a catalog of those forms only (a scenario's), and
 * a binding still reads a line of any other form by its id: that line is
 * blank, not an error. A read of an id that no catalog has is an error
 * (defineForm.ts).
 */

const catalogFieldIds = new Set<string>();

export function registerCatalogFieldIds(fieldIds: Iterable<string>): void {
  for (const fieldId of fieldIds) catalogFieldIds.add(fieldId);
}

export function isCatalogFieldId(fieldId: string): boolean {
  return catalogFieldIds.has(fieldId);
}
