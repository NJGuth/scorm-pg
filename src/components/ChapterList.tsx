"use client";

import { useEffect, useState, useTransition, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { PlusIcon, FileTextIcon, Trash2Icon, Loader2Icon } from "lucide-react";
import {
  getChapters,
  createChapter,
  deleteChapter,
  type Chapter,
} from "@/app/(studio)/editor/actions";

export function ChapterList() {
  const pathname = usePathname();
  const router = useRouter();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, startTransition] = useTransition();
  const [creating, startCreating] = useTransition();

  // Extract current chapter ID from the URL
  const currentChapterId = pathname.startsWith("/editor/")
    ? pathname.split("/editor/")[1]
    : null;

  const refresh = useCallback(() => {
    startTransition(async () => {
      const data = await getChapters();
      setChapters(data);
    });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, pathname]); // Refetch when navigating

  // Listen for title-saved events from the editor
  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener("chapter-title-saved", handler);
    return () => window.removeEventListener("chapter-title-saved", handler);
  }, [refresh]);

  const handleCreate = () => {
    startCreating(async () => {
      const id = await createChapter();
      const data = await getChapters();
      setChapters(data);
      router.push(`/editor/${id}`);
    });
  };

  const handleDelete = async (
    e: React.MouseEvent,
    chapterId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    await deleteChapter(chapterId);
    const data = await getChapters();
    setChapters(data);
    // If we deleted the active chapter, navigate away
    if (currentChapterId === chapterId) {
      if (data.length > 0) {
        router.push(`/editor/${data[0].id}`);
      } else {
        router.push("/editor");
      }
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between px-2 py-1.5">
        <span className="text-xs font-medium text-sidebar-foreground/70">
          Chapters
        </span>
        <button
          onClick={handleCreate}
          disabled={creating}
          className="flex size-5 items-center justify-center rounded-sm text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground disabled:opacity-50"
          title="Add chapter"
        >
          {creating ? (
            <Loader2Icon className="size-3.5 animate-spin" />
          ) : (
            <PlusIcon className="size-3.5" />
          )}
        </button>
      </div>
      {loading && chapters.length === 0 ? (
        <div className="px-2 py-1 text-xs text-sidebar-foreground/50">
          Loading...
        </div>
      ) : (
        chapters.map((chapter) => (
          <Link
            key={chapter.id}
            href={`/editor/${chapter.id}`}
            className={`group flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
              currentChapterId === chapter.id
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            }`}
          >
            <FileTextIcon className="size-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{chapter.title}</span>
            <button
              onClick={(e) => handleDelete(e, chapter.id)}
              className="flex size-5 shrink-0 items-center justify-center rounded-sm opacity-0 transition-opacity group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive"
              title="Delete chapter"
            >
              <Trash2Icon className="size-3" />
            </button>
          </Link>
        ))
      )}
    </div>
  );
}
