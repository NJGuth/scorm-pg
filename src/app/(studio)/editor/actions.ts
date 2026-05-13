"use server";

import { db } from "@/db";
import { chapters } from "@/db/schema";
import { eq, asc, sql } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";

export type Chapter = {
  id: string;
  title: string;
  content: unknown;
  order: number;
  createdAt: Date;
  updatedAt: Date;
};

export async function getChapters(): Promise<Chapter[]> {
  return db.select().from(chapters).orderBy(asc(chapters.order));
}

export async function getChapter(id: string): Promise<Chapter | undefined> {
  const rows = await db.select().from(chapters).where(eq(chapters.id, id));
  return rows[0];
}

export async function createChapter(): Promise<string> {
  const id = createId();

  // Get the next order value
  const result = await db
    .select({ maxOrder: sql<number>`coalesce(max(${chapters.order}), -1)` })
    .from(chapters);
  const nextOrder = (result[0]?.maxOrder ?? -1) + 1;

  await db.insert(chapters).values({
    id,
    title: "Untitled",
    order: nextOrder,
  });

  return id;
}

export async function updateChapterTitle(
  id: string,
  title: string
): Promise<void> {
  await db
    .update(chapters)
    .set({ title, updatedAt: new Date() })
    .where(eq(chapters.id, id));
}

export async function updateChapterContent(
  id: string,
  content: unknown
): Promise<void> {
  await db
    .update(chapters)
    .set({ content, updatedAt: new Date() })
    .where(eq(chapters.id, id));
}

export async function deleteChapter(id: string): Promise<void> {
  await db.delete(chapters).where(eq(chapters.id, id));
}
