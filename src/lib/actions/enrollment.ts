"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { enrollments } from "@/db/schema";

/**
 * Resets progress for a user's course enrollment so they can start from the beginning.
 * Clears CMI data, location, status, score, time; sets status to "not attempted".
 */
export async function resetEnrollment(userId: string, courseId: string) {
  await db
    .update(enrollments)
    .set({
      cmiData: null,
      location: null,
      status: "not attempted",
      score: null,
      timeSpent: null,
      completedAt: null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(enrollments.userId, userId),
        eq(enrollments.courseId, courseId)
      )
    );
}
