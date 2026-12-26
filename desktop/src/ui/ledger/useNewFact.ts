import { useState } from "react";
import { categoryFor } from "../../core/factCategory";
import type { FilingRecord, FilingStore } from "../../core/filingStore";

function parseFactValue(text: string): unknown {
  let parsedValue: unknown = text.trim();
  if (parsedValue === "true") parsedValue = true;
  else if (parsedValue === "false") parsedValue = false;
  else if (/^-?\d+(\.\d+)?$/.test(String(parsedValue))) parsedValue = Number(parsedValue);
  return parsedValue;
}

/** The fact a person types. The screen holds it, so a change of tab keeps the text. */
export function useNewFact(
  store: FilingStore,
  filing: FilingRecord | null,
  onMutated: () => Promise<void>,
) {
  const [addingFact, setAddingFact] = useState(false);
  const [newCategory, setNewCategory] = useState("identity");
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [newSource, setNewSource] = useState("");

  async function handleAddFact(event: React.FormEvent) {
    event.preventDefault();
    if (!filing || !newKey.trim() || !newSource.trim()) return;
    await store.recordFact(filing.id, filing.taxYear, {
      category: categoryFor(newKey.trim(), newCategory.trim()),
      key: newKey.trim(),
      value: parseFactValue(newValue),
      sourceNote: newSource.trim(),
    });
    setNewKey("");
    setNewValue("");
    setNewSource("");
    setAddingFact(false);
    await onMutated();
  }

  return {
    addingFact,
    setAddingFact,
    newCategory,
    setNewCategory,
    newKey,
    setNewKey,
    newValue,
    setNewValue,
    newSource,
    setNewSource,
    handleAddFact,
  };
}
