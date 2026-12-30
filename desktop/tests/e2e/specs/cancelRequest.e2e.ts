/*
 * A model request that the page cancels closes its connection, so the provider stops writing an
 * answer that nobody reads. A slow server on this computer stands in for the provider.
 */
import { browser, expect } from "@wdio/globals";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { openApp } from "../support/app.ts";

type Method = "jsonRequest" | "streamRequest";

/* Sends one request and cancels it when the server has it. Gives back the error's text. */
function sendAndCancel(method: Method, port: number) {
  return browser.executeAsync(
    (name, serverPort, done: (outcome: string) => void) => {
      void (async () => {
        const modulePath = "/src/kernel/tauriKernel.ts";
        const { createTauriKernel } = await import(modulePath);
        const stop = new AbortController();
        setTimeout(() => stop.abort(), 500);
        const url = `http://127.0.0.1:${serverPort}/v1/chat/completions`;
        const request = { provider: "ollama", url, headers: {}, body: "{}" };
        const { llm } = createTauriKernel();
        await (name === "jsonRequest"
          ? llm.jsonRequest(request, stop.signal)
          : llm.streamRequest(request, () => {}, stop.signal));
        done("the request ended by itself");
      })().catch((err: unknown) => done(String(err)));
    },
    method,
    port,
  ) as Promise<string>;
}

describe("a cancelled model request", () => {
  let server: Server;
  let received = 0;
  let closed = 0;

  before(async () => {
    await openApp();
    server = createServer((_request, response) => {
      received += 1;
      response.on("close", () => (closed += 1));
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  });
  after(() => {
    server.closeAllConnections();
    server.close();
  });

  for (const method of ["jsonRequest", "streamRequest"] as const) {
    it(`closes the connection (${method})`, async () => {
      const [receivedBefore, closedBefore] = [received, closed];
      const outcome = await sendAndCancel(method, (server.address() as AddressInfo).port);
      expect(outcome).toContain("cancelled");
      expect(received).toBe(receivedBefore + 1);
      await browser.waitUntil(() => closed === closedBefore + 1, { timeout: 5000 });
    });
  }
});
