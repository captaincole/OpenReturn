import type { AppModel } from "../core/state/appModel";
import type { Loaded } from "../core/state/loaded";
import type { Readable } from "../core/state/readable";

/** The chart that a quoted passage transcribes, as printed. It is read when a view shows it. */
export type ChartOf = (blockId: string) => Readable<Loaded<Blob>>;

export const chartsOf = ({ library }: AppModel): ChartOf => library.chart;
