/* The chart that a quoted block transcribes, as the publisher printed it. Nothing for other blocks. */
import type { ChartOf } from "../viewModels/charts";
import { useObjectUrl } from "./useObjectUrl";
import { useReadable } from "./useViewModel";

export function ChartPicture(props: { blockId: string; chartOf: ChartOf }) {
  /* An older library file has no pictures: the words still show. */
  const { value } = useReadable(props.chartOf(props.blockId));
  const url = useObjectUrl(value);

  if (!url) return null;
  return (
    <img
      src={url}
      alt="The chart as the publisher printed it"
      className="mt-2.5 w-full rounded-lg border bg-white"
    />
  );
}
