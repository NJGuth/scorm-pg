"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ReadOnlyTipTap } from "@/components/tiptap/ReadOnlyTipTap";

export type ViewChapter = {
  id: string;
  title: string;
  content: Record<string, unknown> | null;
};

type CourseViewLayoutProps = {
  lessonId: string;
  lessonTitle: string;
  lessonContent: Record<string, unknown> | null;
  chapters: ViewChapter[];
};

export function CourseViewLayout({
  lessonId,
  lessonTitle,
  lessonContent,
  chapters,
}: CourseViewLayoutProps) {
  const hasIntro = lessonContent != null;
  const firstChapterId = chapters[0]?.id ?? null;
  const [selected, setSelected] = useState<string>(
    hasIntro ? "intro" : firstChapterId ?? "intro"
  );

  const selectedChapter = chapters.find((c) => c.id === selected);
  const showIntro = selected === "intro";

  return (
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
            <Link href={`/hybrid/lesson/${lessonId}/edit`}>Edit</Link>
          </Button>
        </header>

        <div className="min-h-0 flex-1 overflow-auto">
          <div className="flex flex-col gap-4 pt-4">
            {showIntro && (
              <section>
                <h2 className="mb-3 text-lg font-medium text-foreground">
                  Course intro
                </h2>
                {hasIntro ? (
                  <ReadOnlyTipTap content={lessonContent} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No intro content for this course.
                  </p>
                )}
              </section>
            )}
            {selectedChapter && (
              <section>
                <h2 className="mb-3 text-lg font-medium text-foreground">
                  {selectedChapter.title}
                </h2>
                {selectedChapter.content != null ? (
                  <ReadOnlyTipTap content={selectedChapter.content} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No content in this chapter yet.
                  </p>
                )}
              </section>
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
                        <span className="truncate">{chapter.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
      </div>
    </SidebarProvider>
  );
}
