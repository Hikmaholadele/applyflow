"use client";

import { useSyncExternalStore } from "react";

const noChanges = () => () => {};

/** A moment in the reader's own time zone. The server does not know it, so it sends UTC and the browser takes over. */
export function LocalTime({ iso, className }: { iso: string; className?: string }) {
  const timeZone = useSyncExternalStore(
    noChanges,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "UTC",
  );
  const text = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone }).format(
    new Date(iso),
  );
  return (
    <time dateTime={iso} className={className}>
      {text}
    </time>
  );
}
