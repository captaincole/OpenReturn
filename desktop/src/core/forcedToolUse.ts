/*
 * Some models refuse a request that forces a tool answer (`tool_choice` of type "tool"
 * or "any"): Anthropic's API answers 400 for them. No list of such models is kept here,
 * because a list goes out of date. The first refusal of a model is remembered for this
 * run, and later calls to that model ask for the tool in words.
 */

const refusingModels = new Set<string>();

export function refusesForcedToolUse(model: string): boolean {
  return refusingModels.has(model);
}

export function rememberForcedToolRefusal(model: string): void {
  refusingModels.add(model);
}

/** True for the provider's error that says this model does not take a forced tool. */
export function isForcedToolRefusal(errorText: string): boolean {
  return errorText.includes("tool_choice") && errorText.includes("not supported");
}

/** The sentence that asks for the tool when the request cannot force it. */
export function askForTool(toolName: string): string {
  return `Answer only with a call to the ${toolName} tool. Do not answer in words.`;
}
