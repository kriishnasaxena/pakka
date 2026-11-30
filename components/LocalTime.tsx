"use client";

import { useEffect, useState } from "react";

/** Formats in the viewer's own timezone; servers (Vercel) run on UTC. */
export function LocalTime({ iso, dateOnly = false }: { iso: string | null; dateOnly?: boolean }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (iso)
      setText(new Date(iso).toLocaleString(undefined, dateOnly ? { dateStyle: "long" } : { dateStyle: "medium", timeStyle: "short" }));
  }, [iso, dateOnly]);
  if (!iso) return <>—</>;
  return <time dateTime={iso}>{text ?? iso.slice(0, 10)}</time>;
}
