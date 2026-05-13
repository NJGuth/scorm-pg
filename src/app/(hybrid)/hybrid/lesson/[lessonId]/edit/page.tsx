import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { lessons, lessonComponents } from "@/db/schema";
import { CourseEditorLayout } from "./CourseEditorLayout";

export default async function LessonEditPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;

  const [lesson] = await db
    .select()
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .limit(1);

  if (!lesson) {
    notFound();
  }

  const lessonContent =
    lesson.content != null &&
    typeof lesson.content === "object" &&
    !Array.isArray(lesson.content)
      ? (lesson.content as Record<string, unknown>)
      : null;

  const chapterRows = await db
    .select({
      id: lessonComponents.id,
      title: lessonComponents.title,
      content: lessonComponents.content,
      order: lessonComponents.order,
    })
    .from(lessonComponents)
    .where(
      and(
        eq(lessonComponents.lessonId, lessonId),
        eq(lessonComponents.type, "text")
      )
    )
    .orderBy(asc(lessonComponents.order), asc(lessonComponents.createdAt));

  const chapters = chapterRows.map((row) => ({
    id: row.id,
    title: row.title,
    content:
      row.content != null &&
      typeof row.content === "object" &&
      !Array.isArray(row.content)
        ? (row.content as Record<string, unknown>)
        : null,
    order: row.order,
  }));

  return (
    <CourseEditorLayout
      lessonId={lesson.id}
      lessonTitle={lesson.title}
      lessonContent={lessonContent}
      chapters={chapters}
    />
  );
}
