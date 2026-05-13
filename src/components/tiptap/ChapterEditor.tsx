"use client";

import { useCallback, useRef } from "react";
import { TitleEditor } from "./TitleEditor";
import { MinimalEditor } from "./MinimalEditor";
import { Separator } from "@/components/ui/separator";
import {
  updateChapterTitle,
  updateChapterContent,
} from "@/app/(studio)/editor/actions";

type ChapterEditorProps =
  | {
      chapter: {
        id: string;
        title: string;
        content: unknown;
      };
      chapterId?: never;
      initialContent?: never;
    }
  | {
      chapter?: never;
      chapterId: string;
      initialContent: unknown;
    };

export function ChapterEditor(props: ChapterEditorProps) {
  const chapter = props.chapter ?? {
    id: props.chapterId!,
    title: "Untitled",
    content: props.initialContent,
  };
  const titleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contentTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestTitleRef = useRef(chapter.title);

  const handleTitleUpdate = useCallback(
    (title: string) => {
      latestTitleRef.current = title;
      if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
      titleTimerRef.current = setTimeout(() => {
        updateChapterTitle(chapter.id, title);
      }, 1000);
    },
    [chapter.id]
  );

  const handleTitleBlur = useCallback(async () => {
    // Cancel any pending debounce and save immediately
    if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
    await updateChapterTitle(chapter.id, latestTitleRef.current);
    window.dispatchEvent(new Event("chapter-title-saved"));
  }, [chapter.id]);

  const handleContentUpdate = useCallback(
    (json: unknown) => {
      if (contentTimerRef.current) clearTimeout(contentTimerRef.current);
      contentTimerRef.current = setTimeout(() => {
        updateChapterContent(chapter.id, json);
      }, 1000);
    },
    [chapter.id]
  );

  return (
    <div className="flex w-full min-h-dvh flex-col gap-4 px-10 py-8">
      <TitleEditor
        initialContent={chapter.title === "Untitled" ? undefined : chapter.title}
        onUpdate={handleTitleUpdate}
        onBlur={handleTitleBlur}
      />
      <Separator />
      <MinimalEditor
        initialContent={chapter.content}
        onUpdate={handleContentUpdate}
      />
    </div>
  );
}
