/* The chart that a quoted block transcribes, as the publisher printed it. Nothing for other blocks. */
import { useEffect, useState } from "react";
import { figureImage } from "../canonHost/figureImage";

export function ChartPicture(props: { blockId: string }) {
  const { blockId } = props;
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let made: string | null = null;
    let active = true;
    void figureImage(blockId)
      .then((image) => {
        if (!active || !image) return;
        made = URL.createObjectURL(image);
        setUrl(made);
      })
      .catch(() => undefined); /* An older library file has no pictures: the words still show. */
    return () => {
      active = false;
      setUrl(null);
      if (made) URL.revokeObjectURL(made);
    };
  }, [blockId]);

  if (!url) return null;
  return (
    <img
      src={url}
      alt="The chart as the publisher printed it"
      className="mt-2.5 w-full rounded-lg border bg-white"
    />
  );
}
