import { notFound } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { courses, enrollments } from "@/db/schema";
import { resetEnrollment } from "@/lib/actions/enrollment";
import { PlayerChrome } from "../PlayerChrome";

const DEMO_USER_ID = "demo-user";

export default async function PlayerPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ start?: string }>;
}) {
  const { courseId } = await params;
  const { start } = await searchParams;

  const [course] = await db
    .select()
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);

  if (!course) {
    notFound();
  }

  if (start === "fresh") {
    await resetEnrollment(DEMO_USER_ID, courseId);
  }

  const [enrollment] = await db
    .select({
      status: enrollments.status,
      cmiData: enrollments.cmiData,
      location: enrollments.location,
    })
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, DEMO_USER_ID),
        eq(enrollments.courseId, courseId)
      )
    )
    .limit(1);

  return <PlayerChrome course={course} enrollment={enrollment ?? null} />;
}
