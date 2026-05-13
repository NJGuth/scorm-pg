"use client";

import { useEffect, useState } from "react";
import { useScorm } from "@/lib/scorm/ScormProvider";
import { formatLocationLabel } from "@/lib/scorm/location";

type ScormLocationDisplayProps = {
  /** Last saved step label from server (e.g. "Step 2"). */
  initialStepLabel: string | null;
  scormVersion: "1.2" | "2004";
};

/** Shows current step/location in the course; updates live as the SCO sets lesson_location/location. */
export function ScormLocationDisplay({
  initialStepLabel,
  scormVersion,
}: ScormLocationDisplayProps) {
  const api = useScorm();
  const [liveLabel, setLiveLabel] = useState<string | null>(initialStepLabel);

  useEffect(() => {
    if (!api) return;

    const eventName =
      scormVersion === "1.2"
        ? "SetValue.cmi.core.lesson_location"
        : "SetValue.cmi.location";

    const handler = (_cmiElement: string, value: string) => {
      const label = formatLocationLabel(value ?? "");
      if (label) setLiveLabel(label);
    };

    api.on(eventName, handler);
    return () => {
      api.off(eventName, handler);
    };
  }, [api, scormVersion]);

  const display = liveLabel ?? initialStepLabel;
  if (!display) return null;

  return (
    <span
      className="rounded-md border border-border bg-muted/80 px-2 py-1 text-xs font-medium text-muted-foreground"
      title="Current step in course"
    >
      {display}
    </span>
  );
}
