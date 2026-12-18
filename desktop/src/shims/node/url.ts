/* See path.ts: only import-time default paths read this in the WebView. */
export const fileURLToPath = (url: string | URL): string => String(url).replace(/^file:\/\//, "");
export default { fileURLToPath };
