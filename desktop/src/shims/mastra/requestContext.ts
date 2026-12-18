/* Stands in for @mastra/core/request-context: a typed map handed to each tool call. */
export class RequestContext<T extends Record<string, unknown> = Record<string, unknown>> {
  private readonly values = new Map<string, unknown>();

  constructor(entries?: Partial<T>) {
    for (const [key, value] of Object.entries(entries ?? {})) this.values.set(key, value);
  }

  get<K extends keyof T & string>(key: K): T[K] {
    return this.values.get(key) as T[K];
  }

  set<K extends keyof T & string>(key: K, value: T[K]): void {
    this.values.set(key, value);
  }
}

/* Mastra's key for the resource (user) a request runs for. */
export const MASTRA_RESOURCE_ID_KEY = "mastra__resourceId";
