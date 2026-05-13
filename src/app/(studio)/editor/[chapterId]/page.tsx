import { notFound } from "next/navigation";
import { getChapter } from "../actions";
import { ChapterEditor } from "@/components/tiptap/ChapterEditor";

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ chapterId: string }>;
}) {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);

  if (!chapter) {
    notFound();
  }

  return (
    <ChapterEditor
      key={chapter.id}
      chapter={{
        id: chapter.id,
        title: chapter.title,
        content: chapter.content,
      }}
    />
  );
}
