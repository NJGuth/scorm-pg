"use client";

import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LessonEditor } from "@/components/tiptap/LessonEditor";
import { ChapterEditor } from "@/components/tiptap/ChapterEditor";
import {
  createChapter,
  updateChapterTitle,
  deleteChapter,
} from "@/lib/actions/lesson";
import { UnsavedEditorProvider, useUnsavedEditor } from "@/lib/unsaved-editor-context";
import { PlusIcon, Trash2Icon } from "lucide-react";

export type Chapter = {
  id: string;
  title: string | null;
  content: Record<string, unknown> | null;
  order: number;
};

type CourseEditorLayoutProps = {
  lessonId: string;
  lessonTitle: string;
  lessonContent: Record<string, unknown> | null;
  chapters: Chapter[];
};

function LinkClickGuard() {
  const router = useRouter();
  const unsaved = useUnsavedEditor();

  useEffect(() => {
    if (!unsaved || !unsaved.isDirty || !unsaved.requestSaveRef) return;
    const handleClick = async (e: MouseEvent) => {
      const target = (e.target as Element).closest("a[href]");
      if (!target) return;
      const href = (target as HTMLAnchorElement).getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      e.preventDefault();
      e.stopPropagation();
      const saveFirst = window.confirm("Do you want to save the changes?");
      if (saveFirst) {
        await unsaved.requestSaveRef.current?.();
      }
      router.push(href);
    };
    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [unsaved?.isDirty, unsaved?.requestSaveRef, router]);

  return null;
}

export function CourseEditorLayout({
  lessonId,
  lessonTitle,
  lessonContent,
  chapters,
}: CourseEditorLayoutProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useState<string>("intro");
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [editingTitleValue, setEditingTitleValue] = useState("");

  const selectedChapter = chapters.find((c) => c.id === selected);

  const handleAddChapter = () => {
    startTransition(async () => {
      const result = await createChapter(lessonId);
      if (result.success && result.chapterId) {
        router.refresh();
        setSelected(result.chapterId);
      }
    });
  };

  const handleDeleteChapter = (chapterId: string) => {
    startTransition(async () => {
      await deleteChapter(chapterId);
      if (selected === chapterId) {
        setSelected("intro");
      }
      setEditingTitleId(null);
      router.refresh();
    });
  };

  const handleStartEditTitle = (chapter: Chapter) => {
    setEditingTitleId(chapter.id);
    setEditingTitleValue(chapter.title ?? "Untitled");
  };

  const handleSaveChapterTitle = (chapterId: string) => {
    const value = editingTitleValue.trim() || "Untitled";
    setEditingTitleId(null);
    startTransition(async () => {
      await updateChapterTitle(chapterId, value);
      router.refresh();
    });
  };

  return (
    <UnsavedEditorProvider>
      <LinkClickGuard />
      <SidebarProvider className="flex min-h-dvh w-full overflow-hidden">
        <SidebarInset className="min-w-0 flex-1 overflow-hidden">
        <header className="flex shrink-0 flex-wrap items-center gap-4 border-b border-border pb-4">
          <Link
            href="/hybrid"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            ← Back to courses
          </Link>
          <h1 className="min-w-0 truncate text-xl font-semibold text-foreground">
            {lessonTitle}
          </h1>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/hybrid/lesson/${lessonId}/view`}>View</Link>
          </Button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex min-h-0 flex-1 flex-col gap-4 pt-4">
            {selected === "intro" && (
              <div className="flex min-h-0 flex-1 flex-col">
                <h2 className="shrink-0 text-sm font-medium text-muted-foreground">
                  Course intro
                </h2>
                <div className="min-h-0 flex-1">
                  <LessonEditor lessonId={lessonId} initialContent={lessonContent} />
                </div>
              </div>
            )}
            {selectedChapter && (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="shrink-0 flex flex-col gap-2">
                  <label
                    htmlFor="chapter-title"
                    className="text-sm font-medium text-muted-foreground"
                  >
                    Chapter title
                  </label>
                  <Input
                    id="chapter-title"
                    defaultValue={selectedChapter.title ?? "Untitled"}
                    onBlur={(e) => {
                      const v = e.target.value.trim() || "Untitled";
                      if (v !== (selectedChapter.title ?? "Untitled")) {
                        updateChapterTitle(selectedChapter.id, v);
                        router.refresh();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.currentTarget.blur();
                      }
                    }}
                    className="max-w-md"
                  />
                </div>
                <div className="min-h-0 flex-1">
                  <ChapterEditor
                    chapterId={selectedChapter.id}
                    initialContent={selectedChapter.content}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </SidebarInset>
      <div className="w-64 shrink-0">
        <Sidebar side="right" collapsible="offcanvas" className="border-l">
        <SidebarHeader className="shrink-0">
          <span className="px-2 text-sm font-medium text-sidebar-foreground">
            Chapters
          </span>
        </SidebarHeader>
        <SidebarContent className="min-h-0 overflow-auto">
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    data-active={selected === "intro"}
                    onClick={() => setSelected("intro")}
                  >
                    <span className="truncate">Course intro</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {chapters.map((chapter) => (
                  <SidebarMenuItem key={chapter.id}>
                    <SidebarMenuButton
                      data-active={selected === chapter.id}
                      onClick={() => setSelected(chapter.id)}
                    >
                      {editingTitleId === chapter.id ? (
                        <Input
                          value={editingTitleValue}
                          onChange={(e) =>
                            setEditingTitleValue(e.target.value)
                          }
                          onBlur={() =>
                            handleSaveChapterTitle(chapter.id)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              handleSaveChapterTitle(chapter.id);
                            }
                            if (e.key === "Escape") {
                              setEditingTitleId(null);
                              setEditingTitleValue(chapter.title ?? "Untitled");
                            }
                          }}
                          onClick={function (e) {
                            e.stopPropagation();
                          }}
                          className="h-7 text-sm"
                        />
                      ) : (
                        <span
                          className="truncate"
                          onDoubleClick={(e) => {
                            e.preventDefault();
                            handleStartEditTitle(chapter);
                          }}
                          title="Double-click to edit title"
                        >
                          {chapter.title || "Untitled"}
                        </span>
                      )}
                    </SidebarMenuButton>
                    <SidebarMenuAction
                      showOnHover
                      aria-label="Delete chapter"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDeleteChapter(chapter.id);
                      }}
                    >
                      <Trash2Icon className="size-4" />
                    </SidebarMenuAction>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="shrink-0">
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start gap-2"
            onClick={handleAddChapter}
            disabled={isPending}
          >
            <PlusIcon className="size-4" />
            Add chapter
          </Button>
        </SidebarFooter>
      </Sidebar>
      </div>
    </SidebarProvider>
    </UnsavedEditorProvider>
  );
}
