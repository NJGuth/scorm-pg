import { createId } from "@paralleldrive/cuid2";
import { eq, and } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { courses, enrollments } from "@/db/schema";

/** POC uses a fixed demo user. Replace with session auth in production. */
const DEMO_USER_ID = "demo-user";

/** Parse SCORM 1.2 total_time (HHHH:MM:SS.SS) to seconds. */
function parseScorm12Time(totalTime: string | undefined): number {
  if (!totalTime || typeof totalTime !== "string") return 0;
  const parts = totalTime.trim().split(":");
  if (parts.length < 3) return 0;
  const hours = parseInt(parts[0]!, 10) || 0;
  const minutes = parseInt(parts[1]!, 10) || 0;
  const seconds = parseFloat(parts[2]!) || 0;
  return hours * 3600 + minutes * 60 + seconds;
}

/** Parse SCORM 2004 total_time (ISO 8601 duration PTnHnMnS) to seconds. */
function parseScorm2004Time(totalTime: string | undefined): number {
  if (!totalTime || typeof totalTime !== "string") return 0;
  const match = totalTime.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] ?? "0", 10);
  const minutes = parseInt(match[2] ?? "0", 10);
  const seconds = parseFloat(match[3] ?? "0");
  return hours * 3600 + minutes * 60 + seconds;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;

  const [enrollment] = await db
    .select({ cmiData: enrollments.cmiData })
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, DEMO_USER_ID),
        eq(enrollments.courseId, courseId)
      )
    )
    .limit(1);

  if (!enrollment?.cmiData) {
    return NextResponse.json({});
  }

  return NextResponse.json({ cmiData: enrollment.cmiData });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON" },
      { status: 400 }
    );
  }

  const payload = body as {
    runtimeData?: { cmi?: Record<string, unknown> };
    cmi?: Record<string, unknown>;
  };

  const cmi = payload.runtimeData?.cmi ?? payload.cmi ?? {};
  if (typeof cmi !== "object") {
    return NextResponse.json(
      { error: "Missing CMI data" },
      { status: 400 }
    );
  }

  const [course] = await db
    .select({ scormVersion: courses.scormVersion })
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);

  if (!course) {
    return NextResponse.json(
      { error: "Course not found" },
      { status: 404 }
    );
  }

  const now = new Date();
  let status: string;
  let score: number | null = null;
  let timeSpent: number | null = null;
  let completedAt: Date | null = null;
  let location: string | null = null;

  if (course.scormVersion === "1.2") {
    const core = (cmi.core as Record<string, unknown>) ?? {};
    const lessonStatus = (core.lesson_status as string) ?? "not attempted";
    status = String(lessonStatus);
    const loc = (core.lesson_location as string)?.trim();
    if (loc) location = loc;
    const raw = core.score as Record<string, unknown> | undefined;
    if (raw != null && typeof raw.raw === "string") {
      const parsed = parseFloat(raw.raw as string);
      if (!Number.isNaN(parsed)) score = parsed;
    }
    const totalTime = core.total_time as string | undefined;
    timeSpent = parseScorm12Time(totalTime);
    if (["completed", "passed"].includes(status)) {
      completedAt = now;
    }
  } else {
    const completionStatus =
      (cmi.completion_status as string) ?? "unknown";
    const successStatus = (cmi.success_status as string) ?? "unknown";
    status = completionStatus === "completed" ? "completed" : "incomplete";
    if (successStatus === "passed") status = "passed";
    if (successStatus === "failed") status = "failed";
    const loc = (cmi.location as string)?.trim();
    if (loc) location = loc;
    const scoreObj = cmi.score as Record<string, unknown> | undefined;
    if (scoreObj != null && scoreObj.scaled != null) {
      const scaledVal = scoreObj.scaled;
      const scaled =
        typeof scaledVal === "string"
          ? parseFloat(scaledVal)
          : typeof scaledVal === "number"
            ? scaledVal
            : NaN;
      if (!Number.isNaN(scaled)) score = scaled * 100;
    }
    const totalTime = cmi.total_time as string | undefined;
    timeSpent = parseScorm2004Time(totalTime);
    if (["completed", "passed"].includes(status)) {
      completedAt = now;
    }
  }

  const enrollmentId = createId();

  await db
    .insert(enrollments)
    .values({
      id: enrollmentId,
      userId: DEMO_USER_ID,
      courseId,
      cmiData: cmi as Record<string, unknown>,
      location,
      status,
      score,
      timeSpent,
      lastAccessed: now,
      completedAt,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [enrollments.userId, enrollments.courseId],
      set: {
        cmiData: cmi as Record<string, unknown>,
        location,
        status,
        score,
        timeSpent,
        lastAccessed: now,
        completedAt,
        updatedAt: now,
      },
    });

  return NextResponse.json({ result: "true" });
}
