"use server";

import { createId } from "@paralleldrive/cuid2";
import { eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { lessons, lessonComponents } from "@/db/schema";

export type CreateLessonState = {
  error?: string;
};

export async function createLesson(
  _prevState: CreateLessonState,
  formData: FormData
): Promise<CreateLessonState> {
  const title = (formData.get("title") as string)?.trim();
  if (!title) {
    return { error: "Title is required" };
  }

  try {
    const lessonId = createId();
    await db.insert(lessons).values({
      id: lessonId,
      title,
      content: null,
      order: 0,
    });
    revalidatePath("/hybrid");
    redirect(`/hybrid/lesson/${lessonId}/edit`);
  } catch (err) {
    console.error("createLesson:", err);
    return {
      error: err instanceof Error ? err.message : "Failed to create course",
    };
  }
}

export async function updateLessonContent(
  lessonId: string,
  content: Record<string, unknown> | null
) {
  try {
    await db
      .update(lessons)
      .set({
        content: content as Record<string, unknown>,
        updatedAt: new Date(),
      })
      .where(eq(lessons.id, lessonId));
    revalidatePath("/hybrid");
    revalidatePath(`/hybrid/lesson/${lessonId}/edit`);
    return { success: true };
  } catch (err) {
    console.error("updateLessonContent:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save",
    };
  }
}

// --- Chapter (lesson_component type "text") actions ---

export async function createChapter(lessonId: string, title?: string) {
  try {
    const [row] = await db
      .select({ maxOrder: max(lessonComponents.order) })
      .from(lessonComponents)
      .where(eq(lessonComponents.lessonId, lessonId));
    const nextOrder = (row?.maxOrder ?? -1) + 1;
    const id = createId();
    await db.insert(lessonComponents).values({
      id,
      lessonId,
      type: "text",
      title: title?.trim() || "New chapter",
      content: null,
      order: nextOrder,
    });
    revalidatePath("/hybrid");
    revalidatePath(`/hybrid/lesson/${lessonId}/edit`);
    revalidatePath(`/hybrid/lesson/${lessonId}/view`);
    return { success: true, chapterId: id };
  } catch (err) {
    console.error("createChapter:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create chapter",
    };
  }
}

export async function updateChapterContent(
  componentId: string,
  content: Record<string, unknown> | null
) {
  try {
    await db
      .update(lessonComponents)
      .set({
        content: content as Record<string, unknown>,
        updatedAt: new Date(),
      })
      .where(eq(lessonComponents.id, componentId));
    const [row] = await db
      .select({ lessonId: lessonComponents.lessonId })
      .from(lessonComponents)
      .where(eq(lessonComponents.id, componentId))
      .limit(1);
    if (row?.lessonId) {
      revalidatePath("/hybrid");
      revalidatePath(`/hybrid/lesson/${row.lessonId}/edit`);
      revalidatePath(`/hybrid/lesson/${row.lessonId}/view`);
    }
    return { success: true };
  } catch (err) {
    console.error("updateChapterContent:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save",
    };
  }
}

export async function updateChapterTitle(componentId: string, title: string) {
  try {
    await db
      .update(lessonComponents)
      .set({ title: title.trim() || "Untitled", updatedAt: new Date() })
      .where(eq(lessonComponents.id, componentId));
    const [row] = await db
      .select({ lessonId: lessonComponents.lessonId })
      .from(lessonComponents)
      .where(eq(lessonComponents.id, componentId))
      .limit(1);
    if (row?.lessonId) {
      revalidatePath("/hybrid");
      revalidatePath(`/hybrid/lesson/${row.lessonId}/edit`);
      revalidatePath(`/hybrid/lesson/${row.lessonId}/view`);
    }
    return { success: true };
  } catch (err) {
    console.error("updateChapterTitle:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save title",
    };
  }
}

export async function deleteChapter(componentId: string) {
  try {
    const [row] = await db
      .select({ lessonId: lessonComponents.lessonId })
      .from(lessonComponents)
      .where(eq(lessonComponents.id, componentId))
      .limit(1);
    await db
      .delete(lessonComponents)
      .where(eq(lessonComponents.id, componentId));
    if (row?.lessonId) {
      revalidatePath("/hybrid");
      revalidatePath(`/hybrid/lesson/${row.lessonId}/edit`);
      revalidatePath(`/hybrid/lesson/${row.lessonId}/view`);
    }
    return { success: true };
  } catch (err) {
    console.error("deleteChapter:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete chapter",
    };
  }
}
