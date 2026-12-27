/* What is recorded for the return on the screen, and what the engine computes from it. */
import { useCallback } from "react";
import type { TaxFactRow } from "../../../../engine/src/facts/rows";
import { attachToReturn } from "../../core/cadeActions";
import type { FilingRecord } from "../../core/filingStore";
import type { AppModel } from "../../core/state/appModel";
import { useReadable } from "../useViewModel";

export type OpenReturn = ReturnType<typeof useOpenReturn>;

function firstNameIn(facts: TaxFactRow[]): string | null {
  const fact = facts.find((one) => one.key === "identity.name.first" || one.key === "name.first");
  return typeof fact?.value === "string" ? fact.value : null;
}

const uploadOf = async (file: File) => ({
  name: file.name,
  type: file.type,
  bytes: new Uint8Array(await file.arrayBuffer()),
});

export function useOpenReturn({ store, returns }: AppModel, activeFiling: FilingRecord | null) {
  const state = useReadable(returns.of(activeFiling));

  /* A write to the return's tables is seen by itself. The screens with no view model still ask. */
  const refresh = useCallback(
    async (filing: FilingRecord | null) => {
      if (filing) await returns.refresh(filing);
    },
    [returns],
  );

  async function attachRequiredDoc(attachmentKey: string, file: File) {
    if (activeFiling)
      await attachToReturn(store, activeFiling, attachmentKey, await uploadOf(file));
  }

  return { ...state, firstName: firstNameIn(state.facts), refresh, attachRequiredDoc };
}
