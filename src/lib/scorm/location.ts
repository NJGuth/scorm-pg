/**
 * Derive current step/location from stored CMI for display.
 * SCORM 1.2: cmi.core.lesson_location (bookmark, max 255 chars)
 * SCORM 2004: cmi.location (bookmark, max 1000 chars)
 * Some packages use a numeric index; we try to show "Step N" when possible.
 */

export type LocationInfo = {
  /** Raw value from CMI (lesson_location or location). */
  raw: string;
  /** Display label, e.g. "Step 2" or "Module 3" or the raw value truncated. */
  stepLabel: string;
};

export function getLocationFromCmi(
  cmiData: Record<string, unknown> | null,
  scormVersion: "1.2" | "2004"
): LocationInfo | null {
  if (!cmiData || typeof cmiData !== "object") return null;

  let raw: string;
  if (scormVersion === "1.2") {
    const core = (cmiData.core as Record<string, unknown>) ?? {};
    raw = (core.lesson_location as string) ?? "";
  } else {
    raw = (cmiData.location as string) ?? "";
  }

  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;

  const stepLabel = formatStepLabel(trimmed);
  return { raw: trimmed, stepLabel };
}

/** Turn raw location into a short display label. */
function formatStepLabel(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  const num = parseFloat(trimmed);
  if (!Number.isNaN(num) && Number.isInteger(num) && num >= 0) {
    return `Step ${num + 1}`;
  }
  if (/^\d+$/.test(trimmed)) {
    return `Step ${parseInt(trimmed, 10) + 1}`;
  }
  if (trimmed.length > 40) {
    return trimmed.slice(0, 37) + "...";
  }
  return trimmed;
}

/** Format stored location string for UI (e.g. "Step 2"). */
export function formatLocationLabel(location: string | null): string | null {
  if (!location?.trim()) return null;
  return formatStepLabel(location.trim());
}
