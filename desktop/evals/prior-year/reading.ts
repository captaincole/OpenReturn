import type { FiledReturnReading } from "../../../cade/src/mastra/workflows/ingestPriorReturn/readFiledReturn";

export type TimedReading = FiledReturnReading & { durationMs: number };
