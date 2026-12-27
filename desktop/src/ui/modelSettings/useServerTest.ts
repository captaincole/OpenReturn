/* Asks a server for its model list: the quickest proof that the address is right. */
import { useState } from "react";
import type { DesktopKernel } from "../../kernel/types";
import { modelErrorText } from "../format";

/** A server the user runs or rents. */
export type OwnServer = "ollama" | "custom";

function withoutTrailingSlashes(address: string): string {
  let out = address.trim();
  while (out.endsWith("/")) out = out.slice(0, -1);
  return out;
}

/** `saveDraft` runs before the request: the kernel reads the address from the settings. */
export function useServerTest(kernel: DesktopKernel, saveDraft: () => Promise<void>) {
  const [testResult, setTestResult] = useState<Record<string, string>>({});

  async function testServer(provider: OwnServer, baseUrl: string) {
    setTestResult((prev) => ({ ...prev, [provider]: "Asking the server…" }));
    try {
      await saveDraft();
      const res = await kernel.llm.jsonRequest({
        provider,
        url: `${withoutTrailingSlashes(baseUrl)}/models`,
        method: "GET",
        headers: {},
        body: "",
        keychainProvider: provider === "custom" ? "custom" : undefined,
      });
      if (res.status < 200 || res.status >= 300)
        throw new Error(`The server answered ${res.status}.`);
      const parsed = JSON.parse(res.body) as { data?: Array<{ id?: string }> };
      const names = (parsed.data ?? []).map((model) => model.id).filter(Boolean);
      setTestResult((prev) => ({
        ...prev,
        [provider]: `Connected. ${names.length} models: ${names.slice(0, 8).join(", ")}${names.length > 8 ? ", …" : ""}`,
      }));
    } catch (err) {
      setTestResult((prev) => ({ ...prev, [provider]: modelErrorText(err) }));
    }
  }

  return { testResult, testServer };
}
