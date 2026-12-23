import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./shims/nodeGlobals";
import { App } from "./ui/App";

/* The page half of the test plugin: commands a test can call or replace. Dev runs only. */
if (import.meta.env.DEV) {
  await import("@wdio/tauri-plugin");
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
