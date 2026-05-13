"use client";

import Link from "next/link";
import { ScormProvider } from "@/lib/scorm/ScormProvider";
import { ScormPlayer } from "@/components/ScormPlayer";
import { ScormLocationDisplay } from "@/components/ScormLocationDisplay";
import { formatLocationLabel } from "@/lib/scorm/location";

type Course = {
  id: string;
  title: string;
  packagePath: string;
  entryPoint: string;
  scormVersion: string;
};

type Enrollment = {
  status: string;
  cmiData: unknown;
  location: string | null;
} | null;

function statusLabel(status: string): string {
  switch (status) {
    case "not attempted":
      return "Not started";
    case "incomplete":
      return "In progress";
    case "completed":
    case "passed":
      return "Completed";
    case "failed":
      return "Failed";
    default:
      return status;
  }
}

type PlayerChromeProps = {
  course: Course;
  enrollment: Enrollment;
};

export function PlayerChrome({ course, enrollment }: PlayerChromeProps) {
  const status = enrollment?.status ?? "not attempted";
  const initialCmi =
    enrollment?.cmiData != null &&
    typeof enrollment.cmiData === "object" &&
    !Array.isArray(enrollment.cmiData)
      ? (enrollment.cmiData as Record<string, unknown>)
      : null;
  const initialStepLabel = formatLocationLabel(enrollment?.location ?? null);

  return (
    <div className="flex min-h-dvh flex-col">
      <ScormProvider
        courseId={course.id}
        scormVersion={course.scormVersion as "1.2" | "2004"}
        initialCmi={initialCmi}
      >
        <header className="flex shrink-0 flex-wrap items-center gap-4 border-b border-border bg-background px-4 py-3">
          <Link
            href="/pure-scorm"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            ← Back to courses
          </Link>
          <h1 className="min-w-0 truncate text-lg font-semibold text-foreground">
            {course.title}
          </h1>
          <span
            className="rounded-md border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"
            title={`Status: ${status}`}
          >
            {statusLabel(status)}
          </span>
          <ScormLocationDisplay
            initialStepLabel={initialStepLabel}
            scormVersion={course.scormVersion as "1.2" | "2004"}
          />
        </header>
        <div className="flex min-h-0 flex-1 flex-col">
          <ScormPlayer
            packagePath={course.packagePath}
            entryPoint={course.entryPoint}
          />
        </div>
      </ScormProvider>
    </div>
  );
}
